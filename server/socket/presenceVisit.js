import { randomUUID } from 'node:crypto';

import {
    AdminPresence
} from '../models/index.js';

import {
    SOFTWARE_ID,
    RECONNECT_WINDOW_MS
} from './presenceConfig.js';

import {
    calculateVisitDuration,
    canResumeVisit
} from './presenceCalculations.js';

import {
    applyMonthlyAccounting
} from './presenceMonthly.js';


// Validate transaction
function requireTransaction(dbSession) {

    if (
        !dbSession ||
        typeof dbSession.inTransaction !== 'function' ||
        !dbSession.inTransaction()
    ) {

        throw new Error(
            'Presence visit requires an active transaction'
        );

    }

}


// Validate event timestamp
function normalizeEventTime(value) {

    if (value === null || value === undefined) {

        throw new TypeError(
            'Event timestamp is required'
        );

    }

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {

        throw new TypeError(
            'Invalid presence event timestamp'
        );

    }

    return date;

}


// Validate active connection count
function validateConnectionCount(count) {

    if (
        !Number.isSafeInteger(count) ||
        count < 1
    ) {

        throw new RangeError(
            'Invalid active connection count'
        );

    }

}


// Protect legacy presence records
function validatePresenceVersion(presence) {

    if (
        presence &&
        presence.presenceVersion !== 2
    ) {

        throw new Error(
            'Legacy presence requires migration'
        );

    }

}


// Load latest presence inside transaction
async function loadPresence(
    adminId,
    dbSession
) {

    return AdminPresence.findOne({

        admin: adminId,

        softwareId: SOFTWARE_ID

    }).session(dbSession);

}


// Determine the next visit action
// Pure calculation: no database operation
export function getVisitAction(
    presence,
    now = new Date()
) {

    const eventTime = normalizeEventTime(now);

    if (!presence) {

        return 'new';

    }

    validatePresenceVersion(presence);

    if (presence.status === 'online') {

        if (
            !presence.currentPresenceId ||
            !presence.lastOnlineAt ||
            presence.lastOfflineAt
        ) {

            throw new Error(
                'Invalid online presence record'
            );

        }

        if (
            eventTime.getTime() <
            new Date(presence.lastOnlineAt).getTime()
        ) {

            throw new Error(
                'Stale online event'
            );

        }

        return 'already-online';

    }

    if (
        !presence.currentPresenceId &&
        !presence.lastOnlineAt &&
        !presence.lastOfflineAt
    ) {

        return 'new';

    }

    if (
        !presence.currentPresenceId ||
        !presence.lastOnlineAt ||
        !presence.lastOfflineAt
    ) {

        throw new Error(
            'Incomplete offline presence record'
        );

    }

    if (
        eventTime.getTime() <
        new Date(presence.lastOfflineAt).getTime()
    ) {

        throw new Error(
            'Stale reconnect event'
        );

    }

    if (
        presence.reconnectUntil &&
        eventTime.getTime() <=
        new Date(presence.reconnectUntil).getTime() &&
        canResumeVisit(
            presence.lastOfflineAt,
            eventTime
        )
    ) {

        return 'resume';

    }

    return 'new';

}


// Start a new visit or resume the latest visit
export async function startOrResumeVisit(
    adminId,
    now,
    activeConnections,
    dbSession,
    { processStartedAt = null } = {}
) {

    requireTransaction(dbSession);

    validateConnectionCount(activeConnections);

    const eventTime = normalizeEventTime(now);

    let presence = await loadPresence(
        adminId,
        dbSession
    );

    validatePresenceVersion(presence);

    const lastPresenceTime =
        presence?.lastSeenAt ||
        presence?.lastOnlineAt;

    const discardOldVisit =
        processStartedAt !== null &&
        presence?.status === 'online' &&
        lastPresenceTime &&
        new Date(lastPresenceTime).getTime() <
        new Date(processStartedAt).getTime();

    const action = discardOldVisit
        ? 'new'
        : getVisitAction(
            presence,
            eventTime
        );


    // Additional device connection
    if (action === 'already-online') {

        presence.activeConnections =
            activeConnections;

        if (
            !presence.lastSeenAt ||
            eventTime > presence.lastSeenAt
        ) {

            presence.lastSeenAt = eventTime;

        }

        await presence.save({
            session: dbSession
        });

        return presence;

    }


    // Resume the same logical visit
    if (action === 'resume') {

        presence.status = 'online';

        presence.activeConnections =
            activeConnections;

        presence.lastOfflineAt = null;

        presence.lastSeenAt = eventTime;

        presence.reconnectUntil = null;

        presence.closeReason = null;

        presence.reconnectCount += 1;

        await presence.save({
            session: dbSession
        });

        return presence;

    }


    // Verify previous visit accounting
    // before overwriting the latest visit
    if (
        presence?.currentPresenceId &&
        presence.lastOnlineAt &&
        presence.lastOfflineAt
    ) {

        const previousDuration =
            calculateVisitDuration(

                presence.lastOnlineAt,

                presence.lastOfflineAt

            );

        if (
            !presence.visitCounted ||
            presence.accountedDurationMs !==
            previousDuration
        ) {

            throw new Error(
                'Previous visit accounting is incomplete'
            );

        }

    }


    // Create the first presence document
    if (!presence) {

        presence = new AdminPresence({

            admin: adminId,

            softwareId: SOFTWARE_ID

        });

    }


    // Replace the latest visit only
    presence.presenceVersion = 2;

    presence.currentPresenceId =
        randomUUID();

    presence.status = 'online';

    presence.activeConnections =
        activeConnections;

    presence.lastOnlineAt = eventTime;

    presence.lastOfflineAt = null;

    presence.lastSeenAt = eventTime;

    presence.lastActivityAt = null;

    presence.reconnectUntil = null;

    presence.accountedDurationMs = 0;

    presence.visitCounted = false;

    presence.reconnectCount = 0;

    presence.estimatedOfflineTime = false;

    presence.closeReason = null;


    await presence.save({

        session: dbSession

    });


    return presence;

}


// Close the current visit and save monthly accounting
export async function closeVisit(
    adminId,
    now,
    dbSession,
    reason = 'disconnected',
    estimated = false,
    expectedPresenceId = null
) {

    requireTransaction(dbSession);

    const eventTime = normalizeEventTime(now);

    const presence = await loadPresence(
        adminId,
        dbSession
    );

    if (!presence) {

        return null;

    }

    validatePresenceVersion(presence);


    // Ignore delayed events from an older visit
    if (
        expectedPresenceId &&
        presence.currentPresenceId !==
        expectedPresenceId
    ) {

        return null;

    }


    // Ignore duplicate offline events
    if (presence.status === 'offline') {

        return presence;

    }

    if (
        !presence.currentPresenceId ||
        !presence.lastOnlineAt ||
        presence.lastOfflineAt
    ) {

        throw new Error(
            'Invalid active visit'
        );

    }


    // Never move the offline time backwards
    // beyond already accounted duration
    const minimumEndTime =

        new Date(
            presence.lastOnlineAt
        ).getTime() +

        presence.accountedDurationMs;


    if (
        eventTime.getTime() < minimumEndTime ||
        (
            presence.lastSeenAt &&
            eventTime.getTime() <
            presence.lastSeenAt.getTime()
        )
    ) {

        throw new Error(
            'Offline event precedes confirmed presence'
        );

    }


    presence.status = 'offline';

    presence.activeConnections = 0;

    presence.lastOfflineAt = eventTime;

    presence.lastSeenAt = eventTime;

    presence.closeReason = reason;

    presence.estimatedOfflineTime =
        presence.estimatedOfflineTime ||
        Boolean(estimated);


    // Session revocation ends the visit
    // without allowing it to resume
    presence.reconnectUntil =

        reason === 'session_revoked'

            ? null

            : new Date(

                eventTime.getTime() +
                RECONNECT_WINDOW_MS

            );


    // Monthly totals and latest presence
    // are saved in the same transaction
    await applyMonthlyAccounting(

        presence,

        eventTime,

        dbSession

    );


    return presence;

}


// Update connections without starting a new visit
export async function updateVisitConnections(
    adminId,
    activeConnections,
    now,
    dbSession
) {

    requireTransaction(dbSession);

    validateConnectionCount(activeConnections);

    const eventTime = normalizeEventTime(now);

    const presence = await loadPresence(
        adminId,
        dbSession
    );

    if (!presence) {

        throw new Error(
            'Presence record not found'
        );

    }

    validatePresenceVersion(presence);

    if (presence.status !== 'online') {

        throw new Error(
            'Cannot update offline connections'
        );

    }

    presence.activeConnections =
        activeConnections;

    if (
        !presence.lastSeenAt ||
        eventTime > presence.lastSeenAt
    ) {

        presence.lastSeenAt = eventTime;

    }

    await presence.save({

        session: dbSession

    });

    return presence;

}


// Calculate the latest visit duration
// No database operation
export function getLatestVisitDuration(
    presence,
    now = new Date()
) {

    if (!presence?.lastOnlineAt) {

        return 0;

    }

    validatePresenceVersion(presence);

    return calculateVisitDuration(

        presence.lastOnlineAt,

        presence.lastOfflineAt,

        now

    );

}