import {
    PRESENCE_RECOVERY_CONCURRENCY,
    PRESENCE_RETRY_INITIAL_MS,
    PRESENCE_RETRY_MAX_MS
} from './presenceConfig.js';


// Identify temporary MongoDB errors
export function isRetryablePresenceError(error) {

    if (!error) return false;

    const retryableLabels = [
        'TransientTransactionError',
        'UnknownTransactionCommitResult',
        'RetryableWriteError'
    ];

    if (
        retryableLabels.some(label =>
            error.hasErrorLabel?.(label)
        )
    ) {
        return true;
    }

    const retryableNames = [
        'MongoNetworkError',
        'MongoNetworkTimeoutError',
        'MongoServerSelectionError',
        'MongoNotConnectedError',
        'MongoPoolClearedError'
    ];

    if (retryableNames.includes(error.name)) {
        return true;
    }

    const retryableCodes = [
        6, 7, 89, 91, 112, 189,
        262, 9001, 10107, 11600,
        11602, 13435, 13436
    ];

    return retryableCodes.includes(error.code);

}


// Create one central presence write manager
export function createPresenceWriteManager({

    isConnected,

    execute,

    isRetryable = isRetryablePresenceError,

    concurrency = PRESENCE_RECOVERY_CONCURRENCY,

    initialRetryMs = PRESENCE_RETRY_INITIAL_MS,

    maxRetryMs = PRESENCE_RETRY_MAX_MS,

    discardPermanentFailures = false

} = {}) {

    if (
        typeof isConnected !== 'function' ||
        typeof execute !== 'function'
    ) {
        throw new TypeError(
            'Database connection and executor are required'
        );
    }

    if (
        !Number.isSafeInteger(concurrency) ||
        concurrency < 1 ||
        !Number.isSafeInteger(initialRetryMs) ||
        initialRetryMs < 1 ||
        !Number.isSafeInteger(maxRetryMs) ||
        maxRetryMs < initialRetryMs
    ) {
        throw new RangeError(
            'Invalid presence manager configuration'
        );
    }


    // Each admin has an independent FIFO queue
    const queues = new Map();

    // Admins waiting for retry
    const retryQueue = new Map();

    // Permanent failures requiring manual review
    const blockedAdmins = new Map();

    // Currently processing admins
    const activeAdmins = new Set();
    // Startup recovery completion observers
    const recoveryObservers = new Map();

    let retryTimer = null;

    let workerPromise = null;

    let paused = false;

    let stopped = false;

    let preferRetry = true;


    // Notify recovery observers without removing queued events
    function notifyRecovery(adminId, operationId, result) {

        const key = String(adminId);

        const observers = recoveryObservers.get(key);

        if (!observers) return;

        const observer = observers.get(operationId);

        if (!observer) return;

        observers.delete(operationId);

        if (!observers.size) {

            recoveryObservers.delete(key);

        }

        observer.resolve(result);

    }

    function cancelRecoveryObservers(
        reason = 'Presence recovery cancelled'
    ) {
        let cancelled = 0;

        for (
            const [adminId, observers]
            of recoveryObservers
        ) {
            for (const operationId of observers.keys()) {

                notifyRecovery(
                    adminId,
                    operationId,
                    {
                        status: 'cancelled',
                        adminId,
                        operationId,
                        error: reason
                    }
                );

                cancelled += 1;
            }
        }

        return cancelled;
    }

    // Queue an operation and observe its recovery outcome
    function enqueueForRecovery(
        adminId,
        operationId,
        operation
    ) {

        if (stopped) {

            return Promise.reject(
                new Error('Presence write manager stopped')
            );

        }

        if (
            !adminId ||
            typeof operationId !== 'string' ||
            !operationId.trim() ||
            typeof operation !== 'function'
        ) {

            return Promise.reject(
                new TypeError('Invalid recovery operation')
            );

        }

        const key = String(adminId);

        const blocked = blockedAdmins.get(key);

        if (blocked) {

            return Promise.resolve({

                status: 'blocked',

                adminId: key,

                operationId,

                blockedOperationId: blocked.operationId,

                error: blocked.error

            });

        }

        let observers = recoveryObservers.get(key);

        if (!observers) {

            observers = new Map();

            recoveryObservers.set(key, observers);

        }

        const existing = observers.get(operationId);

        if (existing) {

            return existing.promise;

        }

        let resolve;

        const promise = new Promise(res => {

            resolve = res;

        });

        observers.set(operationId, {

            promise,

            resolve

        });

        enqueue(key, operationId, operation)

            .then(result => {

                notifyRecovery(key, operationId, {

                    status: 'completed',

                    adminId: key,

                    operationId,

                    result

                });

            })

            .catch(error => {

                notifyRecovery(key, operationId, {

                    status: 'failed',

                    adminId: key,

                    operationId,

                    error: error.message

                });

            });

        return promise;

    }

    function canProcess() {

        return (
            !stopped &&
            !paused &&
            isConnected()
        );

    }


    function clearRetryTimer() {

        if (retryTimer !== null) {

            clearTimeout(retryTimer);

            retryTimer = null;

        }

    }


    // Select normal and retry operations fairly
    function selectBatch(commitPreference = true) {

        const normal = [];

        const retries = [];

        const now = Date.now();


        for (const [adminId, queue] of queues) {

            if (
                !queue.length ||
                activeAdmins.has(adminId) ||
                blockedAdmins.has(adminId)
            ) {
                continue;
            }

            const retry = retryQueue.get(adminId);

            if (retry) {

                if (retry.retryAt <= now) {

                    retries.push(adminId);

                }

            } else {

                normal.push(adminId);

            }

        }


        const batch = [];
        let nextPreferRetry = preferRetry;
        let normalIndex = 0;

        let retryIndex = 0;


        while (batch.length < concurrency) {

            const hasNormal =
                normalIndex < normal.length;

            const hasRetry =
                retryIndex < retries.length;


            if (!hasNormal && !hasRetry) {

                break;

            }


            if (hasRetry && (!hasNormal || nextPreferRetry)) {

                batch.push(
                    retries[retryIndex++]
                );

                nextPreferRetry = false;

            } else {

                batch.push(
                    normal[normalIndex++]
                );

                nextPreferRetry = true;

            }

        }

        if (commitPreference && batch.length > 0) {

            preferRetry = nextPreferRetry;

        }

        return batch;

    }


    // Process only the first pending event of an admin
    async function processAdmin(adminId) {

        const queue = queues.get(adminId);

        const event = queue?.[0];


        if (!event || !canProcess()) {

            return;

        }


        activeAdmins.add(adminId);


        try {

            const result = await execute(

                event.operation,

                {

                    adminId,

                    operationId: event.operationId

                }

            );


            // Remove only successfully committed events
            queue.shift();

            retryQueue.delete(adminId);

            blockedAdmins.delete(adminId);


            event.resolve(result);


            if (!queue.length) {

                queues.delete(adminId);

            } else {

                // Move remaining events to the queue tail
                queues.delete(adminId);

                queues.set(adminId, queue);

            }


        } catch (error) {


            // Preserve the event if MongoDB disconnected
            if (!canProcess()) {

                retryQueue.set(adminId, {

                    attempts: event.attempts,

                    retryAt: Date.now(),

                    error: error.message

                });

                return;

            }


            // Permanent errors must not retry endlessly
            if (!isRetryable(error)) {

                if (discardPermanentFailures) {

                    const discardedEvents = queues.get(adminId) || [];

                    queues.delete(adminId);

                    retryQueue.delete(adminId);

                    blockedAdmins.delete(adminId);

                    for (const discardedEvent of discardedEvents) {

                        discardedEvent.reject(error);

                    }

                    console.warn(
                        '[Presence] Failed usage events discarded:',
                        adminId,
                        `Events: ${discardedEvents.length}`,
                        error.message
                    );

                    return;

                }

                retryQueue.delete(adminId);

                const failure = {

                    adminId,

                    operationId: event.operationId,

                    failedAt: new Date(),

                    error: error.message

                };

                blockedAdmins.set(adminId, failure);


                // Report failure to recovery observers
                // Preserve the original queued operations
                const observers = recoveryObservers.get(adminId);

                if (observers) {

                    for (const operationId of observers.keys()) {

                        notifyRecovery(adminId, operationId, {

                            status: operationId === event.operationId

                                ? 'permanent-failure'

                                : 'blocked',

                            adminId,

                            operationId,

                            blockedOperationId: event.operationId,

                            error: failure.error

                        });

                    }

                }


                console.error(

                    '[Presence] Permanent write failure:',

                    adminId,

                    error.message

                );

                return;

            }



            // Temporary failure: exponential backoff
            event.attempts += 1;


            const delay = Math.min(

                initialRetryMs *

                (2 ** Math.min(event.attempts - 1, 30)),

                maxRetryMs

            );


            retryQueue.set(adminId, {

                attempts: event.attempts,

                retryAt: Date.now() + delay,

                error: error.message

            });


            console.warn(

                '[Presence] Write retry scheduled:',

                adminId,

                `Delay: ${delay}ms`

            );


        } finally {

            activeAdmins.delete(adminId);

        }

    }


    // One central retry timer for all admins
    function scheduleRetry() {

        clearRetryTimer();


        if (!canProcess()) {

            return;

        }


        let nextRetryAt = Infinity;


        for (const retry of retryQueue.values()) {

            nextRetryAt = Math.min(

                nextRetryAt,

                retry.retryAt

            );

        }


        if (!Number.isFinite(nextRetryAt)) {

            return;

        }


        const delay = Math.max(

            0,

            nextRetryAt - Date.now()

        );


        retryTimer = setTimeout(() => {

            retryTimer = null;

            kick();

        }, delay);

    }


    // Process batches sequentially
    async function runWorker() {

        while (canProcess()) {

            const batch = selectBatch();


            if (!batch.length) {

                break;

            }


            // Maximum five admins in one batch
            await Promise.allSettled(

                batch.map(adminId =>

                    processAdmin(adminId)

                )

            );

        }

    }


    // Prevent duplicate workers
    function kick() {

        if (
            workerPromise ||
            !canProcess()
        ) {

            return;

        }


        clearRetryTimer();


        workerPromise = Promise.resolve()

            .then(runWorker)

            .catch(error => {

                console.error(

                    '[Presence] Worker failure:',

                    error.message

                );

            })

            .finally(() => {

                workerPromise = null;


                if (!canProcess()) {

                    return;

                }


                if (selectBatch(false).length) {
                    kick();

                } else {

                    scheduleRetry();

                }

            });

    }


    // Add an event without losing its original timestamp
    function enqueue(

        adminId,

        operationId,

        operation

    ) {

        if (stopped) {

            return Promise.reject(

                new Error(
                    'Presence write manager stopped'
                )

            );

        }


        if (
            !adminId ||
            !operationId ||
            typeof operation !== 'function'
        ) {

            return Promise.reject(

                new TypeError(
                    'Invalid presence operation'
                )

            );

        }


        const key = String(adminId);


        let queue = queues.get(key);


        if (!queue) {

            queue = [];

            queues.set(key, queue);

        }


        // Reuse an already queued operation
        const existing = queue.find(event =>

            event.operationId === operationId

        );


        if (existing) {

            return existing.promise;

        }


        let resolve;

        let reject;


        const promise = new Promise((res, rej) => {

            resolve = res;

            reject = rej;

        });


        queue.push({

            operationId,

            operation,

            attempts: 0,

            promise,

            resolve,

            reject

        });


        kick();


        return promise;

    }


    // Called when MongoDB disconnects
    function pause() {

        paused = true;

        clearRetryTimer();

    }


    // Called when MongoDB reconnects
    function resume() {

        if (stopped) return;


        paused = false;


        // Pending retries become eligible immediately
        for (const retry of retryQueue.values()) {

            retry.retryAt = Date.now();

        }


        kick();

    }


    // Retry a manually reviewed permanent failure
    function retryBlockedAdmin(adminId) {

        const key = String(adminId);


        if (!blockedAdmins.has(key)) {

            return false;

        }


        blockedAdmins.delete(key);

        retryQueue.delete(key);


        const event = queues.get(key)?.[0];


        if (event) {

            event.attempts = 0;

        }


        kick();

        return true;

    }



    // Read diagnostics without MongoDB queries
    function getStatus() {

        let pendingEvents = 0;

        let pendingRecoveryObservers = 0;


        for (const queue of queues.values()) {

            pendingEvents += queue.length;

        }


        for (const observers of recoveryObservers.values()) {

            pendingRecoveryObservers += observers.size;

        }


        return {

            pendingAdmins: queues.size,

            pendingEvents,

            retryAdmins: retryQueue.size,

            blockedAdmins: blockedAdmins.size,

            activeAdmins: activeAdmins.size,

            pendingRecoveryObservers,

            workerRunning: workerPromise !== null,

            retryTimerActive: retryTimer !== null,

            databaseConnected: isConnected(),

            paused,

            stopped,

            concurrency

        };

    }



    function hasFailedAdmin(adminId) {

        const key = String(adminId);


        return (

            retryQueue.has(key) ||

            blockedAdmins.has(key)

        );

    }


    function getFailedAdmins() {

        return [...new Set([

            ...retryQueue.keys(),

            ...blockedAdmins.keys()

        ])];

    }


    function getBlockedAdmins() {

        return [...blockedAdmins.values()];

    }


    // Stop new processing and wait for active batch
    async function stop() {

        stopped = true;

        clearRetryTimer();


        if (workerPromise) {

            await workerPromise;

        }


        return getStatus();

    }


    return {

        enqueue,

        enqueueForRecovery,

        cancelRecoveryObservers,

        pause,

        resume,

        getStatus,

        hasFailedAdmin,

        getFailedAdmins,

        getBlockedAdmins,

        retryBlockedAdmin,

        stop

    };

}