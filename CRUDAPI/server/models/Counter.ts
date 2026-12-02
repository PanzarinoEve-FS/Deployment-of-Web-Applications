// Counter: hands out whole-number ids, like 1, 2, 3...
// Each counter is one document, { _id: 'users', seq: 3 }, and seq is the last id given out.
// server/services/userService.ts adds 1 to it for every new user.
import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema(
    {
        // String: what the ids are for, ex: "users".
        _id: {
            type: String,
            required: true,
        },
        // Number: the last id given out.
        seq: {
            type: Number,
            required: true,
        },
    },
    {
        versionKey: false,
    }
);

const Counter = mongoose.model('Counter', counterSchema, 'counters');

export default Counter;
