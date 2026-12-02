// Color controller: the 5 CRUD functions for the colors collection.
// server/routes/colors.ts connects each function to a URL.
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

// The fields a color body can have. Anything else is left out.
type ColorBody = { name?: unknown; colorType?: unknown; hexcode?: unknown; opacity?: unknown; pallette?: unknown };

// Only these fields are read from a request body, so a client can't set _id or __v.
// The values can be anything a client sends, so the schema checks them.
const colorFields = ({ name, colorType, hexcode, opacity, pallette }: ColorBody = {}): Record<string, unknown> => ({ name, colorType, hexcode, opacity, pallette });

// 1. GET all: colors with their pallettes, 10 at a time, oldest first.
// GET localhost:3000/api/colors
// The query string can filter, sort, skip, limit and select, and each one runs
// in the order it's written (server/utils/queryPipeline.ts), e.g.
// GET localhost:3000/api/colors?opacity[gte]=50&sort=-opacity,name&skip=2&limit=5&select=name,opacity,pallette
// Pagination: GET localhost:3000/api/colors?page=1 is the first 10, ?page=2&limit=5 is colors 6 to 10.
export const getAllColors = async (req: Request, res: Response) => {
    try {
        const steps = queryPipeline(req, Color.schema);
        const { data, total, pageTotal } = await findColors(steps);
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

// 2. GET by ID: one color, with its pallette.
// GET localhost:3000/api/colors/:id
export const getColorById = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    try {
        const color = await Color.findById(id).select('-__v').populate('pallette', '-__v');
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

// 3. POST: create a color for an existing pallette. "pallette" is the _id of a
// document in the pallettes collection (found in MongoDB).
// POST localhost:3000/api/colors
// Body (raw JSON): { "name": "Sunset Red", "colorType": ["red", "orange"], "hexcode": "#ff4500", "opacity": 80, "pallette": "<pallette _id>" }
export const createColor = async (req: Request, res: Response) => {
    try {
        // create() runs the schema validators before saving, including the
        // check that the pallette exists.
        const created = await Color.create(colorFields(req.body));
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

// 4. PUT by ID: update a color. Only the fields sent in the body change.
// PUT localhost:3000/api/colors/:id
// Body (raw JSON): { "hexcode": "#ff6347", "opacity": 50 }
export const updateColor = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    try {
        // Check the color is in the database first, so an unknown ID
        // gets a 404 even when the body has bad values.
        const exists = await Color.exists({ _id: id });
        if (!exists) return notFound(req, res, messages.COLOR_NOT_FOUND(id));

        const color = await Color.findByIdAndUpdate(id, colorFields(req.body), {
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

// 5. DELETE by ID: remove a color.
// DELETE localhost:3000/api/colors/:id
export const deleteColor = async (req: Request<IdParams>, res: Response) => {
    const { id } = req.params;
    try {
        // Check the color is in the database first.
        const exists = await Color.exists({ _id: id });
        if (!exists) return notFound(req, res, messages.COLOR_NOT_FOUND(id));

        const color = await Color.findByIdAndDelete(id).select('-__v').populate('pallette', '-__v');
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
