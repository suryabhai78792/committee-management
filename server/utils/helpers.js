
import { ActivityLog, Committee } from '../models/index.js';

export function authorized(user) {
  if (user.role === 'Admin') return {admin:user._id};
  return {_id:user.role === 'Member' ? user.committee || null : null};
}

export async function selectCommittee(user, id) {
  if (id !== undefined && (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id))) return {status:400};
  if (user.role === 'Member') {
    if (!user.committee || (id && id !== String(user.committee))) return {status:403};
    const committee = await Committee.findById(user.committee);
    return committee ? {committee} : {status:403};
  }
  if (user.role !== 'Admin') return {status:403};
  if (id) {
    const committee = await Committee.findOne({_id:id,admin:user._id});
    return committee ? {committee} : {status:403};
  }
  const rows = await Committee.find(authorized(user)).limit(2);
  if (rows.length !== 1) return {status:rows.length ? 409 : 404};
  return {committee:rows[0]};
}

export async function getCommittee(user) {
  return user.selectedCommittee || (await selectCommittee(user)).committee;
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
