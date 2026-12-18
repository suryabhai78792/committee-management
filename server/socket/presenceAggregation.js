
import mongoose from 'mongoose';

import {
    AdminPresence,
    AdminPresenceHistory,
    AdminPresenceMonthly
} from '../models/index.js';

import {
    SOFTWARE_ID,
    getDateKeys,
    AGGREGATION_BATCH_SIZE
} from './presenceConfig.js';

import {
    enqueuePresenceOperation
} from './presenceQueue.js';

import {
    isAdminPresenceFailed
} from './presence.js';


// Aggregate one Admin's completed day
async function aggregateAdminDay(
    adminId,
    dayKey,
    now
) {

    const dbSession = await mongoose.startSession();

    let result = null;

    try {

        await dbSession.withTransaction(async () => {

            result = null;

            const records = await AdminPresenceHistory.find({
                admin: adminId,
                softwareId: SOFTWARE_ID,
                dayKey
            }).session(dbSession).lean();


            // No detailed records remaining
            if (records.length === 0) {

                result = {
                    status: 'empty'
                };

                return;

            }


            // Do not aggregate an active history
            const hasActiveHistory = records.some(
                record => !record.offlineAt
            );

            if (hasActiveHistory) {

                result = {
                    status: 'pending',
                    reason: 'Active history exists'
                };

                return;

            }


            // Wait until all reconnect windows expire
            const hasReconnectWindow = records.some(
                record =>
                    record.reconnectUntil &&
                    new Date(record.reconnectUntil).getTime() >=
                    now.getTime()
            );

            if (hasReconnectWindow) {

                result = {
                    status: 'pending',
                    reason: 'Reconnect window active'
                };

                return;

            }


            const monthKey = dayKey.slice(0, 7);

            const [year, month] = monthKey
                .split('-')
                .map(Number);


            const totalVisits = records.reduce(
                (total, record) =>
                    total + (record.visitCount ?? 1),
                0
            );


            const totalOnlineMs = records.reduce(
                (total, record) =>
                    total + (record.totalOnlineMs || 0),
                0
            );


            const monthly = await AdminPresenceMonthly.findOne({
                admin: adminId,
                softwareId: SOFTWARE_ID,
                monthKey
            }).session(dbSession);


            // Never count an already aggregated day twice
            if (monthly?.aggregatedDays.includes(dayKey)) {

                throw new Error(
                    `Day already aggregated but detailed records still exist: ${dayKey}`
                );

            }


            // Save the monthly summary
            await AdminPresenceMonthly.updateOne(
                {
                    admin: adminId,
                    softwareId: SOFTWARE_ID,
                    monthKey
                },
                {
                    $setOnInsert: {
                        admin: adminId,
                        softwareId: SOFTWARE_ID,
                        monthKey,
                        year,
                        month
                    },

                    $inc: {
                        totalOnlineDays: 1,
                        totalVisits,
                        totalOnlineMs
                    },

                    $addToSet: {
                        aggregatedDays: dayKey
                    },

                    $set: {
                        lastAggregatedAt: now
                    }
                },
                {
                    upsert: true,
                    session: dbSession
                }
            );


            // Collect the exact records being aggregated
            const recordIds = records.map(
                record => record._id
            );

            const presenceIds = records.map(
                record => record.presenceId
            );


            // Clear obsolete history reference
            // Only when the Admin is offline
            await AdminPresence.updateOne(
                {
                    admin: adminId,
                    softwareId: SOFTWARE_ID,
                    status: 'offline',
                    currentPresenceId: {
                        $in: presenceIds
                    }
                },
                {
                    $set: {
                        currentPresenceId: null,
                        reconnectUntil: null
                    }
                },
                {
                    session: dbSession
                }
            );


            // Delete only the records included in the summary
            const deletion =
                await AdminPresenceHistory.deleteMany(
                    {
                        _id: {
                            $in: recordIds
                        },
                        admin: adminId,
                        softwareId: SOFTWARE_ID,
                        dayKey
                    },
                    {
                        session: dbSession
                    }
                );


            if (deletion.deletedCount !== records.length) {

                throw new Error(
                    'Presence history deletion count mismatch'
                );

            }


            result = {
                status: 'aggregated',
                adminId: String(adminId),
                dayKey,
                monthKey,
                totalVisits,
                totalOnlineMs,
                deletedRecords: deletion.deletedCount
            };

        });

        return result;

    } finally {

        await dbSession.endSession();

    }

}



// Prevent overlapping aggregation runs
let aggregationRunning = false;


// Create aggregation result summary
function createAggregationSummary() {

    return {
        skipped: false,
        processedBatches: 0,
        checkedDays: 0,
        aggregatedDays: 0,
        deletedRecords: 0,
        totalVisits: 0,
        totalOnlineMs: 0,
        failedDays: 0,
        pendingDays: 0,
        emptyDays: 0,
        pendingEntries: []
    };

}


// Find the next batch using keyset pagination
async function getAggregationBatch(today, cursor) {

    const match = {
        softwareId: SOFTWARE_ID,
        dayKey: {
            $lt: today
        }
    };

    if (cursor) {

        match.$or = [
            {
                dayKey: {
                    $gt: cursor.dayKey
                }
            },
            {
                dayKey: cursor.dayKey,
                admin: {
                    $gt: cursor.admin
                }
            }
        ];

    }

    return AdminPresenceHistory.aggregate([

        {
            $match: match
        },

        {
            $group: {
                _id: {
                    admin: '$admin',
                    dayKey: '$dayKey'
                }
            }
        },

        {
            $sort: {
                '_id.dayKey': 1,
                '_id.admin': 1
            }
        },

        {
            $limit: AGGREGATION_BATCH_SIZE
        }

    ]);

}


// Process one Admin-day through the shared queue
async function processAggregationEntry(
    adminId,
    dayKey,
    summary
) {

    summary.checkedDays += 1;

    try {

        const result =
            await enqueuePresenceOperation(
                adminId,
                async () => {

                    if (
                        isAdminPresenceFailed(adminId)
                    ) {

                        return {
                            status: 'pending',
                            reason:
                                'Admin presence requires recovery'
                        };

                    }

                    return aggregateAdminDay(
                        adminId,
                        dayKey,
                        new Date()
                    );

                }
            );


        if (result?.status === 'empty') {

            summary.emptyDays += 1;

            return;

        }


        if (result?.status !== 'aggregated') {

            summary.pendingDays += 1;

            summary.pendingEntries.push({
                adminId: String(adminId),
                dayKey,
                reason:
                    result?.reason ||
                    'Aggregation pending'
            });

            return;

        }


        summary.aggregatedDays += 1;

        summary.deletedRecords +=
            result.deletedRecords;

        summary.totalVisits +=
            result.totalVisits;

        summary.totalOnlineMs +=
            result.totalOnlineMs;


    } catch (error) {

        summary.failedDays += 1;

        summary.pendingEntries.push({
            adminId: String(adminId),
            dayKey,
            reason: error.message
        });

        console.error(
            'Presence aggregation failed:',
            String(adminId),
            dayKey,
            error.message
        );

    }

}


// Aggregate old history in bounded batches
// Or retry only explicitly supplied entries
export async function aggregateOldPresenceHistory(
    now = new Date(),
    retryEntries = null
) {

    if (aggregationRunning) {

        return {
            skipped: true,
            reason: 'Aggregation already running'
        };

    }

    if (
        retryEntries !== null &&
        !Array.isArray(retryEntries)
    ) {

        throw new TypeError(
            'retryEntries must be an array or null'
        );

    }

    aggregationRunning = true;

    try {

        const { dayKey: today } = getDateKeys(now);

        const summary = createAggregationSummary();


        // Retry only pending or failed entries
        if (retryEntries !== null) {

            const uniqueEntries = new Map();

            for (const entry of retryEntries) {

                if (
                    !entry ||
                    !mongoose.isObjectIdOrHexString(
                        entry.adminId
                    ) ||
                    typeof entry.dayKey !== 'string' ||
                    !/^\d{4}-\d{2}-\d{2}$/.test(
                        entry.dayKey
                    ) ||
                    entry.dayKey >= today
                ) {

                    throw new Error(
                        'Invalid aggregation retry entry'
                    );

                }

                const key =
                    `${entry.adminId}:${entry.dayKey}`;

                uniqueEntries.set(key, entry);

            }

            const entries = [
                ...uniqueEntries.values()
            ];

            for (
                let offset = 0;
                offset < entries.length;
                offset += AGGREGATION_BATCH_SIZE
            ) {

                const batch = entries.slice(
                    offset,
                    offset + AGGREGATION_BATCH_SIZE
                );

                summary.processedBatches += 1;

                for (const entry of batch) {

                    await processAggregationEntry(
                        entry.adminId,
                        entry.dayKey,
                        summary
                    );

                }

            }

            return summary;

        }


        // Normal daily aggregation
        let cursor = null;

        while (true) {

            const batch =
                await getAggregationBatch(
                    today,
                    cursor
                );

            if (batch.length === 0) {

                break;

            }

            summary.processedBatches += 1;


            // Process transactions sequentially
            for (const entry of batch) {

                await processAggregationEntry(
                    entry._id.admin,
                    entry._id.dayKey,
                    summary
                );

            }


            // Advance beyond this batch, including
            // entries that are pending or failed
            const lastEntry =
                batch[batch.length - 1];

            cursor = {
                admin: lastEntry._id.admin,
                dayKey: lastEntry._id.dayKey
            };


            if (
                batch.length <
                AGGREGATION_BATCH_SIZE
            ) {

                break;

            }

        }

        return summary;

    } finally {

        aggregationRunning = false;

    }

}
