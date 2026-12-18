
export const SOFTWARE_ID = 'committee-management';


// Socket.IO heartbeat configuration
export const HEARTBEAT_INTERVAL_MS = 5 * 1000;

export const HEARTBEAT_TIMEOUT_MS = 5 * 1000;


// Resume the same presence history within 120 seconds
export const RECONNECT_WINDOW_MS = 120 * 1000;


// Indian Standard Time
export const TIME_ZONE = 'Asia/Kolkata';


// Daily aggregation at 12:05 AM IST
export const AGGREGATION_HOUR = 0;

export const AGGREGATION_MINUTE = 5;


// Retry only when maintenance remains incomplete
export const AGGREGATION_RETRY_MS = 5 * 60 * 1000;

// Maximum Admin-day entries per aggregation batch
export const AGGREGATION_BATCH_SIZE = 100;

// Check midnight confirmation in RAM only
export const MIDNIGHT_CHECK_INTERVAL_MS = 10 * 1000;

// Maximum concurrent midnight rollover operations
export const MIDNIGHT_ROLLOVER_CONCURRENCY = 5;

// IST date formatter
const dateFormatter = new Intl.DateTimeFormat(
    'en-CA',
    {
        timeZone: TIME_ZONE,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }
);


// Get Indian calendar date and month
export function getDateKeys(date = new Date()) {

    const parts = Object.fromEntries(
        dateFormatter
            .formatToParts(date)
            .map(part => [part.type, part.value])
    );

    return {
        dayKey: `${parts.year}-${parts.month}-${parts.day}`,
        monthKey: `${parts.year}-${parts.month}`,
        year: Number(parts.year),
        month: Number(parts.month)
    };

}


// Calculate the next IST midnight
export function getNextMidnight(date = new Date()) {

    const { dayKey } = getDateKeys(date);

    const midnight = new Date(
        `${dayKey}T00:00:00+05:30`
    );

    return new Date(
        midnight.getTime() + 86400000
    );

}


// Calculate the next daily aggregation time
export function getNextAggregationTime(
    date = new Date()
) {

    const { dayKey } = getDateKeys(date);

    const hour = String(
        AGGREGATION_HOUR
    ).padStart(2, '0');

    const minute = String(
        AGGREGATION_MINUTE
    ).padStart(2, '0');

    const scheduledAt = new Date(
        `${dayKey}T${hour}:${minute}:00+05:30`
    );

    if (scheduledAt.getTime() <= date.getTime()) {

        return new Date(
            scheduledAt.getTime() + 86400000
        );

    }

    return scheduledAt;

}


// Calculate duration in milliseconds
export function getDurationMs(start, end) {

    if (!start || !end) return 0;

    return Math.max(
        0,
        new Date(end).getTime() -
        new Date(start).getTime()
    );

}


// Determine whether the same history can resume
export function canResumePresence(
    offlineAt,
    reconnectAt
) {

    if (!offlineAt || !reconnectAt) {

        return false;

    }

    const elapsed =
        new Date(reconnectAt).getTime() -
        new Date(offlineAt).getTime();

    return (
        elapsed >= 0 &&
        elapsed <= RECONNECT_WINDOW_MS
    );

}

// Central Presence Write & Recovery Configuration

export const PRESENCE_RECOVERY_CONCURRENCY = 5;

export const PRESENCE_RETRY_INITIAL_MS = 5000;

export const PRESENCE_RETRY_MAX_MS = 60000;

// Maximum database records fetched per recovery page
export const PRESENCE_RECOVERY_BATCH_SIZE = 100;

// Maximum startup recovery time
export const PRESENCE_STARTUP_DEADLINE_MS =
    10 * 60 * 1000;