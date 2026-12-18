import mongoose from 'mongoose';

import { randomUUID } from 'node:crypto';

import {
    SOFTWARE_ID
} from './presenceConfig.js';

import {
    startOrResumeVisit,
    closeVisit,
    updateVisitConnections
} from './presenceVisit.js';

import {
    createPresenceWriteManager
} from './presenceWriteManager.js';

import {
    executePresenceOperation
} from './presenceOperation.js';

import {
    PRESENCE_LIFECYCLE,
    presenceLifecycle
} from './presenceLifecycle.js';


// Active admin connections stored in RAM
const adminConnections = new Map();
const presenceProcessStartedAt = new Date();

const presenceWriteManager =
    createPresenceWriteManager({

        isConnected: () =>
            mongoose.connection.readyState === 1,

        execute: executePresenceOperation,

        discardPermanentFailures: true

    });


// Prevent new connections during shutdown
let shuttingDown = false;


// Check whether presence operations have failed
export function isAdminPresenceFailed(adminId) {

    return presenceWriteManager.hasFailedAdmin(
        adminId
    );

}


// Determine graceful socket disconnection
function isGracefulDisconnect(reason) {

    return [

        'client namespace disconnect',

        'server namespace disconnect',

        'server shutting down',

        'session_revoked'

    ].includes(reason);

}


// Execute presence events sequentially
function queuePresenceWrite(
    adminId,
    operation
) {

    const operationId = randomUUID();

    const completion =
        presenceWriteManager.enqueue(

            String(adminId),

            operationId,

            operation

        );

    completion.catch(error => {

        console.error(

            '[Presence] Queue operation failed:',

            adminId,

            operationId,

            error.message

        );

    });

    return {

        status: 'queued',

        adminId: String(adminId),

        operationId

    };

}


// Register an authenticated admin connection
export async function registerAdminConnection(socket) {

    if (socket.data.role !== 'Admin') {

        return null;

    }

    if (!socket.connected) {

        return null;

    }

    if (shuttingDown) {

        throw new Error(
            'Presence engine is shutting down'
        );

    }

    const adminId = String(
        socket.data.userId
    );

    const now = new Date();

    let state = adminConnections.get(
        adminId
    );


    if (!state) {

        state = {

            sockets: new Map(),

            lastConfirmedAt: now

        };

        adminConnections.set(
            adminId,
            state
        );

    }


    // Ignore duplicate registration
    if (state.sockets.has(socket.id)) {

        return null;

    }


    const connection = {

        socket,

        connectedAt: now,

        lastHeartbeatAt: now

    };


    state.sockets.set(

        socket.id,

        connection

    );


    if (now > state.lastConfirmedAt) {

        state.lastConfirmedAt = now;

    }


    // RAM-only heartbeat
    const heartbeatHandler = () => {

        const confirmedAt = new Date();

        connection.lastHeartbeatAt =
            confirmedAt;

        if (
            confirmedAt >
            state.lastConfirmedAt
        ) {

            state.lastConfirmedAt =
                confirmedAt;

        }

    };


    socket.conn.on(

        'heartbeat',

        heartbeatHandler

    );


    // Register disconnect handling immediately
    socket.once(

        'disconnect',

        reason => {

            socket.conn.removeListener(

                'heartbeat',

                heartbeatHandler

            );

            unregisterAdminConnection(

                adminId,

                socket.id,

                socket.data.presenceCloseReason || reason

            ).catch(error => {

                console.error(

                    '[Presence] Disconnect failed:',

                    adminId,

                    error.message

                );

            });

        }

    );


    const activeConnections =
        state.sockets.size;


    // Capture the event values before queueing
    return queuePresenceWrite(

        adminId,

        async dbSession => {

            return startOrResumeVisit(
                adminId,
                now,
                activeConnections,
                dbSession,
                {
                    processStartedAt: presenceProcessStartedAt
                }
            );

        }

    );

}


// Unregister one admin socket
export async function unregisterAdminConnection(
    adminId,
    socketId,
    reason = 'disconnected'
) {

    const key = String(adminId);

    const state = adminConnections.get(
        key
    );


    if (!state) {

        return null;

    }


    const connection = state.sockets.get(
        socketId
    );


    if (!connection) {

        return null;

    }


    const graceful =
        isGracefulDisconnect(reason);


    const confirmedAt = graceful

        ? new Date()

        : connection.lastHeartbeatAt;


    if (
        confirmedAt >
        state.lastConfirmedAt
    ) {

        state.lastConfirmedAt =
            confirmedAt;

    }


    state.sockets.delete(
        socketId
    );


    const activeConnections =
        state.sockets.size;


    const eventTime = new Date(

        state.lastConfirmedAt.getTime()

    );


    // Other devices are still online
    if (activeConnections > 0) {

        return queuePresenceWrite(

            key,

            async dbSession => {

                return updateVisitConnections(

                    key,

                    activeConnections,

                    eventTime,

                    dbSession

                );

            }

        );

    }


    // Last device disconnected
    adminConnections.delete(
        key
    );


    const closeReason =

        reason === 'session_revoked'

            ? 'session_revoked'

            : shuttingDown

                ? 'server_shutdown'

                : 'disconnected';


    return queuePresenceWrite(

        key,

        async dbSession => {

            return closeVisit(

                key,

                eventTime,

                dbSession,

                closeReason,

                !graceful

            );

        }

    );

}


// Read current RAM presence
// No database query
export function getAdminPresence(adminId) {

    const key = String(adminId);

    const state = adminConnections.get(
        key
    );

    const activeConnections =
        state?.sockets.size ?? 0;


    return {

        adminId: key,

        softwareId: SOFTWARE_ID,

        status: activeConnections > 0

            ? 'online'

            : 'offline',

        activeConnections,

        lastConfirmedAt:
            state?.lastConfirmedAt ?? null,

        recoveryPending:
            presenceWriteManager.hasFailedAdmin(key)

    };

}


// Get controller diagnostics
export function getPresenceEngineStatus() {

    let activeConnections = 0;

    for (
        const state of adminConnections.values()
    ) {

        activeConnections +=
            state.sockets.size;

    }


    return {

        softwareId: SOFTWARE_ID,

        lifecycle:
            presenceLifecycle.getStatus(),

        onlineAdmins:
            adminConnections.size,

        activeConnections,

        failedAdmins:
            presenceWriteManager.getFailedAdmins().length,

        writeManager:
            presenceWriteManager.getStatus(),

        shuttingDown

    };

}


// Return failed admin IDs for recovery
export function getFailedPresenceAdmins() {

    return presenceWriteManager.getFailedAdmins();

}


// Prevent new presence registrations
export function beginPresenceShutdown() {

    shuttingDown = true;

    presenceLifecycle.setStatus(
        PRESENCE_LIFECYCLE.STOPPING,
        'Backend shutdown initiated'
    );

}


// Wait for currently queued operations
export async function drainPresenceOperations() {

    return presenceWriteManager.stop();

}

// Pause processing during database disconnection
export function pausePresenceWrites() {

    presenceWriteManager.pause();

}


// Resume presence writes only when
// the engine is not shutting down
export function resumePresenceWrites() {
    if (shuttingDown) {
        return false;
    }

    presenceWriteManager.resume();

    return true;
}


// Get central write manager diagnostics
export function getPresenceWriteStatus() {

    return presenceWriteManager.getStatus();

}


// Get permanent failures for manual review
export function getBlockedPresenceAdmins() {

    return presenceWriteManager.getBlockedAdmins();

}


// Prevent manual retry during shutdown
export function retryBlockedPresenceAdmin(adminId) {
    if (shuttingDown) {
        return false;
    }

    return presenceWriteManager.retryBlockedAdmin(
        adminId
    );
}
