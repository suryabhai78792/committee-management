import {
    AdminPresenceMonthly
} from '../models/index.js';

import {
    SOFTWARE_ID
} from './presenceConfig.js';

import {
    calculateMonthlyDelta
} from './presenceCalculations.js';


// Ensure accounting runs inside a transaction
function requireTransaction(dbSession) {

    if (
        !dbSession ||
        typeof dbSession.inTransaction !== 'function' ||
        !dbSession.inTransaction()
    ) {

        throw new Error(
            'Presence accounting requires an active transaction'
        );

    }

}


// Validate the latest presence document
function validatePresence(presence) {

    if (!presence) {

        throw new Error(
            'Presence record is required'
        );

    }

    if (presence.presenceVersion !== 2) {

        throw new Error(
            'Legacy presence requires migration'
        );

    }

    if (presence.softwareId !== SOFTWARE_ID) {

        throw new Error(
            'Invalid presence software'
        );

    }

    if (
        !presence.admin ||
        !presence.currentPresenceId ||
        !presence.lastOnlineAt
    ) {

        throw new Error(
            'Incomplete presence record'
        );

    }

}


// Calculate pending monthly accounting
// No database operations
export function getPendingMonthlyAccounting(
    presence,
    endAt
) {

    validatePresence(presence);

    return calculateMonthlyDelta(

        presence.lastOnlineAt,

        endAt,

        presence.accountedDurationMs,

        presence.visitCounted

    );

}


// Save only unaccounted monthly duration
// The caller must load the presence document
// inside the same MongoDB transaction
export async function applyMonthlyAccounting(
    presence,
    endAt,
    dbSession
) {

    requireTransaction(dbSession);

    validatePresence(presence);

    if (
        presence.isNew ||
        typeof presence.save !== 'function' ||
        typeof presence.$session !== 'function' ||
        presence.$session() !== dbSession
    ) {

        throw new Error(
            'Presence must be loaded in the active transaction'
        );

    }

    const accounting =
        getPendingMonthlyAccounting(
            presence,
            endAt
        );

    const updatedAt = new Date();


    // Update only the affected months
    for (
        const entry of accounting.monthlyUpdates
    ) {

        if (
            entry.durationMs === 0 &&
            entry.visitCount === 0
        ) {

            continue;

        }

        await AdminPresenceMonthly.updateOne(

            {
                admin: presence.admin,

                softwareId: SOFTWARE_ID,

                monthKey: entry.monthKey
            },

            {
                $setOnInsert: {

                    admin: presence.admin,

                    softwareId: SOFTWARE_ID,

                    monthKey: entry.monthKey,

                    year: entry.year,

                    month: entry.month

                },

                $inc: {

                    totalOnlineMs:
                        entry.durationMs,

                    totalVisits:
                        entry.visitCount

                },

                $set: {

                    lastAggregatedAt:
                        updatedAt

                }

            },

            {
                upsert: true,

                session: dbSession,

                runValidators: true
            }

        );

    }


    // Save accounting progress in the same transaction
    presence.accountedDurationMs =
        accounting.nextAccountedDurationMs;

    presence.visitCounted =
        accounting.nextVisitCounted;


    await presence.save({

        session: dbSession

    });


    return accounting;

}