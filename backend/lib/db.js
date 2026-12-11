
import mongoose from "mongoose";

const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
    throw new Error("MONGO_URI is not defined");
}

let cached = global.mongoose;

if (!cached) {
    cached = global.mongoose = {
        conn: null,
        promise: null,
    };
}

export const connectDB = async () => {
    // Reuse an already connected instance
    if (cached.conn && mongoose.connection.readyState === 1) {
        return cached.conn;
    }

    // Reuse an ongoing connection attempt
    if (!cached.promise) {
        console.log("Creating new MongoDB connection...");

        cached.promise = mongoose.connect(MONGO_URI, {
            bufferCommands: false,
            maxPoolSize: 10,
            minPoolSize: 0,
            serverSelectionTimeoutMS: 5000,
            connectTimeoutMS: 10000,
        })
        .then((mongooseInstance) => {
            console.log("MongoDB connected successfully");
            cached.conn = mongooseInstance;
            return mongooseInstance;
        })
        .catch((error) => {
            console.error("MongoDB connection error:", error.message);

            cached.conn = null;
            cached.promise = null;

            throw error;
        });
    }

    return cached.promise;
};
