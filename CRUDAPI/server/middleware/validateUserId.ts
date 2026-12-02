// Route middleware for the users by-ID routes. A user ID is a whole number
// (e.g. 45), so any other :id gets a 400 response before the controller runs.
import type { NextFunction, Request, Response } from 'express';
import messages from '../messages/messages';
import { metadata } from '../controllers/responses';
import type { IdParams } from '../controllers/responses';

const validateUserId = (req: Request<IdParams>, res: Response, next: NextFunction) => {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) {
        return res.status(400).json({
            message: messages.INVALID_ID(id),
            id,
            metadata: metadata(req),
        });
    }
    next();
};

export default validateUserId;
