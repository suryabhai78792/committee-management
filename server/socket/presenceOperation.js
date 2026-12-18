import {
    AdminPresence
} from '../models/index.js';

import {
    SOFTWARE_ID
} from './presenceConfig.js';

import {
    runPresenceTransaction
} from './presenceTransaction.js';


// Execute a presence event with database-level
// duplicate operation protection

export async function executePresenceOperation(

    operation,

    {
        adminId,
        operationId
    }

) {

    if (
        !adminId ||
        typeof operationId !== 'string' ||
        !operationId.trim() ||
        typeof operation !== 'function'
    ) {

        throw new TypeError(
            'Invalid presence operation'
        );

    }


    return runPresenceTransaction(

        async dbSession => {

            const filter = {

                admin: adminId,

                softwareId: SOFTWARE_ID

            };


            // Check the last successfully committed operation
            const existing =
                await AdminPresence.findOne(
                    filter
                ).session(dbSession);


            if (
                existing &&
                existing.lastAppliedOperationId === operationId
            ) {

                return {

                    status: 'already-applied',

                    adminId: String(adminId),

                    operationId

                };

            }


            // Execute the original presence event
            const result = await operation(
                dbSession
            );


            // Store the operation ID in the same transaction
            const updated =
                await AdminPresence.updateOne(

                    {

                        ...filter,

                        presenceVersion: 2

                    },

                    {

                        $set: {

                            lastAppliedOperationId:
                                operationId

                        }

                    },

                    {

                        session: dbSession,

                        runValidators: true

                    }

                );


            if (updated.matchedCount !== 1) {

                throw new Error(
                    'Presence operation marker could not be saved'
                );

            }


            return {

                status: 'applied',

                adminId: String(adminId),

                operationId,

                result

            };

        }

    );

}