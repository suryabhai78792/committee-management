import { selectCommittee } from '../utils/helpers.js';
import {
  verifySessionToken
} from '../middleware/auth.js';

import {
  Committee
} from '../models/index.js';

import {
  registerAdminConnection
} from './presenceEngine.js';

import {
  disconnectRevokedSocket
} from './sessionDisconnect.js';


export function setupSocket(io) {


  // Secure Socket Authentication
  io.use(async (socket, next) => {

    try {

      const token =
        socket.handshake.auth?.token;

      const { user, session, payload } =
        await verifySessionToken(token);


      if (
        !['Admin', 'Member'].includes(user.role)
      ) {

        return next(
          new Error('Invalid socket role')
        );

      }


      const {committee,member} = await selectCommittee(user, socket.handshake.auth?.committeeId);


      if (!committee) {

        return next(
          new Error('Committee not found')
        );

      }


      socket.data.userId =
        String(member?._id??user._id);

      socket.data.role =
        user.role;

      socket.data.committeeId =
        String(committee._id);

      socket.data.sessionId =
        session.sessionId;

      socket.data.expiresAt = Math.min(

        session.expiresAt.getTime(),

        payload.exp * 1000

      );

      socket.data.presenceCloseReason =
        null;

      socket.data.ready =
        false;


      next();

    } catch (error) {

      next(
        new Error('Unauthorized socket connection')
      );

    }

  });



  // Authenticated Socket Connection
  io.on('connection', async socket => {

    const {

      userId,

      role,

      committeeId,

      sessionId,

      expiresAt

    } = socket.data;


    let expiryTimer;


    socket.once('disconnect', () => {

      clearTimeout(expiryTimer);

      socket.data.ready = false;

    });



    // Validate incoming socket events
    socket.use(async (_packet, next) => {

      if (!socket.data.ready) {

        return next(
          new Error('Socket initialization pending')
        );

      }

      try {

        const current=await verifySessionToken(

          socket.handshake.auth?.token,committeeId

        );
        if(String(current.user._id)!==userId || current.session.sessionId!==sessionId ||
          (role==='Member' && String(current.user.committee)!==committeeId))throw Error('Membership changed');

        next();

      } catch (error) {

        next(
          new Error('Session unavailable')
        );

        // A verification failure may also
        // be caused by a database outage
        socket.disconnect(true);

      }

    });



    // Disconnect expired sessions
    function checkExpiry() {

      const remaining =
        expiresAt - Date.now();

      if (remaining <= 0) {

        disconnectRevokedSocket(

          socket,

          'expired'

        );

        return;

      }


      expiryTimer = setTimeout(

        checkExpiry,

        Math.min(remaining, 2147483647)

      );

    }



    try {

      checkExpiry();

      if (!socket.connected) return;


      // Join session room before revalidation
      await socket.join(
        `session:${sessionId}`
      );


      // Revalidate after joining session room
      const verified =
        await verifySessionToken(

          socket.handshake.auth?.token,committeeId

        );


      if (!socket.connected) return;


      if (
        String(verified.user._id) !== userId ||
        verified.user.role !== role ||
        verified.session.sessionId !== sessionId ||
        (role === 'Member' && String(verified.user.committee) !== committeeId) ||
        (role === 'Admin' && !await Committee.exists({
          _id: committeeId,
          admin: verified.user._id
        }))
      ) {

        disconnectRevokedSocket(

          socket,

          'session_changed'

        );

        return;

      }


      // Register Admin presence independently
      // Presence monitoring must not control socket authorization

      if (role === 'Admin') {

        try {

          const presenceRegistration =
            await registerAdminConnection(socket);

          socket.data.presenceRegistrationStatus =
            presenceRegistration?.status === 'queued'
              ? 'queued'
              : 'not_registered';

        } catch (presenceError) {

          socket.data.presenceRegistrationStatus =
            'failed';

          console.error(
            '[Presence] Registration failed:',
            userId,
            presenceError.message
          );

        }

      } else {

        socket.data.presenceRegistrationStatus =
          'not_applicable';

      }


      if (!socket.connected) return;


      // Join authorized application rooms
      await socket.join([

        `user:${userId}`,
        `committee:${committeeId}:user:${userId}`,

        `committee:${committeeId}`

      ]);


      if (role === 'Admin') {

        await socket.join(

          `committee:${committeeId}:admins`

        );

      }


      if (!socket.connected) return;


      // Confirm socket initialization
      socket.data.ready = true;


      socket.emit('socket:ready', {

        userId,

        role,

        committeeId

      });


    } catch (error) {

      console.error(

        'Socket initialization failed:',

        error.message

      );

      socket.disconnect(true);

    }

  });

}
