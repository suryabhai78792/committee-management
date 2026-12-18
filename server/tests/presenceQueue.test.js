
import test from 'node:test';
import assert from 'node:assert/strict';

import {
    enqueuePresenceOperation,
    hasPendingPresenceOperations,
    getPendingPresenceQueueCount,
    waitForPresenceOperations
} from '../socket/presenceQueue.js';


// Test 1: Operations execute in order
test('Same Admin operations execute sequentially', async () => {

    const order = [];

    const first = enqueuePresenceOperation(
        'admin-1',
        async () => {

            order.push('first-start');

            await Promise.resolve();

            order.push('first-end');

        }
    );

    const second = enqueuePresenceOperation(
        'admin-1',
        async () => {

            order.push('second-start');
            order.push('second-end');

        }
    );

    await Promise.all([first, second]);

    assert.deepEqual(order, [
        'first-start',
        'first-end',
        'second-start',
        'second-end'
    ]);

});


// Test 2: Different Admin queues are independent
test('Different Admin queues run independently', async () => {

    let release;

    const gate = new Promise(resolve => {
        release = resolve;
    });

    const first = enqueuePresenceOperation(
        'admin-2',
        () => gate
    );

    try {

        const result = await enqueuePresenceOperation(
            'admin-3',
            async () => 'completed'
        );

        assert.equal(result, 'completed');

        assert.equal(
            hasPendingPresenceOperations('admin-2'),
            true
        );

    } finally {

        release();

        await first;

    }

});


// Test 3: Failed operations return errors
test('Queue returns operation errors', async () => {

    await assert.rejects(

        enqueuePresenceOperation(
            'admin-4',
            async () => {

                throw new Error('Test failure');

            }
        ),

        /Test failure/

    );

});


// Test 4: Queue remains usable after rejection
test('Queue remains usable after an operation fails', async () => {

    const failed = enqueuePresenceOperation(
        'admin-5',
        async () => {

            throw new Error('Operation failed');

        }
    );

    const next = enqueuePresenceOperation(
        'admin-5',
        async () => 'success'
    );

    await assert.rejects(
        failed,
        /Operation failed/
    );

    assert.equal(
        await next,
        'success'
    );

});


// Test 5: Completed queues are removed from RAM
test('Completed queues are removed from memory', async () => {

    await enqueuePresenceOperation(
        'admin-6',
        async () => true
    );

    await waitForPresenceOperations();

    assert.equal(
        hasPendingPresenceOperations('admin-6'),
        false
    );

    assert.equal(
        getPendingPresenceQueueCount(),
        0
    );

});
