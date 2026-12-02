// Route middleware for the by-ID routes. A MongoDB _id is a 24-character
// hex string (e.g. 6729f1c2a4b5c6d7e8f90123), so any other :id gets a 400
// response before the controller asks the database.
import mongoose from 'mongoose';
import type { NextFunction, Request, Response } from 'express';
import messages from '../messages/messages';
import { metadata } from '../controllers/responses';
import type { IdParams } from '../controllers/responses';

const validateId = (req: Request<IdParams>, res: Response, next: NextFunction) => {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return res.status(400).json({
            message: messages.INVALID_ID(id),
            id,
            metadata: metadata(req),
        });
    }
    next();
};

export default validateId;
