
import { ActivityLog, Committee } from '../models/index.js';

export async function getCommittee(user) {
  if (!user) {
    return null;
  }

  let committee = null;

  // Admin: Find committee using admin ID
  if (user.role === 'Admin') {
    committee = await Committee.findOne({
      admin: user._id
    });

    // Create committee if it does not exist
    if (!committee) {
      committee = await Committee.create({
        name: process.env.COMMITTEE_NAME || 'My Committee',
        admin: user._id
      });
    }
  }

  // Member: Find committee using committee ID
  else if (user.role === 'Member' && user.committee) {
    committee = await Committee.findById(user.committee);
  }

  return committee;
}

export async function logActivity(
  committee,
  actor,
  action,
  details = {}
) {
  await ActivityLog.create({
    committee: committee?._id,
    actor: actor?._id,
    action,
    details
  });
}

export const num = value => {
  const n = Number(value ?? 0);

  if (!Number.isFinite(n) || n < 0) {
    throw new Error(
      'Amounts must be valid non-negative numbers'
    );
  }

  return Math.round(n * 100) / 100;
};
