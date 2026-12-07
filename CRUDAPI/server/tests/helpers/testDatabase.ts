// A MongoDB test database for the API tests. MongoDB has to be running on this
// computer, or MONGODB_TEST_URI can say where it is.
import mongoose from 'mongoose';
import Color from '../../models/Color';
import Counter from '../../models/Counter';
import GeoData from '../../models/GeoData';
import Pallette from '../../models/Pallette';
import User from '../../models/User';
import * as fixtures from '../fixtures';

// Connect to a test database for one test file and fill it with the test data.
// Its name always starts with crudapi-test-, so the real database is never
// touched, and each test file gets its own so they can run at the same time.
export const startDatabase = async (name: string) => {
    await mongoose.connect(process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:27017', {
        dbName: `crudapi-test-${name}`,
        // Don't wait long if MongoDB isn't running.
        serverSelectionTimeoutMS: 3000,
        // The collections and indexes are made below, after the old ones are gone.
        autoCreate: false,
        autoIndex: false,
    });
    await mongoose.connection.dropDatabase();
    await mongoose.syncIndexes();
    await Pallette.insertMany(fixtures.pallettes);
    await Color.insertMany(fixtures.colors);
    await GeoData.insertMany(fixtures.geoData);
};

// Delete the test database and disconnect.
export const stopDatabase = async () => {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
};

type TestUser = { id: number; fname: string; lname: string; email: string; username: string; password: string };

// Start over with only these users. The next new user gets the id after theirs.
export const resetUsers = async (users: TestUser[]) => {
    await User.deleteMany();
    await User.insertMany(users);
    await Counter.findOneAndUpdate({ _id: 'users' }, { seq: users.length }, { upsert: true });
};

// The users in the database, with their passwords.
export const savedUsers = () => User.find().sort({ id: 1 }).select('+password').lean();
