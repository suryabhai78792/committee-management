
import mongoose from 'mongoose';

import {
    AdminPresence,
    AdminPresenceHistory,
    AdminPresenceMonthly
} from '../models/index.js';

import {
    SOFTWARE_ID,
    getNextMidnight,
    MIDNIGHT_ROLLOVER_CONCURRENCY
} from './presenceConfig.js';

import {
    startOrResumePresence,
    pausePresence,
    updateConnectionCount
} from './presenceHistory.js';

import {
    rolloverActivePresence,
    recoverInterruptedPresence
} from './presenceMaintenance.js';

import {
    enqueuePresenceOperation
} from './presenceQueue.js';

// Active Admin connections
const adminConnections = new Map();

const failedAdmins = new Set();

// Check whether an Admin requires presence recovery
export function isAdminPresenceFailed(adminId) {

    return failedAdmins.has(
        String(adminId)
    );

}

// Execute a MongoDB transaction
async function runTransaction(operation) {

    const dbSession = await mongoose.startSession();

    try {

        return await dbSession.withTransaction(
            () => operation(dbSession)
        );

    } finally {

        await dbSession.endSession();

    }
}



function queueWrite(adminId, operation) {

    const key = String(adminId);

    return enqueuePresenceOperation(
        key,
        async () => {

            if (failedAdmins.has(key)) {

                throw new Error(
                    'Admin presence requires recovery'
                );

            }

            try {

                return await operation();

            } catch (error) {

                failedAdmins.add(key);

                console.error(
                    'Admin presence update failed:',
                    key,
                    error.message
                );

                const state =
                    adminConnections.get(key);

                if (state) {

                    state.failed = true;

                    const connections = [
                        ...state.sockets.values()
                    ];

                    for (const connection of connections) {

                        connection.socket.disconnect(true);

                    }

                    adminConnections.delete(key);

                }

                throw error;

            }

        }
    );

}



// Determine whether a disconnect was graceful
function isGracefulDisconnect(reason) {

    return [
        'client namespace disconnect',
        'server namespace disconnect',
        'server shutting down'
    ].includes(reason);

}


// Initialize presence after server restart
export async function resetAdminPresence() {

    // Ensure database indexes are initialized
    await AdminPresence.init();
    await AdminPresenceHistory.init();
    await AdminPresenceMonthly.init();

    const staleRecords = await AdminPresence.find({
        softwareId: SOFTWARE_ID,
        status: 'online'
    }).lean();

    for (const presence of staleRecords) {

        await runTransaction(async dbSession => {

            // Handle records created by the old engine
            if (!presence.currentPresenceId) {

                const openHistory =
                    await AdminPresenceHistory.exists({
                        admin: presence.admin,
                        softwareId: SOFTWARE_ID,
                        offlineAt: null
                    }).session(dbSession);

                if (openHistory) {

                    throw new Error(
                        'Unlinked active presence history found'
                    );

                }

                await AdminPresence.updateOne(
                    {
                        _id: presence._id
                    },
                    {
                        $set: {
                            status: 'offline',
                            activeConnections: 0,
                            lastOfflineAt:
                                presence.lastSeenAt ||
                                presence.lastOnlineAt ||
                                null,
                            currentPresenceId: null,
                            reconnectUntil: null
                        }
                    },
                    {
                        session: dbSession
                    }
                );

                return;

            }

            // Recover using the last persisted heartbeat
            await recoverInterruptedPresence(
                presence.admin,
                dbSession
            );

        });

    }

    console.log(
        'Admin presence recovery completed'
    );
}


// Register an authenticated Admin socket
export async function registerAdminConnection(socket) {

    const { userId, role } = socket.data;

    // Members are excluded from central monitoring
    if (role !== 'Admin' || !socket.connected) {
        return;
    }

    const adminId = String(userId);

    if (failedAdmins.has(adminId)) {

        throw new Error(
            'Admin presence requires recovery'
        );

    }

    const now = new Date();

    let state = adminConnections.get(adminId);


    if (!state) {

        state = {
            sockets: new Map(),
            lastConfirmedAt: now,
            nextMidnightAt: getNextMidnight(now).getTime(),
            rolloverPending: false,
            failed: false
        };

        adminConnections.set(adminId, state);

    }


    if (state.failed) {

        throw new Error(
            'Admin presence requires recovery'
        );

    }

    if (state.sockets.has(socket.id)) {
        return;
    }

    const wasOffline = state.sockets.size === 0;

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

    const activeConnections = state.sockets.size;

    // Successful Engine.IO heartbeat
    // RAM only - no database operations
    function handleHeartbeat() {

        if (
            !socket.connected ||
            state.failed ||
            !state.sockets.has(socket.id)
        ) {
            return;
        }

        const heartbeatAt = new Date();

        // Track individual socket heartbeat in RAM
        connection.lastHeartbeatAt = heartbeatAt;

        // Track latest confirmation across all devices
        if (heartbeatAt > state.lastConfirmedAt) {

            state.lastConfirmedAt = heartbeatAt;

        }

    }


    socket.conn.on(
        'heartbeat',
        handleHeartbeat
    );


    // Remove heartbeat listener on disconnect
    socket.once('disconnect', reason => {

        socket.conn.off(
            'heartbeat',
            handleHeartbeat
        );

        unregisterAdminConnection(
            socket,
            reason
        );

    });


    // Create or resume presence history
    await queueWrite(adminId, () =>

        runTransaction(async dbSession => {

            if (wasOffline) {

                await startOrResumePresence(
                    adminId,
                    now,
                    activeConnections,
                    dbSession
                );

            } else {

                await rolloverActivePresence(
                    adminId,
                    now,
                    dbSession
                );

                await updateConnectionCount(
                    adminId,
                    activeConnections,
                    now,
                    dbSession
                );

                const presence = await AdminPresence.findOne({
                    admin: adminId,
                    softwareId: SOFTWARE_ID
                }).session(dbSession);

                await AdminPresenceHistory.updateOne(
                    {
                        admin: adminId,
                        softwareId: SOFTWARE_ID,
                        presenceId: presence.currentPresenceId,
                        offlineAt: null
                    },
                    {
                        $max: {
                            lastConfirmedAt: now
                        }
                    },
                    {
                        session: dbSession
                    }
                );

            }

        })

    );

}



// Remove a disconnected Admin socket
function unregisterAdminConnection(socket, reason) {

    const { userId, role } = socket.data;

    if (role !== 'Admin') return;

    const adminId = String(userId);

    const state = adminConnections.get(adminId);

    if (!state) return;

    const connection = state.sockets.get(socket.id);

    if (!connection) return;

    const disconnectedAt = new Date();

    const graceful = isGracefulDisconnect(reason);

    const confirmedAt = graceful
        ? disconnectedAt
        : connection.lastHeartbeatAt;

    if (confirmedAt > state.lastConfirmedAt) {

        state.lastConfirmedAt = confirmedAt;

    }

    state.sockets.delete(socket.id);

    const activeConnections = state.sockets.size;

    const offlineAt = new Date(
        state.lastConfirmedAt
    );

    if (state.failed) return;


    // Admin remains online if another socket is active
    if (activeConnections > 0) {

        queueWrite(adminId, () =>

            runTransaction(async dbSession => {

                await rolloverActivePresence(
                    adminId,
                    offlineAt,
                    dbSession
                );

                await updateConnectionCount(
                    adminId,
                    activeConnections,
                    offlineAt,
                    dbSession
                );

                const presence = await AdminPresence.findOne({
                    admin: adminId,
                    softwareId: SOFTWARE_ID
                }).session(dbSession);

                await AdminPresenceHistory.updateOne(
                    {
                        admin: adminId,
                        softwareId: SOFTWARE_ID,
                        presenceId: presence.currentPresenceId,
                        offlineAt: null
                    },
                    {
                        $max: {
                            lastConfirmedAt: offlineAt
                        }
                    },
                    {
                        session: dbSession
                    }
                );

            })

        ).catch(error => {

            console.error(
                'Presence connection count update failed:',
                adminId,
                error.message
            );

        });

        return;

    }


    // Final socket disconnected
    adminConnections.delete(adminId);

    const closeReason =
        reason === 'server shutting down'
            ? 'server_shutdown'
            : 'disconnected';

    queueWrite(adminId, () =>

        runTransaction(async dbSession => {

            // Split duration before closing if date changed
            await rolloverActivePresence(
                adminId,
                offlineAt,
                dbSession
            );

            const history = await pausePresence(
                adminId,
                offlineAt,
                dbSession,
                closeReason,
                !graceful
            );

            if (!history) {

                throw new Error(
                    'Unable to close active presence history'
                );

            }

        })

    ).catch(error => {

        console.error(
            'Presence disconnect operation failed:',
            adminId,
            error.message
        );

    });

}



// Current live presence from server memory
export function getAdminPresence(adminId) {

    const state = adminConnections.get(
        String(adminId)
    );

    const activeConnections =
        state?.sockets.size || 0;

    return {
        adminId: String(adminId),
        softwareId: SOFTWARE_ID,

        status:
            activeConnections > 0 && !state?.failed
                ? 'online'
                : 'offline',

        activeConnections,

        lastConfirmedAt:
            state?.lastConfirmedAt || null
    };

}


// Prevent overlapping midnight checks
let midnightCheckRunning = false;


// Check active Admins with bounded concurrency
export async function checkMidnightRollover() {

    if (midnightCheckRunning) {

        return {
            skipped: true,
            reason: 'Midnight check already running'
        };

    }

    midnightCheckRunning = true;

    const summary = {
        skipped: false,
        checkedAdmins: 0,
        rolledOverAdmins: 0,
        failedAdmins: 0,
        pendingAdmins: 0
    };

    try {

        const now = Date.now();

        const operations = [];

        for (const [adminId, state] of adminConnections) {

            summary.checkedAdmins += 1;

            if (
                state.failed ||
                state.rolloverPending ||
                state.sockets.size === 0 ||
                isAdminPresenceFailed(adminId)
            ) {
                continue;
            }

            // Midnight has not arrived
            if (now < state.nextMidnightAt) {
                continue;
            }

            // Wait for successful confirmation
            // after midnight
            const confirmedAt = new Date(
                state.lastConfirmedAt
            );

            if (
                confirmedAt.getTime() <
                state.nextMidnightAt
            ) {
                continue;
            }

            // Limit operations in the current batch
            if (
                operations.length >=
                MIDNIGHT_ROLLOVER_CONCURRENCY
            ) {
                continue;
            }

            state.rolloverPending = true;

            // Enqueue immediately to preserve event order
            const operation = queueWrite(
                adminId,
                async () => {

                    await runTransaction(
                        async dbSession => {

                            const history =
                                await rolloverActivePresence(
                                    adminId,
                                    confirmedAt,
                                    dbSession
                                );

                            if (!history) {

                                throw new Error(
                                    'Active history unavailable during midnight rollover'
                                );

                            }

                        }
                    );

                    state.nextMidnightAt =
                        getNextMidnight(
                            confirmedAt
                        ).getTime();

                    summary.rolledOverAdmins += 1;

                }
            ).catch(error => {

                summary.failedAdmins += 1;

                console.error(
                    'Midnight rollover failed:',
                    adminId,
                    error.message
                );

            }).finally(() => {

                state.rolloverPending = false;

            });

            operations.push(operation);

        }

        // Wait for the selected batch to finish
        await Promise.all(operations);


        // Recheck current RAM state after processing
        const checkedAt = Date.now();

        for (const [adminId, state] of adminConnections) {

            if (
                state.failed ||
                state.sockets.size === 0 ||
                isAdminPresenceFailed(adminId)
            ) {
                continue;
            }

            if (checkedAt >= state.nextMidnightAt) {

                summary.pendingAdmins += 1;

            }

        }

        return summary;

    } finally {

        midnightCheckRunning = false;

    }

}
