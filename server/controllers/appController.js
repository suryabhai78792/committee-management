import {randomUUID} from 'node:crypto';
import {register} from './finance.js';
import {period as accountingPeriod} from './accounting.js';
import {cents,decimal} from './money.js';
import {projectDeposits} from './correctionLedger.js';
import {refreshElectorate} from './corrections.js';
import { createMessageSync } from './messageSync.js';
import { actionHandler, digest, messageId, withQuotes } from './messageActions.js';
import { createReceiptHandlers } from './messageReceipts.js';
import { verifySessionToken } from '../middleware/auth.js';
import { disconnectRevokedSession } from '../socket/sessionDisconnect.js';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import {
    User,
    Session,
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
import { selectCommittee, getCommittee, logActivity, num } from '../utils/helpers.js';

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
      update.$push={policies:{from:accountingPeriod(new Date())+1,rate:Number(rate),daily:Number(daily)}};
  }
  const committee=await Committee.findOneAndUpdate({_id:req.user.selectedCommittee._id,admin:req.user._id},update,{new:true,runValidators:true});
  res.json({committee});
}
async function lockMembers(c,session,membership=true){
    await Committee.updateOne({_id:c._id},{$inc:{financeRevision:1,...(membership?{electorateVersion:1}:{})}},{session});
}
export async function listMembers(req, res) {
  const c = await getCommittee(req.user);
  const members = await User.find({ role: 'Member', committee: c?._id }).sort({ name: 1 });
  res.json({ members: members.map(safeUser) });
}
export async function addMember(req, res) {
  const c = await getCommittee(req.user);
  const { name, mobile, email, username, password, monthlyInstallment = 0 } = req.body;
  if (!name || !username || !password || String(password).length < 8) return res.status(400).json({ message: 'Name, username and a password of at least 8 characters are required' });
  const exists = await User.findOne({ $or: [{ username: String(username).toLowerCase() }, ...(email ? [{ email: String(email).toLowerCase() }] : [])] });
  if (exists) return res.status(409).json({ message: 'Username or email already exists' });
  const hash=await bcrypt.hash(password,12);
  const user=await mongoose.connection.transaction(async session=>{
    await lockMembers(c,session);
    const [created]=await User.create([{name,mobile,email,username,password:hash,role:'Member',monthlyInstallment:num(monthlyInstallment),committee:c._id}],{session});
    await refreshElectorate(c._id,req.user._id,session);
    return created;
  });
  await logActivity(c, req.user, 'member.created', { member: user._id });
  res.status(201).json({ member: safeUser(user) });
}
export async function updateMember(req, res) {
  if (req.user.role !== 'Admin') return res.status(403).json({ message: 'Access denied' });
  const notFound = () => res.status(404).json({ message: 'Member not found' });
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return notFound();
  const committee = await getCommittee(req.user);
  if (!committee) return notFound();
  const filter = { _id: req.params.id, role: 'Member', committee: committee._id };
  const body = req.body || {};
  const changing = Object.hasOwn(body, 'password') || Object.hasOwn(body, 'confirmPassword');
  const changes = {};
  for (const key of ['name', 'mobile', 'email', 'username', 'active']) {
    if (body[key] !== undefined) changes[key] = body[key];
  }
  if (body.monthlyInstallment !== undefined) changes.monthlyInstallment = num(body.monthlyInstallment);
  const update = async session => {
    const current=await User.findOne(filter).session(session);
    if(!current)return null;
    await lockMembers(committee,session,changes.active!==undefined && current.active!==changes.active);
    const updated=await User.findOneAndUpdate(filter,{$set:changes},{session,new:true,runValidators:true});
    if(updated && current.active!==updated.active){
      await Committee.updateOne({_id:committee._id},{$set:{projectedProfits:true}},{session});
      await refreshElectorate(committee._id,req.user._id,session);
    }
    return updated;
  };
  if (!changing) {
    const member = await mongoose.connection.transaction(update);
    return member ? res.json({ member: safeUser(member) }) : notFound();
  }

  const { password, confirmPassword } = body;
  if (typeof password !== 'string' || password.length < 8 || !password.trim() ||
      Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ message: 'Use at least 8 characters and at most 72 UTF-8 bytes.' });
  }
  if (password !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match.' });
  }
  if (!await User.exists(filter)) return notFound();
  changes.password = await bcrypt.hash(password, 12);
  const result = await mongoose.connection.transaction(async session => {
    if (!await Committee.exists({ _id: committee._id, admin: req.user._id }).session(session)) return null;
    const member = await update(session);
    if (!member) return null;
    const active = { user: member._id, revokedAt: null };
    const sessions = await Session.find(active).select('sessionId').session(session).lean();
    await Session.updateMany(active, { $set: { revokedAt: new Date() } }, { session });
    return { member, sessions };
  });
  if (!result) return notFound();

  // Never disconnect before commit. Each room belongs to a revoked session only.
  const io = req.app.get('io');
  await Promise.all(result.sessions.map(({ sessionId }) =>
    disconnectRevokedSession(io, sessionId, 'password_reset')));
  return res.json({ member: safeUser(result.member) });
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
async function broadcast(io, committee, event, payload) {
        if (io) {
            const room = 'committee:' + committee._id;
            const namespace = io.of('/');
            const recipients = [...(namespace.adapter.rooms.get(room) || [])];
            // Membership can change after socket:ready. Fail closed for each stale session.
            await Promise.all(recipients.map(async key => {
                const socket = namespace.sockets.get(key);
                if (!socket?.data.ready) return;
                try {
                    const { user, session } = await verifySessionToken(socket.handshake.auth?.token);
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
