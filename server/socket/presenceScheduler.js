
import {
    getNextMidnight,
    MIDNIGHT_CHECK_INTERVAL_MS
} from './presenceConfig.js';

import {
    checkMidnightRollover
} from './presence.js';


// Midnight scheduler state
let midnightTimer = null;

let midnightSchedulerRunning = false;

let midnightTask = null;

let schedulerGeneration = 0;

let nextMidnightCheckAt = null;


// Schedule a single midnight check
function scheduleMidnightCheck(
    scheduledAt,
    generation
) {

    if (
        !midnightSchedulerRunning ||
        generation !== schedulerGeneration
    ) {
        return;
    }

    if (midnightTimer !== null) {

        clearTimeout(midnightTimer);

    }

    const delay = Math.max(
        0,
        scheduledAt.getTime() - Date.now()
    );

    nextMidnightCheckAt = scheduledAt;

    midnightTimer = setTimeout(() => {

        midnightTimer = null;

        nextMidnightCheckAt = null;

        midnightTask = executeMidnightCheck(
            generation
        ).finally(() => {

            midnightTask = null;

        });

    }, delay);

}


// Schedule the next IST midnight
function scheduleNextMidnight(generation) {

    const nextMidnight = getNextMidnight(
        new Date()
    );

    scheduleMidnightCheck(
        nextMidnight,
        generation
    );

}


// Schedule retry only when necessary
function scheduleMidnightRetry(generation) {

    const retryAt = new Date(
        Date.now() +
        MIDNIGHT_CHECK_INTERVAL_MS
    );

    scheduleMidnightCheck(
        retryAt,
        generation
    );

}


// Execute bounded midnight rollover
async function executeMidnightCheck(
    generation
) {

    if (
        !midnightSchedulerRunning ||
        generation !== schedulerGeneration
    ) {
        return;
    }

    try {

        const summary =
            await checkMidnightRollover();

        if (
            !midnightSchedulerRunning ||
            generation !== schedulerGeneration
        ) {
            return;
        }

        // Another check is already running
        if (summary.skipped) {

            scheduleMidnightRetry(generation);

            return;

        }

        // Log only actual maintenance activity
        if (
            summary.rolledOverAdmins > 0 ||
            summary.failedAdmins > 0
        ) {

            console.log(
                'Midnight rollover summary:',
                summary
            );

        }

        // Retry only while active Admins
        // still require midnight rollover
        if (summary.pendingAdmins > 0) {

            scheduleMidnightRetry(generation);

            return;

        }

        // All eligible active Admins processed
        scheduleNextMidnight(generation);

    } catch (error) {

        console.error(
            'Midnight scheduler failed:',
            error.message
        );

        scheduleMidnightRetry(generation);

    }

}


// Start midnight scheduler
export function startMidnightScheduler() {

    if (
        midnightSchedulerRunning ||
        midnightTask !== null
    ) {

        return false;

    }

    midnightSchedulerRunning = true;

    schedulerGeneration += 1;

    scheduleNextMidnight(
        schedulerGeneration
    );

    console.log(
        'Dynamic midnight scheduler started'
    );

    return true;

}


// Stop scheduler and wait for running work
export async function stopMidnightScheduler() {

    midnightSchedulerRunning = false;

    schedulerGeneration += 1;

    if (midnightTimer !== null) {

        clearTimeout(midnightTimer);

        midnightTimer = null;

    }

    nextMidnightCheckAt = null;

    if (midnightTask !== null) {

        await midnightTask;

    }

}


// Return scheduler status without database queries
export function getMidnightSchedulerStatus() {

    return {

        running: midnightSchedulerRunning,

        timerScheduled: midnightTimer !== null,

        taskRunning: midnightTask !== null,

        nextCheckAt: nextMidnightCheckAt

    };

}
