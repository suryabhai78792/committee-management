export const PRESENCE_LIFECYCLE = Object.freeze({

    INITIALIZING: 'initializing',

    RECOVERING: 'recovering',

    READY: 'ready',

    DEGRADED: 'degraded',

    UNAVAILABLE: 'unavailable',

    STOPPING: 'stopping'

});


export function createPresenceLifecycle() {

    const validStatuses = new Set(
        Object.values(PRESENCE_LIFECYCLE)
    );

    let status =
        PRESENCE_LIFECYCLE.INITIALIZING;

    let reason = null;

    let updatedAt = new Date();


    function getStatus() {

        return {

            status,

            reason,

            updatedAt: new Date(
                updatedAt.getTime()
            )

        };

    }


    function setStatus(
        nextStatus,
        nextReason = null
    ) {

        if (!validStatuses.has(nextStatus)) {

            throw new TypeError(
                'Invalid presence lifecycle status'
            );

        }


        if (
            nextReason !== null &&
            typeof nextReason !== 'string'
        ) {

            throw new TypeError(
                'Invalid presence lifecycle reason'
            );

        }


        // Shutdown is a terminal lifecycle state

        if (
            status === PRESENCE_LIFECYCLE.STOPPING &&
            nextStatus !== PRESENCE_LIFECYCLE.STOPPING
        ) {

            return false;

        }


        // Avoid unnecessary state updates

        if (
            status === nextStatus &&
            reason === nextReason
        ) {

            return false;

        }


        status = nextStatus;

        reason = nextReason;

        updatedAt = new Date();

        return true;

    }


    return Object.freeze({

        getStatus,

        setStatus

    });

}


export const presenceLifecycle =
    createPresenceLifecycle();