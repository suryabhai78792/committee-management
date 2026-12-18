
import mongoose from 'mongoose';


// Execute an atomic MongoDB transaction
export async function runPresenceTransaction(operation) {

    if (typeof operation !== 'function') {

        throw new TypeError(
            'Transaction operation must be a function'
        );

    }


    const dbSession = await mongoose.startSession();


    try {

        return await dbSession.withTransaction(

            async () => {

                return await operation(dbSession);

            },

            {

                readPreference: 'primary',

                readConcern: {

                    level: 'snapshot'

                },

                writeConcern: {

                    w: 'majority'

                }

            }

        );

    } finally {

        await dbSession.endSession();

    }

}
