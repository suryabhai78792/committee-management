import {randomUUID} from 'node:crypto';
import {memberCapacity} from './memberCapacity.js';
import {register} from './finance.js';
import {period as accountingPeriod} from './accounting.js';
import {cents,decimal} from './money.js';
import {projectDeposits} from './correctionLedger.js';
import {refreshElectorate} from './corrections.js';
import { createMessageSync } from './messageSync.js';
import { actionHandler, digest, messageId, withQuotes } from './messageActions.js';
import { createReceiptHandlers } from './messageReceipts.js';
import { verifySessionToken } from '../middleware/auth.js';
import mongoose from 'mongoose';
import {
    User,
    Committee,
    Deposit,
    Loan,
    Interest,
    Transaction,
    Message,
    MessageReceipt,
    Notification,
    ActivityLog
} from '../models/index.js';
import { selectCommittee, getCommittee } from '../utils/helpers.js';

const safeUser = u => ({ id: u._id, name: u.name, username: u.username, email: u.email, mobile: u.mobile, role: u.role, active: u.active, monthlyInstallment: u.monthlyInstallment });
const period = req => ({ year: Number(req.query.year || new Date().getFullYear()), month: Number(req.query.month || new Date().getMonth() + 1) });

export async function committeeInfo(req, res) {
  const c = await getCommittee(req.user);
  if (!c) return res.status(404).json({ message: 'Committee not configured' });
  res.json({ committee: c });
}
export async function updateCommittee(req,res){
  const {rate,daily}=req.body;
  if(Object.hasOwn(req.body,'name'))return res.status(403).json({message:'Member approval required'});
  if(rate==null || daily==null || Object.keys(req.body).some(k=>!['rate','daily'].includes(k)))
      return res.status(400).json({message:'Invalid settings'});
  const update={$inc:{financeRevision:1}};
  if(rate!=null || daily!=null){
      if(!req.user.selectedCommittee.duration)return res.status(409).json({message:'Legacy policy needs review'});
      try{cents(rate);cents(daily)}catch{return res.status(400).json({message:'Invalid rate or fine'})}
      update.$push={policies:{from:Math.max(accountingPeriod(req.user.selectedCommittee.startedAt),accountingPeriod(new Date())+1),rate:Number(rate),daily:Number(daily)}};
  }
  const committee=await Committee.findOneAndUpdate({_id:req.user.selectedCommittee._id,admin:req.user._id},update,{new:true,runValidators:true});
  res.json({committee});
}
async function lockMembers(c,session,membership=true){
    await Committee.updateOne({_id:c._id},{$inc:{financeRevision:1,...(membership?{electorateVersion:1}:{})}},{session});
}
export async function listMembers(req, res) {
  const c = await getCommittee(req.user);
  const members = await User.find({ role: 'Member', committee: c?._id }).select('+accountRef +sharedLogin').sort({ name: 1 });
  res.json({members:members.map(m=>({...safeUser(m),canReset:false,
    ...(m.accountRef?{username:undefined}: {})})),capacity:await memberCapacity(c,req.app.locals.committeeLimitProvider)});
}
export async function updateMember(req,res){
  const c=await getCommittee(req.user),b=req.body||{};
  if(req.user.role!=='Admin'||!Object.keys(b).length||
      Object.keys(b).some(k=>!['active','monthlyInstallment'].includes(k)))return res.sendStatus(403);
  if(!mongoose.isObjectIdOrHexString(req.params.id))return res.sendStatus(404);
  const changes={};
  if('active' in b){
    if(typeof b.active!=='boolean')return res.sendStatus(400);
    changes.active=b.active;
  }
  if('monthlyInstallment' in b){
    try{cents(b.monthlyInstallment)}catch{return res.sendStatus(400)}
    changes.monthlyInstallment=Number(b.monthlyInstallment);
  }
  const member=await mongoose.connection.transaction(async session=>{
    const filter={_id:req.params.id,role:'Member',committee:c._id};
    const current=await User.findOne(filter).session(session);
    if(!current)return null;
    const changed='active' in changes && current.active!==changes.active;
    await lockMembers(c,session,changed);
    const updated=await User.findOneAndUpdate(filter,{$set:changes},{session,new:true,runValidators:true});
    if(changed){
      await ActivityLog.create([{committee:c._id,actor:req.user._id,
        action:updated.active?'membership.restored':'membership.revoked',details:{member:updated._id}}],{session});
      await Committee.updateOne({_id:c._id},{$set:{projectedProfits:true}},{session});
      await refreshElectorate(c._id,req.user._id,session);
    }
    return updated;
  });
  if(member && !member.active)req.app.get('io')?.in('committee:'+c._id+':user:'+member._id).disconnectSockets(true);
  return member?res.json({member:safeUser(member)}):res.sendStatus(404);
}
export async function deleteMember(req, res) {
  const c = await getCommittee(req.user);
  const member = await User.findOne({ _id: req.params.id, role: 'Member', committee: c?._id });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  res.status(409).json({ message: 'Preserve financial history. Use inactive status instead.' });
}
export async function memberDetails(req, res) {
  const c = await getCommittee(req.user);
  const id = req.user.role === 'Member' ? req.user._id : req.params.id;
  const member = await User.findOne({ _id: id, role: 'Member', committee: c?._id });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  const [deposits, loans, interests] = await Promise.all([
    Deposit.find({ member: id, committee: c?._id }).sort({ year: -1, month: -1 }).limit(24).lean(),
    Loan.find({ member: id, committee: c?._id }),
    Interest.find({ member: id, committee: c?._id })
  ]);
  await projectDeposits(deposits);
  res.json({ member: safeUser(member), deposits, loans, interests });
}
export async function getDeposits(req, res) {
  const c = await getCommittee(req.user); const p = period(req);
  const filter = { committee: c?._id, year: p.year, month: p.month };
  if (req.user.role === 'Member') filter.member = req.user._id;
  const deposits = await Deposit.find(filter).populate({path:'member',select:'name',match:{committee:c._id}}).lean();
  await projectDeposits(deposits);
  res.json({ deposits, register:register(deposits) });
}
export async function removeDeposit(req, res) {
  const c = await getCommittee(req.user);
  const result = await Deposit.exists({ _id: req.params.id, committee: c?._id });
  if (!result) return res.status(404).json({ message: 'Deposit not found' });
  res.status(409).json({ message: 'Financial corrections require an approved reversal policy' });
}


export async function listLoans(req, res) {
  const c = await getCommittee(req.user); const filter = { committee: c?._id };
  if (req.user.role === 'Member') filter.member = req.user._id;
  res.json({ loans: await Loan.find(filter).populate({path:'member',select:'name',match:{committee:c._id}}) });
}
// Resolve authorized committee without creating one
async function getMessagingCommittee(user, id) {
    if (typeof id === 'string') return (await selectCommittee(user, id)).committee;
    if (id) {
        const scope = await getCommittee(user);
        if (!scope) return null;
        const filter = user.role === 'Admin' ? {_id:scope._id,admin:user._id} : {_id:user.committee};
        return Committee.findOne(filter).session(id);
    }
    return getCommittee(user);
}

export const { receipts, info: messageInfo } = createReceiptHandlers({
    Message, MessageReceipt, User, getMessagingCommittee, verifySessionToken
});

const { baseline, sync } = createMessageSync({ Message, MessageReceipt, getMessagingCommittee });
export const syncMessages = sync;

// Send committee group message
export async function sendMessage(req, res) {

    const body =
        typeof req.body.body === 'string'
            ? req.body.body.trim()
            : '';

    if (!body || body.length > 2000) {

        return res.status(400).json({
            message: 'Message must contain 1 to 2000 characters'
        });

    }

    // Reject old private messaging requests
    if (req.body.recipient) {

        return res.status(400).json({
            message: 'Only committee group messaging is supported'
        });

    }

    const clientMessageId = req.body.clientMessageId;

    if (
        clientMessageId !== undefined &&
        (
            typeof clientMessageId !== 'string' ||
            !clientMessageId.trim() ||
            clientMessageId.length > 128
        )
    ) {

        return res.status(400).json({
            message: 'Invalid client message ID'
        });

    }

    const committee = await getMessagingCommittee(req.user);

    if (!committee) {

        return res.status(403).json({
            message: 'Committee access unavailable'
        });

    }

    // A queued message belongs to the original verified committee, even after reassignment.
    if (req.body.committeeId !== undefined && req.body.committeeId !== String(committee._id)) {
        return res.status(403).json({ message: 'Committee access unavailable' });
    }

    const messageData = {
        committee: committee._id,
        sender: req.user._id,
        type: 'group',
        body
    };

    if (req.body.replyTo !== undefined) {
        if (!messageId(req.body.replyTo)) return res.status(400).json({ message: 'Invalid reply' });
        messageData.replyTo = req.body.replyTo;
    }
    let duplicateFilter = null;

    if (clientMessageId !== undefined) {

        messageData.clientMessageId =
            clientMessageId.trim();

        duplicateFilter = {
            committee: committee._id,
            sender: req.user._id,
            type: 'group',
            clientMessageId: messageData.clientMessageId
        };

    }

    const session = await mongoose.startSession();

    let savedMessage;
    let created = false;

    try {

        await session.withTransaction(async () => {

            created = false;

            if (duplicateFilter) {

                const existing = await Message
                    .findOne(duplicateFilter)
                    .session(session);

                if (existing) {

                    savedMessage = existing;
                    return;

                }

            }

            if (messageData.replyTo && !await Message.exists({
                _id: messageData.replyTo, committee: committee._id, type: 'group', deletedAt: null
            }).session(session)) return;

            const recipients = await User.find({

                active: true,

                _id: {
                    $ne: req.user._id
                },

                $or: [

                    {
                        _id: committee.admin,
                        role: 'Admin'
                    },

                    {
                        committee: committee._id,
                        role: 'Member'
                    }

                ]

            }).select('_id').session(session);

            const [message] = await Message.create(
                [messageData],
                { session }
            );

            if (recipients.length > 0) {

                await MessageReceipt.insertMany(

                    recipients.map(user => ({
                        committee: committee._id,
                        message: message._id,
                        user: user._id,
                        deliveredAt: null,
                        readAt: null
                    })),

                    { session }

                );

            }

            savedMessage = message;
            created = true;

        });

    } catch (error) {

        if (error.code === 11000 && duplicateFilter) {

            savedMessage = await Message.findOne(
                duplicateFilter
            );

            if (!savedMessage) {
                throw error;
            }

            created = false;

        } else {

            throw error;

        }

    } finally {

        await session.endSession();

    }

    if (!savedMessage) {
        if (messageData.replyTo) return res.status(404).json({ message: 'Reply target unavailable' });
        throw new Error('Message transaction returned no result');
    }

    const replay = !created && !!savedMessage.revision;
    const sameBody = replay ? await Message.exists({ _id: savedMessage._id, submissionDigest: digest(body) })
        : savedMessage.body === body;
    if (!sameBody || String(savedMessage.replyTo || '') !== (messageData.replyTo || '')) {

        return res.status(409).json({
            message: 'Client message ID already used'
        });

    }

    const populated = await savedMessage.populate(
        'sender',
        'name role'
    );

    const [message] = await withQuotes([populated], committee._id);
    if (created) await broadcast(req.app.get('io'), committee, 'message:new', message);
    return res.status(created ? 201 : 200).json({ message, ...(replay && { replay: true }) });
}

export const changeMessages = actionHandler(getMessagingCommittee, broadcast);

// Only successful domain responses schedule an invalidation. No balances in the event.
export function changes(req,res,committee) {
    if(req.path==='/corrections/preview')return;
    const resource = req.path.split('/')[1];
    if (req.method==='GET' || !['members','deposits','loans','interest','committee','bulletins','corrections','notifications'].includes(resource)) return;
    const eventId=randomUUID();
    res.setHeader('X-Change-Id',eventId);
    // A committed transaction may lose its HTTP response before 'finish'.
    let sent=false;
    res.locals.notifyCommitted=()=>{
        if(sent)return;
        sent=true;
        const payload=res.locals?.correctionHint||{eventId,committeeId:String(committee._id),resource};
        if (resource==='deposits' && Number.isInteger(req.body.period))
            payload.period={year:Math.floor(req.body.period/12),month:req.body.period%12+1};
        void broadcast(req.app.get('io'),committee,'data:changed',payload).catch(()=>{});
    };
    res.once('finish',()=>{
        if (res.statusCode>=200 && res.statusCode<300)res.locals.notifyCommitted();
    });
}

// Only after commit. Recheck every connected recipient for new and changed records.
export async function broadcast(io, committee, event, payload) {
        if (io) {
            const room = 'committee:' + committee._id;
            const namespace = io.of('/');
            const recipients = [...(namespace.adapter.rooms.get(room) || [])];
            // Membership can change after socket:ready. Fail closed for each stale session.
            await Promise.all(recipients.map(async key => {
                const socket = namespace.sockets.get(key);
                if (!socket?.data.ready) return;
                try {
                    const { user, session } = await verifySessionToken(socket.handshake.auth?.token,String(committee._id));
                    const current = (await selectCommittee(user, String(committee._id))).committee;
                    if (String(current?._id) !== String(committee._id) ||
                        String(user._id) !== socket.data.userId || user.role !== socket.data.role ||
                        session.sessionId !== socket.data.sessionId) {
                        socket.disconnect(true);
                        return;
                    }
                    if (socket.connected && socket.data.ready && socket.data.committeeId===String(committee._id)) {
                        if (event==='data:changed' && user.role!=='Admin') {
                            socket.emit(event,{eventId:payload.eventId,committeeId:payload.committeeId,resource:payload.resource});
                        } else socket.emit(event, payload);
                    }
                } catch {
                    // Force reauthorization and gap recovery after temporary validation failure.
                    socket.disconnect(true);
                }
            }));
        }

}


// Get latest committee group messages
export async function getMessages(req, res) {

    const committee = await getMessagingCommittee(req.user);

    if (!committee) {

        return res.status(403).json({
            message: 'Committee access unavailable'
        });

    }

    const cursor = await baseline(req, committee._id);
    const messages = await Message.find({

        committee: committee._id,
        type: 'group'

    })
        .populate('sender', 'name role')
        .sort({ createdAt: -1, _id: -1 })
        .limit(500)
        .lean();

    return res.json({
        messages: await withQuotes(messages.reverse(), committee._id), cursor,
        committeeId: String(committee._id), userId: String(req.user._id)
    });

}


// Get non-message notifications and unread message count
export async function getNotifications(req, res) {

    const committee = await getMessagingCommittee(req.user);

    if (!committee) {

        return res.status(403).json({
            message: 'Committee access unavailable'
        });

    }

    const [notifications, unreadMessages] =
        await Promise.all([

            Notification.find({

                user: req.user._id,

                $or: [

                    {
                        committee: committee._id,
                        type: {
                            $in: ['payment', 'loan', 'system']
                        }
                    },

                    {
                        committee: null,
                        type: 'system'
                    }

                ]

            })
                .sort({ createdAt: -1 })
                .limit(100),

            MessageReceipt.countDocuments({

                committee: committee._id,
                user: req.user._id,
                readAt: null

            })

        ]);

    return res.json({
        notifications,
        unreadMessages
    });

}


// Mark an authorized notification as read
export async function readNotification(req, res) {

    if (!mongoose.isValidObjectId(req.params.id)) {

        return res.status(400).json({
            message: 'Invalid notification ID'
        });

    }

    const committee = await getMessagingCommittee(req.user);

    if (!committee) {

        return res.status(403).json({
            message: 'Committee access unavailable'
        });

    }

    const filter = {

        _id: req.params.id,
        user: req.user._id,

        $or: [

            {
                committee: committee._id,
                type: {
                    $in: ['payment', 'loan', 'system']
                }
            },

            {
                committee: null,
                type: 'system'
            }

        ]

    };

    let notification = await Notification.findOneAndUpdate(

        {
            ...filter,
            readAt: null
        },

        {
            $set: {
                readAt: new Date()
            }
        },

        {
            new: true
        }

    );

    if (!notification) {

        notification = await Notification.findOne(filter);

    }

    if (!notification) {

        return res.status(404).json({
            message: 'Notification not found'
        });

    }

    return res.json({
        notification
    });

}
export async function history(req, res) {
  const c = await getCommittee(req.user);
  const filter = { committee: c?._id };
  if (req.user.role === 'Member') filter.member = req.user._id;
  res.json({ transactions: await Transaction.find(filter).populate({path:'member',select:'name',match:{committee:c._id}}).sort({ effectiveAt: -1 }).limit(500), activity: req.user.role === 'Admin' ? await ActivityLog.find({ committee: c?._id }).sort({ createdAt: -1 }).limit(100) : [] });
}
export async function downloadRecords(req, res) {
  const c = await getCommittee(req.user); const filter = { committee: c?._id };
  if (req.user.role === 'Member') filter.member = req.user._id;
  const rows = await Deposit.find(filter).populate({path:'member',select:'name',match:{committee:c._id}}).sort({ year: 1, month: 1 }).lean();
  await projectDeposits(rows);
  const csv = ['Month,Year,Name,Monthly,Loan,Interest,Received,Total,Fine,Repayment,Corrections', ...rows.map(r => {
    const effective=r.adjustedReceipt||r.receipt;
    const total=effective?.total??decimal(cents(r.monthly)+cents(r.loan)+cents(r.interest)+cents(r.fine??0));
    return [r.month,r.year,`"${(r.member?.name||'').replaceAll('"','""')}"`,r.monthly,r.loan,r.interest,r.received,
      total,r.fine,effective?.repayment,r.appliedCorrections?.map(a=>a.id).join(' ')].join(',');
  })].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', 'attachment; filename="committee-records.csv"'); res.send(csv);
}
