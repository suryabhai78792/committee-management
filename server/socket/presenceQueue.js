
const pendingOperations = new Map();


// Execute operations sequentially for each Admin
export function enqueuePresenceOperation(
    adminId,
    operation
) {

    const key = String(adminId);

    const previous =
        pendingOperations.get(key) ||
        Promise.resolve();

    const current = previous.then(() => {

        return operation();

    });

    // Keep the queue usable even if an operation fails
    const settled = current.then(
        () => undefined,
        () => undefined
    );

    pendingOperations.set(
        key,
        settled
    );

    // Remove completed queues from RAM
    settled.then(() => {

        if (
            pendingOperations.get(key) === settled
        ) {

            pendingOperations.delete(key);

        }

    });

    // Return the actual result or error to the caller
    return current;

}


// Check whether an Admin has pending operations
export function hasPendingPresenceOperations(
    adminId
) {

    return pendingOperations.has(
        String(adminId)
    );

}


// Get the number of Admins with pending operations
export function getPendingPresenceQueueCount() {

    return pendingOperations.size;

}


// Wait for the currently queued operations
export async function waitForPresenceOperations() {

    await Promise.all(
        [...pendingOperations.values()]
    );

}
