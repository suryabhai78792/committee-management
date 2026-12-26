
import { ActivityLog, Committee, User } from '../models/index.js';

export async function memberships(account){
  const rows=account.sharedLogin?await User.find({accountRef:account._id,role:'Member',active:true}).select('_id committee'): [];
  if(account.active && account.committee)rows.push(account);
  return rows;
}

export function authorized(user) {
  if (user.role === 'Admin') return {admin:user._id};
  return {_id:user.role === 'Member' ? user.committee || null : null};
}

export async function selectCommittee(user, id) {
  if (id !== undefined && (typeof id !== 'string' || !/^[a-f0-9]{24}$/i.test(id))) return {status:400};
  if (user.role === 'Member') {
    if(user.sharedLogin){
      const rows=await memberships(user);
      if(!id && rows.length!==1)return {status:rows.length?409:403};
      const row=rows.find(m=>!id||String(m.committee)===id);
      if(!row)return {status:403};
      if(String(row._id)!==String(user._id)){
        const member=await User.findOne({_id:row._id,committee:row.committee,role:'Member',active:true,accountRef:user._id});
        const committee=member && await Committee.findById(row.committee);
        return committee?{committee,member}:{status:403};
      }
    }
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
