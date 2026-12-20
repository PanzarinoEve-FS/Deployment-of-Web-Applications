// Color: a color that belongs to a pallette, and to the user who made it
// (user is that user's id, the same as its pallette's). Only they can see it or change it.
import mongoose from 'mongoose';
import Pallette from './Pallette';
import messages from '../messages/messages';

// The 10 color types.
const COLOR_TYPES = [
    'red', 'orange', 'yellow', 'green', 'blue', 'purple',
    'black', 'white', 'brown', 'beige',
];

// One entry in the colorType list.
const colorType = {
    type: String,
    lowercase: true,
    trim: true,
    enum: {
        values: COLOR_TYPES,
        message: messages.TYPE_INVALID,
    },
};

// Whose color the pallette validator below is checking. When a color is created, the
// validator runs on the new color itself. When one is changed, it runs on the update
// query, whose filter has the user (server/controllers/colorController.ts).
const ownerOf = (context: unknown): unknown => {
    if (context instanceof mongoose.Query) return context.getFilter().user;
    return (context as { user?: unknown } | null)?.user;
};

// no nulls or repeats function
const hasNoNullsOrRepeats = (types: unknown): types is unknown[] => Array.isArray(types)
    && !types.includes(null)
    && new Set(types).size === types.length;

const COLORSchema = new mongoose.Schema(
    {
        // String: the color's name, ex: Red, blue
        name: {
            type: String,
            required: [true, messages.COLOR_NAME_REQUIRED],
            trim: true,
            maxlength: [20, messages.COLOR_NAME_TOO_LONG],
        },
        // Array of Strings: one or two types from COLOR_TYPES, e.g. ["red", "orange"].
        colorType: {
            type: [colorType],
            validate: {
                validator: (types: unknown) => hasNoNullsOrRepeats(types)
                    && types.length >= 1
                    && types.length <= 2,
                message: messages.COLOR_TYPE_INVALID_COUNT,
            },
        },
        // String: the color's 6-digit hex code, with or without the #, e.g. "#ff4500".
        hexcode: {
            type: String,
            default: '#000000',
            required: [true, messages.HEXCODE_REQUIRED],
            match: [/^#?([a-fA-F0-9]{6})$/, messages.INVALID_HEX_CODE],
        },
        // number 0-100
        // 0 is fully transparent
        // 100 is fully opacity
        opacity: {
            type: Number,
            default: 100,
            required: [true, messages.OPACITY_REQUIRED],
            min: [0, messages.OPACITY_TOO_LOW],
            max: [100, messages.OPACITY_TOO_HIGH],
        },
        // ObjectId: the _id of the Pallette this color belongs to.
        // "ref" tells .populate('pallette') which model to load it from.
        pallette: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Pallette',
            required: [true, messages.PALLETTE_REQUIRED],
            validate: {
                // Async validator: the ID must belong to a pallette that exists, and that's
                // the same user's. Someone else's pallette gets the same message as one that
                // doesn't exist, so no one can find out which IDs are someone else's.
                validator: async function (this: unknown, palletteId: mongoose.Types.ObjectId) {
                    const user = ownerOf(this);
                    return user !== undefined && Boolean(await Pallette.exists({ _id: palletteId, user }));
                },
                message: messages.PALLETTE_MISSING,
            },
        },
        // Number: the id of the user who made the color (server/models/User.ts).
        // The controller sets it from the login token, so it isn't sent in the body.
        user: {
            type: Number,
            required: [true, messages.OWNER_REQUIRED],
            index: true,
        },
    },
    {
        // Adds created_at and updated_at dates.
        timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } as const,
    }
);

// The third argument names the MongoDB collection "color"
const Color = mongoose.model('Color', COLORSchema, 'color');

export default Color;
