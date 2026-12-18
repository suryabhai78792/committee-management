
import { randomUUID } from 'node:crypto';

import {
  AdminPresence,
  AdminPresenceHistory
} from '../models/index.js';

import {
  SOFTWARE_ID,
  RECONNECT_WINDOW_MS,
  getDateKeys,
  getDurationMs,
  canResumePresence
} from './presenceConfig.js';


// Start a new detailed history record
export async function createPresenceHistory(
  adminId,
  now,
  dbSession,
  visitCount = 1
) {
  const { dayKey, monthKey } = getDateKeys(now);

  const [history] = await AdminPresenceHistory.create(
    [{
      admin: adminId,
      softwareId: SOFTWARE_ID,
      presenceId: randomUUID(),
      dayKey,
      monthKey,
      onlineAt: now,
      offlineAt: null,
      lastConnectedAt: now,
      lastConfirmedAt: now,
      totalOnlineMs: 0,
      durationSeconds: null,
      reconnectCount: 0,
      reconnectUntil: null,
      visitCount,
      closeReason: null,
      estimatedOfflineTime: false
    }],
    { session: dbSession }
  );

  return history;
}


// Start or resume an existing history
export async function startOrResumePresence(
  adminId,
  now,
  activeConnections,
  dbSession
) {
  const presence = await AdminPresence.findOne({
    admin: adminId,
    softwareId: SOFTWARE_ID
  }).session(dbSession);

  let history = null;

  if (presence?.currentPresenceId) {
    history = await AdminPresenceHistory.findOne({
      admin: adminId,
      softwareId: SOFTWARE_ID,
      presenceId: presence.currentPresenceId
    }).session(dbSession);
  }

  const { dayKey } = getDateKeys(now);

  const resume = Boolean(
    history &&
    history.offlineAt &&
    history.reconnectUntil &&
    canResumePresence(history.offlineAt, now)
  );

  if (resume && history.dayKey === dayKey) {

    // Resume the same history record
    history.offlineAt = null;
    history.lastConnectedAt = now;
    history.lastConfirmedAt = now;
    history.reconnectUntil = null;
    history.durationSeconds = null;
    history.closeReason = null;
    history.reconnectCount += 1;

    await history.save({
      session: dbSession
    });

  } else {

    // Finalize previous reconnect window
    if (history?.offlineAt) {
      history.reconnectUntil = null;

      await history.save({
        session: dbSession
      });
    }

    if (history && !history.offlineAt) {
      throw new Error(
        'Previous online history must be closed first'
      );
    }

    // A resumed visit crossing midnight is not
    // counted as a completely new visit.
    history = await createPresenceHistory(
      adminId,
      now,
      dbSession,
      resume ? 0 : 1
    );
  }

  await AdminPresence.updateOne(
    {
      admin: adminId,
      softwareId: SOFTWARE_ID
    },
    {
      $set: {
        status: 'online',
        activeConnections,
        lastOnlineAt: now,
        lastSeenAt: now,
        currentPresenceId: history.presenceId,
        reconnectUntil: null
      }
    },
    {
      upsert: true,
      session: dbSession
    }
  );

  return history;
}


// Pause history when the final socket disconnects
export async function pausePresence(
  adminId,
  now,
  dbSession,
  reason = 'disconnected',
  estimated = false
) {
  const presence = await AdminPresence.findOne({
    admin: adminId,
    softwareId: SOFTWARE_ID
  }).session(dbSession);

  if (!presence) return null;

  const history = await AdminPresenceHistory.findOne({
    admin: adminId,
    softwareId: SOFTWARE_ID,
    presenceId: presence.currentPresenceId,
    offlineAt: null
  }).session(dbSession);

  if (!history) return null;

  const onlineMs = getDurationMs(
    history.lastConnectedAt,
    now
  );

  history.totalOnlineMs += onlineMs;

  history.offlineAt = now;

  history.durationSeconds = Math.floor(
    history.totalOnlineMs / 1000
  );

  history.lastConfirmedAt = now;
  history.lastConnectedAt = null;
  history.closeReason = reason;

  history.estimatedOfflineTime =
    history.estimatedOfflineTime || estimated;

  history.reconnectUntil = new Date(
    now.getTime() + RECONNECT_WINDOW_MS
  );

  await history.save({
    session: dbSession
  });

  await AdminPresence.updateOne(
    {
      admin: adminId,
      softwareId: SOFTWARE_ID
    },
    {
      $set: {
        status: 'offline',
        activeConnections: 0,
        lastOfflineAt: now,
        lastSeenAt: now,
        reconnectUntil: history.reconnectUntil
      }
    },
    {
      session: dbSession
    }
  );

  return history;
}


// Update active connection count
export async function updateConnectionCount(
  adminId,
  activeConnections,
  now,
  dbSession
) {
  await AdminPresence.updateOne(
    {
      admin: adminId,
      softwareId: SOFTWARE_ID
    },
    {
      $set: {
        activeConnections,
        lastSeenAt: now
      }
    },
    {
      session: dbSession
    }
  );
}


// Calculate duration without writing every second
export function calculateLiveDuration(
  history,
  now = new Date()
) {
  if (!history) return 0;

  const savedDuration =
    history.totalOnlineMs || 0;

  if (
    history.offlineAt ||
    !history.lastConnectedAt
  ) {
    return savedDuration;
  }

  return savedDuration + getDurationMs(
    history.lastConnectedAt,
    now
  );
}
