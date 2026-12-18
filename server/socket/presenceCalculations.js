import {
    getDateKeys,
    canResumePresence
} from './presenceConfig.js';


// Validate and normalize a timestamp
function toValidDate(value) {

    if (value === null || value === undefined) {

        throw new TypeError(
            'Timestamp is required'
        );

    }

    const date = new Date(value);

    if (!Number.isFinite(date.getTime())) {

        throw new TypeError(
            'Invalid timestamp'
        );

    }

    return date;

}


// Calculate the complete logical visit duration
// Short reconnect gaps are included automatically
export function calculateVisitDuration(
    onlineAt,
    offlineAt = null,
    now = new Date()
) {

    if (onlineAt === null || onlineAt === undefined) {

        return 0;

    }

    const start = toValidDate(onlineAt);

    const end = toValidDate(
        offlineAt ?? now
    );

    return Math.max(
        0,
        end.getTime() - start.getTime()
    );

}


// Determine whether the latest visit can resume
export function canResumeVisit(
    offlineAt,
    reconnectAt = new Date()
) {

    return canResumePresence(
        offlineAt,
        reconnectAt
    );

}


// Get the beginning of the next IST month
export function getNextMonthStart(
    date = new Date()
) {

    const validDate = toValidDate(date);

    const { year, month } =
        getDateKeys(validDate);

    const nextYear =
        month === 12 ? year + 1 : year;

    const nextMonth =
        month === 12 ? 1 : month + 1;

    const monthText = String(
        nextMonth
    ).padStart(2, '0');

    return new Date(
        `${nextYear}-${monthText}-01T00:00:00+05:30`
    );

}


// Split a time interval across IST calendar months
// No daily splitting and no scheduler
export function splitDurationByMonth(
    startAt,
    endAt
) {

    let cursor = toValidDate(startAt);

    const end = toValidDate(endAt);

    if (end.getTime() < cursor.getTime()) {

        throw new RangeError(
            'End time cannot precede start time'
        );

    }

    const results = [];

    while (cursor.getTime() < end.getTime()) {

        const {
            monthKey,
            year,
            month
        } = getDateKeys(cursor);

        const nextMonthStart =
            getNextMonthStart(cursor);

        const segmentEnd = new Date(
            Math.min(
                end.getTime(),
                nextMonthStart.getTime()
            )
        );

        results.push({

            monthKey,

            year,

            month,

            durationMs:
                segmentEnd.getTime() -
                cursor.getTime()

        });

        cursor = segmentEnd;

    }

    return results;

}


// Calculate only the duration not yet saved
// in the monthly summary
export function calculateMonthlyDelta(
    onlineAt,
    endAt,
    accountedDurationMs = 0,
    visitCounted = false
) {

    const start = toValidDate(onlineAt);

    const end = toValidDate(endAt);

    if (end.getTime() < start.getTime()) {

        throw new RangeError(
            'Invalid visit time range'
        );

    }

    const totalDurationMs =
        calculateVisitDuration(start, end);

    if (
        !Number.isSafeInteger(accountedDurationMs) ||
        accountedDurationMs < 0 ||
        accountedDurationMs > totalDurationMs
    ) {

        throw new RangeError(
            'Invalid accounted duration'
        );

    }

    const unaccountedStart = new Date(

        start.getTime() +
        accountedDurationMs

    );

    const monthlyUpdates =
        splitDurationByMonth(
            unaccountedStart,
            end
        ).map(entry => ({

            ...entry,

            visitCount: 0

        }));


    // Count the visit only in its starting month
    if (!visitCounted) {

        const {
            monthKey,
            year,
            month
        } = getDateKeys(start);

        const existingEntry =
            monthlyUpdates.find(
                entry =>
                    entry.monthKey === monthKey
            );

        if (existingEntry) {

            existingEntry.visitCount = 1;

        } else {

            monthlyUpdates.unshift({

                monthKey,

                year,

                month,

                durationMs: 0,

                visitCount: 1

            });

        }

    }

    return {

        totalDurationMs,

        additionalDurationMs:
            totalDurationMs -
            accountedDurationMs,

        nextAccountedDurationMs:
            totalDurationMs,

        nextVisitCounted: true,

        monthlyUpdates

    };

}