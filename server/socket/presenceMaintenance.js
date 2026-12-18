
import {
    AdminPresence,
    AdminPresenceHistory
} from '../models/index.js';

import {
    SOFTWARE_ID,
    getDateKeys,
    getNextMidnight,
    getDurationMs
} from './presenceConfig.js';

import {
    createPresenceHistory,
    pausePresence
} from './presenceHistory.js';

// Split active history at IST midnight
export async function rolloverActivePresence(
    adminId,
    now,
    dbSession
) {

    const presence = await AdminPresence.findOne({
        admin: adminId,
        softwareId: SOFTWARE_ID,
        status: 'online'
    }).session(dbSession);

    if (!presence?.currentPresenceId) {
        return null;
    }

    let history = await AdminPresenceHistory.findOne({
        admin: adminId,
        softwareId: SOFTWARE_ID,
        presenceId: presence.currentPresenceId,
        offlineAt: null
    }).session(dbSession);

    if (!history) {
        throw new Error(
            'Active presence history not found'
        );
    }

    const { dayKey: today } = getDateKeys(now);

    while (history.dayKey < today) {

        const midnight = getNextMidnight(
            history.onlineAt
        );

        history.totalOnlineMs += getDurationMs(
            history.lastConnectedAt,
            midnight
        );

        history.offlineAt = midnight;

        history.durationSeconds = Math.floor(
            history.totalOnlineMs / 1000
        );

        history.lastConnectedAt = null;
        history.lastConfirmedAt = midnight;
        history.reconnectUntil = null;
        history.closeReason = null;

        await history.save({
            session: dbSession
        });

        // Continue the same logical visit
        const nextHistory = await createPresenceHistory(
            adminId,
            midnight,
            dbSession,
            0
        );

        nextHistory.estimatedOfflineTime =
            history.estimatedOfflineTime;

        await nextHistory.save({
            session: dbSession
        });

        history = nextHistory;

        presence.currentPresenceId =
            history.presenceId;

        await presence.save({
            session: dbSession
        });

    }

    return history;

}

// Recover interrupted history after backend restart
export async function recoverInterruptedPresence(
    adminId,
    dbSession
) {

    const presence = await AdminPresence.findOne({
        admin: adminId,
        softwareId: SOFTWARE_ID,
        status: 'online'
    }).session(dbSession);

    if (!presence) {
        return null;
    }

    const history = await AdminPresenceHistory.findOne({
        admin: adminId,
        softwareId: SOFTWARE_ID,
        presenceId: presence.currentPresenceId,
        offlineAt: null
    }).session(dbSession);

    if (!history) {
        throw new Error(
            'Interrupted presence history not found'
        );
    }

    // RAM heartbeat is unavailable after backend crash.
    // Use the last safely persisted confirmation.
    const estimatedOfflineAt = new Date(
        history.lastConfirmedAt ||
        history.lastConnectedAt ||
        history.onlineAt
    );

    await rolloverActivePresence(
        adminId,
        estimatedOfflineAt,
        dbSession
    );

    return pausePresence(
        adminId,
        estimatedOfflineAt,
        dbSession,
        'server_restart',
        true
    );

}