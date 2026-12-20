// Color controller: the 5 CRUD functions for the colors collection.
// server/routes/colors.ts connects each function to a URL.
//
// Each color belongs to the user who made it (4.9). Every route needs the login
// token (requireAuth), and each function only reads or changes the logged in
// user's own colors: someone else's color gets the same 404 as an ID that
// doesn't exist. A color's pallette has to be one of your pallettes too.
//
// Every response uses the same two query methods:
// - select('-__v') leaves Mongoose's version key out of the color.
// - populate('pallette', '-__v') swaps the stored pallette _id for that pallette's
//   document from the first collection, also without its version key.
// GET all can also select fields from the query string. It still leaves __v out,
// and only populates the pallette when the select keeps it.
import type { Request, Response } from 'express';
import Color from '../models/Color';
import messages from '../messages/messages';
import { metadata, notFound, handleError } from './responses';
import type { IdParams } from './responses';
import { queryPipeline, pagination } from '../utils/queryPipeline';
import { findColors } from '../services/colorService';
import { currentUserId } from '../middleware/requireAuth';

// The fields a color body can have. Anything else is left out.
type ColorBody = { name?: unknown; colorType?: unknown; hexcode?: unknown; opacity?: unknown; pallette?: unknown };

// Only these fields are read from a request body, so a client can't set _id, __v
// or user (the owner always comes from the login token).
// The values can be anything a client sends, so the schema checks them.
const colorFields = ({ name, colorType, hexcode, opacity, pallette }: ColorBody = {}): Record<string, unknown> => ({ name, colorType, hexcode, opacity, pallette });

// 1. GET all: your colors with their pallettes, 10 at a time, oldest first.
// GET localhost:3000/api/colors
// The query string can filter, sort, skip, limit and select, and each one runs
// in the order it's written (server/utils/queryPipeline.ts), e.g.
// GET localhost:3000/api/colors?opacity[gte]=50&sort=-opacity,name&skip=2&limit=5&select=name,opacity,pallette
// Pagination: GET localhost:3000/api/colors?page=1 is the first 10, ?page=2&limit=5 is colors 6 to 10.
export const getAllColors = async (req: Request, res: Response) => {
    try {
        const steps = queryPipeline(req, Color.schema);
        // Only the logged in user's colors. "query" below shows the steps from
        // the query string, and the owner filter always runs before them.
        const { data, total, pageTotal } = await findColors(steps, currentUserId(req));
        res.status(200).json({
            message: messages.ALL_COLORS_FOUND,
            query: steps,
            count: data.length,
            total,
            // Only there when the query string has a page.
            pagination: pagination(req, steps, pageTotal),
            data,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};

// 2. GET by ID: one of your colors, with its pallette.
// GET localhost:3000/api/colors/:id
export const getColorById = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    try {
        const color = await Color.findOne({ _id: id, user: currentUserId(req) }).select('-__v').populate('pallette', '-__v');
        if (!color) return notFound(req, res, messages.COLOR_NOT_FOUND(id));

        res.status(200).json({
            message: messages.COLOR_FOUND,
            id,
            data: color,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};

// 3. POST: create a color for one of your pallettes. "pallette" is the _id of a
// document in the pallettes collection (found in MongoDB) that belongs to you.
// POST localhost:3000/api/colors
// Body (raw JSON): { "name": "Sunset Red", "colorType": ["red", "orange"], "hexcode": "#ff4500", "opacity": 80, "pallette": "<pallette _id>" }
export const createColor = async (req: Request, res: Response) => {
    try {
        // create() runs the schema validators before saving, including the
        // check that the pallette exists and is yours.
        const created = await Color.create({ ...colorFields(req.body), user: currentUserId(req) });
        // create() can't use select() or populate(), so read the new color back.
        const color = await Color.findById(created._id).select('-__v').populate('pallette', '-__v');

        // 201 Created: a new document was added.
        res.status(201).json({
            message: messages.COLOR_CREATED,
            data: color,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};

// 4. PUT by ID: update one of your colors. Only the fields sent in the body change.
// PUT localhost:3000/api/colors/:id
// Body (raw JSON): { "hexcode": "#ff6347", "opacity": 50 }
export const updateColor = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    try {
        // Your color with this ID. Someone else's color doesn't match.
        const yours = { _id: id, user: currentUserId(req) };
        // Check the color is in the database first, so an unknown ID
        // gets a 404 even when the body has bad values.
        const exists = await Color.exists(yours);
        if (!exists) return notFound(req, res, messages.COLOR_NOT_FOUND(id));

        // The schema's pallette check reads the owner from this query's filter
        // ({ _id, user }), so a new pallette has to be one of yours too.
        const color = await Color.findOneAndUpdate(yours, colorFields(req.body), {
            returnDocument: 'after', // respond with the color after the update
            runValidators: true, // check the new values against the schema
            multipleCastError: true, // list every value of the wrong type, not just the first
        }).select('-__v').populate('pallette', '-__v');
        // It could have been deleted since the check above.
        if (!color) return notFound(req, res, messages.COLOR_NOT_FOUND(id));

        res.status(200).json({
            message: messages.COLOR_UPDATED,
            id,
            data: color,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};

// 5. DELETE by ID: remove one of your colors.
// DELETE localhost:3000/api/colors/:id
export const deleteColor = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    try {
        // Your color with this ID. Someone else's color doesn't match.
        const yours = { _id: id, user: currentUserId(req) };
        // Check the color is in the database first.
        const exists = await Color.exists(yours);
        if (!exists) return notFound(req, res, messages.COLOR_NOT_FOUND(id));

        const color = await Color.findOneAndDelete(yours).select('-__v').populate('pallette', '-__v');
        // It could have been deleted since the check above.
        if (!color) return notFound(req, res, messages.COLOR_NOT_FOUND(id));

        res.status(200).json({
            message: messages.COLOR_DELETED,
            id,
            data: color,
            metadata: metadata(req),
        });
    } catch (error) {
        handleError(error, req, res);
    }
};
