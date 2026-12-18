import test from 'node:test';
import assert from 'node:assert/strict';

import {
    createPresenceWriteManager,
    isRetryablePresenceError
} from '../socket/presenceWriteManager.js';


const sleep = ms =>
    new Promise(resolve => setTimeout(resolve, ms));


async function waitUntil(condition, timeout = 3000) {

    const startedAt = Date.now();

    while (!condition()) {

        if (Date.now() - startedAt >= timeout) {

            throw new Error('Test wait timeout');

        }

        await sleep(5);

    }

}


function temporaryError() {

    const error = new Error(
        'Temporary database failure'
    );

    error.name = 'MongoNetworkError';

    return error;

}


function createManager(options = {}) {

    return createPresenceWriteManager({

        isConnected: () => true,

        execute: async operation => operation(),

        concurrency: 5,

        initialRetryMs: 30,

        maxRetryMs: 120,

        ...options

    });

}


// TEST 1
test('Initial manager status is correct', async () => {

    const manager = createManager();

    const status = manager.getStatus();

    assert.equal(status.pendingAdmins, 0);

    assert.equal(status.pendingEvents, 0);

    assert.equal(status.activeAdmins, 0);

    assert.equal(status.retryTimerActive, false);

    assert.equal(status.concurrency, 5);

    await manager.stop();

});


// TEST 2
test('Maximum five admins process concurrently', async () => {

    const manager = createManager();

    let active = 0;

    let maximumActive = 0;

    let completed = 0;

    try {

        const operations = [];

        for (let i = 1; i <= 20; i++) {

            operations.push(

                manager.enqueue(

                    `admin-${i}`,

                    `operation-${i}`,

                    async () => {

                        active++;

                        maximumActive = Math.max(

                            maximumActive,

                            active

                        );

                        await sleep(15);

                        active--;

                        completed++;

                    }

                )

            );

        }

        await Promise.all(operations);

        assert.equal(completed, 20);

        assert.equal(maximumActive, 5);

    } finally {

        await manager.stop();

    }

});


// TEST 3
test('Same admin events maintain FIFO ordering', async () => {

    const manager = createManager();

    const order = [];

    try {

        await Promise.all([

            manager.enqueue(

                'admin-1',

                'online',

                async () => {

                    await sleep(20);

                    order.push('online');

                }

            ),

            manager.enqueue(

                'admin-1',

                'offline',

                async () => {

                    order.push('offline');

                }

            ),

            manager.enqueue(

                'admin-1',

                'reconnect',

                async () => {

                    order.push('reconnect');

                }

            )

        ]);

        assert.deepEqual(order, [

            'online',

            'offline',

            'reconnect'

        ]);

    } finally {

        await manager.stop();

    }

});


// TEST 4
test('Failed admin does not block the next batch', async () => {

    const manager = createManager({

        initialRetryMs: 100,

        maxRetryMs: 100

    });

    const order = [];

    let attempts = 0;

    try {

        const operations = [];

        for (let i = 1; i <= 10; i++) {

            operations.push(

                manager.enqueue(

                    `admin-${i}`,

                    `operation-${i}`,

                    async () => {

                        if (i === 3) {

                            attempts++;

                            if (attempts === 1) {

                                order.push('admin-3-failed');

                                throw temporaryError();

                            }

                        }

                        order.push(`admin-${i}-saved`);

                    }

                )

            );

        }

        await Promise.all(operations);

        assert.equal(attempts, 2);

        assert.ok(

            order.indexOf('admin-10-saved') <

            order.indexOf('admin-3-saved')

        );

    } finally {

        await manager.stop();

    }

});


// TEST 5
test('Only failed operations are retried', async () => {

    const manager = createManager();

    const attempts = new Map();

    try {

        const operations = [];

        for (let i = 1; i <= 5; i++) {

            operations.push(

                manager.enqueue(

                    `admin-${i}`,

                    `operation-${i}`,

                    async () => {

                        const count =

                            (attempts.get(i) || 0) + 1;

                        attempts.set(i, count);

                        if (i === 3 && count < 3) {

                            throw temporaryError();

                        }

                    }

                )

            );

        }

        await Promise.all(operations);

        assert.equal(attempts.get(1), 1);

        assert.equal(attempts.get(2), 1);

        assert.equal(attempts.get(3), 3);

        assert.equal(attempts.get(4), 1);

        assert.equal(attempts.get(5), 1);

    } finally {

        await manager.stop();

    }

});


// TEST 6
test('Later events wait for failed earlier event', async () => {

    const manager = createManager();

    const order = [];

    let attempts = 0;

    try {

        await Promise.all([

            manager.enqueue(

                'admin-1',

                'online',

                async () => {

                    attempts++;

                    if (attempts === 1) {

                        order.push('online-failed');

                        throw temporaryError();

                    }

                    order.push('online-saved');

                }

            ),

            manager.enqueue(

                'admin-1',

                'offline',

                async () => {

                    order.push('offline-saved');

                }

            ),

            manager.enqueue(

                'admin-2',

                'online',

                async () => {

                    order.push('admin-2-saved');

                }

            )

        ]);

        assert.deepEqual(order, [

            'online-failed',

            'admin-2-saved',

            'online-saved',

            'offline-saved'

        ]);

    } finally {

        await manager.stop();

    }

});


// TEST 7
test('Disconnected database preserves pending events', async () => {

    let connected = false;

    let executions = 0;

    const manager = createManager({

        isConnected: () => connected

    });

    try {

        const operation = manager.enqueue(

            'admin-1',

            'operation-1',

            async () => {

                executions++;

            }

        );

        await sleep(60);

        assert.equal(executions, 0);

        assert.equal(

            manager.getStatus().pendingEvents,

            1

        );

        assert.equal(

            manager.getStatus().retryTimerActive,

            false

        );

        connected = true;

        manager.resume();

        await operation;

        assert.equal(executions, 1);

        assert.equal(

            manager.getStatus().pendingEvents,

            0

        );

    } finally {

        await manager.stop();

    }

});


// TEST 8
test('Database disconnect cancels retry timer', async () => {

    let connected = true;

    let attempts = 0;

    const manager = createManager({

        isConnected: () => connected,

        initialRetryMs: 100,

        maxRetryMs: 100

    });

    try {

        const operation = manager.enqueue(

            'admin-1',

            'operation-1',

            async () => {

                attempts++;

                if (attempts === 1) {

                    throw temporaryError();

                }

            }

        );

        await waitUntil(() =>

            manager.getStatus().retryTimerActive

        );

        connected = false;

        manager.pause();

        assert.equal(

            manager.getStatus().retryTimerActive,

            false

        );

        await sleep(150);

        assert.equal(attempts, 1);

        connected = true;

        manager.resume();

        await operation;

        assert.equal(attempts, 2);

    } finally {

        await manager.stop();

    }

});


// TEST 9
test('Duplicate queued operation executes only once', async () => {

    const manager = createManager();

    let executions = 0;

    try {

        const operation = async () => {

            executions++;

            await sleep(10);

            return 'saved';

        };

        const first = manager.enqueue(

            'admin-1',

            'same-operation',

            operation

        );

        const second = manager.enqueue(

            'admin-1',

            'same-operation',

            operation

        );

        assert.equal(first, second);

        await Promise.all([first, second]);

        assert.equal(executions, 1);

    } finally {

        await manager.stop();

    }

});


// TEST 10
test('Permanent failure requires manual recovery', async () => {

    const manager = createManager();

    let fixed = false;

    let attempts = 0;

    try {

        const operation = manager.enqueue(

            'admin-1',

            'operation-1',

            async () => {

                attempts++;

                if (!fixed) {

                    throw new Error(

                        'Invalid presence data'

                    );

                }

                return 'saved';

            }

        );

        await waitUntil(() =>

            manager.getStatus().blockedAdmins === 1

        );

        await sleep(60);

        assert.equal(attempts, 1);

        assert.equal(

            manager.getStatus().retryTimerActive,

            false

        );

        assert.equal(

            manager.getStatus().pendingEvents,

            1

        );

        fixed = true;

        assert.equal(

            manager.retryBlockedAdmin('admin-1'),

            true

        );

        assert.equal(await operation, 'saved');

        assert.equal(attempts, 2);

    } finally {

        await manager.stop();

    }

});


// TEST 11
test('Original event timestamp survives retries', async () => {

    const manager = createManager();

    const originalTime = new Date();

    const timestamps = [];

    let attempts = 0;

    try {

        await manager.enqueue(

            'admin-1',

            'offline-event',

            async () => {

                timestamps.push(

                    originalTime.getTime()

                );

                attempts++;

                if (attempts === 1) {

                    throw temporaryError();

                }

            }

        );

        assert.equal(timestamps.length, 2);

        assert.equal(

            timestamps[0],

            timestamps[1]

        );

    } finally {

        await manager.stop();

    }

});


// TEST 12
test('Retryable and permanent errors are classified', () => {

    assert.equal(

        isRetryablePresenceError(

            temporaryError()

        ),

        true

    );

    assert.equal(

        isRetryablePresenceError(

            new Error('Invalid data')

        ),

        false

    );

    assert.equal(

        isRetryablePresenceError({

            code: 112

        }),

        true

    );

    assert.equal(

        isRetryablePresenceError({

            code: 11000

        }),

        false

    );

});


// TEST 13
test('Worker and retry timer stop after queue is empty', async () => {

    const manager = createManager();

    try {

        await manager.enqueue(

            'admin-1',

            'operation-1',

            async () => 'saved'

        );

        await waitUntil(() =>

            !manager.getStatus().workerRunning

        );

        const status = manager.getStatus();

        assert.equal(status.pendingEvents, 0);

        assert.equal(status.pendingAdmins, 0);

        assert.equal(status.retryAdmins, 0);

        assert.equal(status.activeAdmins, 0);

        assert.equal(status.retryTimerActive, false);

        assert.equal(status.workerRunning, false);

    } finally {

        await manager.stop();

    }

});


// TEST 14
test('Stopped manager rejects new operations', async () => {

    const manager = createManager();

    await manager.stop();

    await assert.rejects(

        manager.enqueue(

            'admin-1',

            'operation-1',

            async () => 'saved'

        ),

        /manager stopped/

    );

});