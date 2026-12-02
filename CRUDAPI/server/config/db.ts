// MongoDB connection. server.ts calls connectDB() and only starts the server once the database is connected.
import mongoose from 'mongoose';

const connectDB = async (): Promise<void> => {
    // Use MONGODB_URI from .env.local (or Heroku's Config Vars), or the local MongoDB database if it isn't set.
    const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/crudapi';
    await mongoose.connect(uri);
    console.log(`MongoDB connected to the "${mongoose.connection.name}" database`);
};

export default connectDB;
