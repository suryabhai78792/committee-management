// Disconnect a socket after session revocation
export function disconnectRevokedSocket(
    socket,
    reason = 'session_revoked'
) {

    if (!socket?.connected) {

        return false;

    }

    // Server-controlled presence close reason
    socket.data.presenceCloseReason =
        'session_revoked';

    socket.emit('session:revoked', {

        reason

    });

    socket.disconnect(true);

    return true;

}


// Disconnect every socket of a revoked session
export async function disconnectRevokedSession(
    io,
    sessionId,
    reason = 'session_revoked'
) {

    if (!io || !sessionId) {

        return 0;

    }

    const room = `session:${sessionId}`;

    const sockets = await io

        .in(room)

        .fetchSockets();


    let disconnected = 0;


    for (const socket of sockets) {

        if (
            disconnectRevokedSocket(
                socket,
                reason
            )
        ) {

            disconnected += 1;

        }

    }


    return disconnected;

}