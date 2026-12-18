import mongoose from 'mongoose';

import {
    setupPresenceConnectionEvents
} from '../socket/presenceConnection.js';


export async function connectDB() {

    if (!process.env.MONGODB_URI) {

        throw new Error(
            'MONGODB_URI is missing'
        );

    }


    // Register connection listeners before connecting
    setupPresenceConnectionEvents();


    await mongoose.connect(
        process.env.MONGODB_URI
    );


    console.log('MongoDB connected');

}