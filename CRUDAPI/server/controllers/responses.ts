// Response helpers shared by the controllers and middleware.
import mongoose from 'mongoose';
import type { Request, Response } from 'express';
import messages from '../messages/messages';
import { isHttpError } from '../utils/httpError';

// The :id in a by-ID route's URL.
export type IdParams = { id: string };

// Request details included in every response.
export const metadata = (req: Pick<Request, 'hostname' | 'method'>) => ({ hostname: req.hostname, method: req.method });

// 404 response for the by-ID routes when no document has that ID.
// "message" comes from the Messages module, e.g. messages.PALLETTE_NOT_FOUND(id).
export const notFound = (req: Request<IdParams>, res: Response, message: string) => {
    res.status(404).json({
        message,
        id: req.params.id,
        metadata: metadata(req),
    });
};

// Message for a value Mongoose couldn't convert to the schema's type,
// e.g. "abc" for a Number field.
const castMessage = (error: mongoose.Error.CastError) => {
    // Array items report their kind as "[string]", so the brackets are removed.
    const kind = error.kind === 'ObjectId' ? 'ID' : error.kind.replace(/[[\]]/g, '').toLowerCase();
    return messages.INVALID_VALUE(error.path, kind, error.value);
};

// MongoDB error 11000: a unique field (like a pallette's name) already has this value.
// keyPattern says which field, like { name: 1 }, and keyValue has the value.
export type DuplicateKeyError = { code: 11000; keyPattern: Record<string, unknown>; keyValue: Record<string, unknown> };
export const isDuplicateKeyError = (error: unknown): error is DuplicateKeyError => (
    typeof error === 'object' && error !== null && 'code' in error && error.code === 11000
);

// Every controller's catch block calls this. It turns the error into a JSON
// response with the matching status code.
export const handleError = (error: unknown, req: Request, res: Response) => {
    // An error made with httpError() already has its status code, like 400 for a
    // bad query string or 502 when the geospatial API fails.
    if (isHttpError(error)) {
        return res.status(error.status).json({
            message: error.message,
            metadata: metadata(req),
        });
    }

    // 400: one or more fields broke a schema rule (required, min, max, enum,
    // custom validators). Each field's message is listed under "errors".
    if (error instanceof mongoose.Error.ValidationError) {
        const errors: Record<string, string> = {};
        for (const [field, fieldError] of Object.entries(error.errors)) {
            errors[field] = fieldError instanceof mongoose.Error.CastError ? castMessage(fieldError) : fieldError.message;
        }
        return res.status(400).json({
            message: messages.VALIDATION_FAILED,
            errors,
            metadata: metadata(req),
        });
    }

    // 400: a value in a PUT body couldn't be converted to the schema's type.
    if (error instanceof mongoose.Error.CastError) {
        return res.status(400).json({
            message: castMessage(error),
            metadata: metadata(req),
        });
    }

    // 409 Conflict: MongoDB error 11000 means a unique field (a pallette's
    // name) already has this value.
    if (isDuplicateKeyError(error)) {
        const [field, value] = Object.entries(error.keyValue)[0];
        return res.status(409).json({
            message: messages.ALREADY_TAKEN(field, value),
            metadata: metadata(req),
        });
    }

    // 500: anything else is a server problem, such as the database being down.
    // Log the details for debugging, but don't send them to the client.
    console.error(error);
    res.status(500).json({
        message: messages.SERVER_ERROR,
        metadata: metadata(req),
    });
};
