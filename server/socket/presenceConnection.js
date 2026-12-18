import mongoose from 'mongoose';

import {
    pausePresenceWrites,
    resumePresenceWrites
} from './presenceEngine.js';


// Prevent duplicate connection listeners
let initialized = false;


// Track the last known connection state
let databaseOnline = false;


// Capture the first successful database connection
let firstConnectedAt = null;


// Handle successful database connection
function handleConnected() {

    // Prevent duplicate recovery triggers
    if (databaseOnline) {

        return;

    }

    databaseOnline = true;


    // Capture startup timestamp only once
    if (!firstConnectedAt) {

        firstConnectedAt = new Date();

    }


    console.log(
        '[Presence] MongoDB available'
    );


    // Resume pending normal and retry operations
    resumePresenceWrites();

}


// Handle database disconnection
function handleDisconnected() {

    if (!databaseOnline) {

        return;

    }

    databaseOnline = false;


    // Stop new writes and cancel retry timer
    pausePresenceWrites();


    console.warn(
        '[Presence] MongoDB disconnected. Writes paused.'
    );

}


// Initialize database connection monitoring
export function setupPresenceConnectionEvents() {

    if (initialized) {

        return false;

    }

    initialized = true;


    mongoose.connection.on(

        'connected',

        handleConnected

    );


    mongoose.connection.on(

        'reconnected',

        handleConnected

    );


    mongoose.connection.on(

        'disconnected',

        handleDisconnected

    );


    mongoose.connection.on(

        'close',

        handleDisconnected

    );


    // Handle the current database state
    if (mongoose.connection.readyState === 1) {

        handleConnected();

    } else {

        pausePresenceWrites();

    }


    return true;

}


// Return the original startup connection timestamp
export function getPresenceStartupTime() {

    return firstConnectedAt

        ? new Date(firstConnectedAt.getTime())

        : null;

}


// Return connection diagnostics
export function getPresenceConnectionStatus() {

    return {

        initialized,

        databaseOnline,

        firstConnectedAt:
            getPresenceStartupTime(),

        mongooseReadyState:
            mongoose.connection.readyState

    };

}