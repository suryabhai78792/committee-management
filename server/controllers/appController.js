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
import { getCommittee, logActivity, num } from '../utils/helpers.js';

const safeUser = u => ({ id: u._id, name: u.name, username: u.username, email: u.email, mobile: u.mobile, role: u.role, active: u.active, monthlyInstallment: u.monthlyInstallment });
const period = req => ({ year: Number(req.query.year || new Date().getFullYear()), month: Number(req.query.month || new Date().getMonth() + 1) });

export async function committeeInfo(req, res) {
  const c = await getCommittee(req.user);
  if (!c) return res.status(404).json({ message: 'Committee not configured' });
  res.json({ committee: c });
}
export async function updateCommittee(req, res) {
  const c = await getCommittee(req.user);

  if (!c) {
    return res.status(404).json({ message: 'Committee not found' });
  }

  // Committee का नाम अपडेट
  c.name = String(req.body.name || '').trim() || c.name;

  // पुराने Committee रिकॉर्ड के लिए शुरुआती दर
  if (c.monthlyInterestRate === undefined || c.monthlyInterestRate === null) {
    c.monthlyInterestRate = 2;
  }

  if (!Array.isArray(c.interestRateHistory)) {
    c.interestRateHistory = [];
  }

  if (c.interestRateHistory.length === 0) {
    c.interestRateHistory.push({
      rate: c.monthlyInterestRate,
      effectiveFrom: c.createdAt || new Date()
    });
  }

  // ब्याज दर तभी बदलें जब नया रेट भेजा गया हो
  if (req.body.monthlyInterestRate !== undefined) {
    const rate = Number(req.body.monthlyInterestRate);
    const effectiveFrom = new Date(req.body.interestRateEffectiveFrom);

    if (!Number.isFinite(rate) || rate < 0) {
      return res.status(400).json({
        message: 'Valid monthly interest rate is required'
      });
    }

    if (!req.body.interestRateEffectiveFrom || Number.isNaN(effectiveFrom.getTime())) {
      return res.status(400).json({
        message: 'Valid effective date is required'
      });
    }

    const latestEntry = [...c.interestRateHistory].sort(
      (a, b) => new Date(b.effectiveFrom) - new Date(a.effectiveFrom)
    )[0];

    if (latestEntry && effectiveFrom <= new Date(latestEntry.effectiveFrom)) {
      return res.status(400).json({
        message: 'New effective date must be later than the previous rate date'
      });
    }

    c.monthlyInterestRate = rate;

    c.interestRateHistory.push({
      rate,
      effectiveFrom,
      changedBy: req.user._id
    });
  }

  await c.save();

  res.json({ committee: c });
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
  const user = await User.create({ name, mobile, email, username, password: await bcrypt.hash(password, 12), role: 'Member', monthlyInstallment: num(monthlyInstallment), committee: c?._id });
  await logActivity(c, req.user, 'member.created', { member: user._id });
  res.status(201).json({ member: safeUser(user) });
}
export async function updateMember(req, res) {
  if (req.user.role !== 'Admin') return res.status(403).json({ message: 'Access denied' });
  const notFound = () => res.status(404).json({ message: 'Member not found' });
  if (!mongoose.isObjectIdOrHexString(req.params.id)) return notFound();
  const committee = await Committee.findOne({ admin: req.user._id }).select('_id');
  if (!committee) return notFound();
  const filter = { _id: req.params.id, role: 'Member', committee: committee._id };
  const body = req.body || {};
  const changing = Object.hasOwn(body, 'password') || Object.hasOwn(body, 'confirmPassword');
  const changes = {};
  for (const key of ['name', 'mobile', 'email', 'username', 'active']) {
    if (body[key] !== undefined) changes[key] = body[key];
  }
  if (body.monthlyInstallment !== undefined) changes.monthlyInstallment = num(body.monthlyInstallment);
  const update = session => User.findOneAndUpdate(filter, { $set: changes },
    { session, new: true, runValidators: true });
  if (!changing) {
    const member = await update(null);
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
  const member = await User.findOneAndDelete({ _id: req.params.id, role: 'Member', committee: c?._id });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  res.json({ message: 'Member deleted' });
}
export async function memberDetails(req, res) {
  const c = await getCommittee(req.user);
  const id = req.user.role === 'Member' ? req.user._id : req.params.id;
  const member = await User.findOne({ _id: id, role: 'Member', committee: c?._id });
  if (!member) return res.status(404).json({ message: 'Member not found' });
  const [deposits, loans, interests] = await Promise.all([
    Deposit.find({ member: id, committee: c?._id }).sort({ year: -1, month: -1 }).limit(24),
    Loan.find({ member: id, committee: c?._id }),
    Interest.find({ member: id, committee: c?._id })
  ]);
  res.json({ member: safeUser(member), deposits, loans, interests });
}
export async function getDeposits(req, res) {
  const c = await getCommittee(req.user); const p = period(req);
  const filter = { committee: c?._id, year: p.year, month: p.month };
  if (req.user.role === 'Member') filter.member = req.user._id;
  const deposits = await Deposit.find(filter).populate('member', 'name');
  res.json({ deposits });
}
export async function saveDeposit(req, res) {
  const c = await getCommittee(req.user);
  const { member, year, month, monthly = 0, loan = 0, interest = 0, received = 0, back = 0 } = req.body;
  if (!member || !Number.isInteger(Number(year)) || Number(month) < 1 || Number(month) > 12) return res.status(400).json({ message: 'Valid member and period are required' });
  const target = await User.findOne({ _id: member, role: 'Member', committee: c?._id });
  if (!target) return res.status(404).json({ message: 'Member not found' });
  const values = { committee: c._id, member, year: Number(year), month: Number(month), monthly: num(monthly), loan: num(loan), interest: num(interest), received: num(received), back: num(back) };
  try {
    const deposit = await Deposit.findOneAndUpdate({ committee: c._id, member, year: values.year, month: values.month }, { $set: values }, { upsert: true, new: true, runValidators: true });
    await Transaction.create({ committee: c._id, member, type: 'deposit', amount: values.monthly + values.loan + values.interest, description: `${values.month}/${values.year}` });
    await logActivity(c, req.user, 'deposit.saved', { member, year, month });
    res.json({ deposit });
  } catch (e) { if (e.code === 11000) return res.status(409).json({ message: 'A record already exists for this member and month' }); throw e; }
}
export async function removeDeposit(req, res) {
  const c = await getCommittee(req.user);
  const result = await Deposit.findOneAndDelete({ _id: req.params.id, committee: c?._id });
  if (!result) return res.status(404).json({ message: 'Deposit not found' });
  res.json({ message: 'Deposit deleted' });
}

export async function addLoan(req, res) {
  const c = await getCommittee(req.user);

  if (!c) {
    return res.status(404).json({
      message: 'Committee not found'
    });
  }

  const memberId = String(req.body.member || '').trim();
  const amount = Number(req.body.principal);

  if (!mongoose.Types.ObjectId.isValid(memberId)) {
    return res.status(400).json({
      message: 'Valid member is required'
    });
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return res.status(400).json({
      message: 'Loan amount must be greater than zero'
    });
  }

  const member = await User.findOne({
    _id: memberId,
    committee: c._id,
    role: 'Member',
    active: true
  });

  if (!member) {
    return res.status(400).json({
      message: 'Member not found or inactive'
    });
  }

  const loan = await Loan.create({
    committee: c._id,
    member: member._id,
    principal: num(amount),
    interestRate: 0,
    note: String(req.body.note || '').trim()
  });

  try {
    await Transaction.create({
      committee: c._id,
      member: member._id,
      type: 'loan',
      amount: num(amount),
      description: 'Loan issued'
    });
  } catch (error) {
    await Loan.deleteOne({ _id: loan._id });
    throw error;
  }

  res.status(201).json({ loan });
}

export async function listLoans(req, res) {
  const c = await getCommittee(req.user); const filter = { committee: c?._id };
  if (req.user.role === 'Member') filter.member = req.user._id;
  res.json({ loans: await Loan.find(filter).populate('member', 'name') });
}
export async function repayLoan(req, res) {
  const c = await getCommittee(req.user);
  const loan = await Loan.findOne({ _id: req.params.id, committee: c?._id });
  if (!loan) return res.status(404).json({ message: 'Loan not found' });
  const amount = num(req.body.amount);
  if (amount > loan.principal - loan.repaid) return res.status(400).json({ message: 'Repayment exceeds outstanding loan' });
  loan.repaid += amount; await loan.save();
  await Transaction.create({ committee: c._id, member: loan.member, type: 'repayment', amount, description: 'Loan repayment' });
  res.json({ loan });
}
export async function addInterest(req, res) {
  const c = await getCommittee(req.user);
  const interest = await Interest.create({ committee: c._id, member: req.body.member, amount: num(req.body.amount), year: Number(req.body.year), month: Number(req.body.month), note: req.body.note || '' });
  await Transaction.create({ committee: c._id, member: req.body.member, type: 'interest', amount: interest.amount, description: 'Interest received' });
  res.status(201).json({ interest });
}
export async function summary(req, res) {
  const c = await getCommittee(req.user);
  const memberId = req.user.role === 'Member' ? req.user._id : req.query.member;
  const depositMatch = { committee: c?._id, ...(memberId ? { member: new mongoose.Types.ObjectId(memberId) } : {}) };
  const [depositAgg, loanAgg, interestAgg] = await Promise.all([
    Deposit.aggregate([{ $match: depositMatch }, { $group: { _id: null, installment: { $sum: '$monthly' }, loan: { $sum: '$loan' }, interest: { $sum: '$interest' }, back: { $sum: '$back' }, received: { $sum: '$received' } } }]),
    Loan.aggregate([{ $match: { committee: c?._id, ...(memberId ? { member: new mongoose.Types.ObjectId(memberId) } : {}) } }, { $group: { _id: null, total: { $sum: '$principal' }, repaid: { $sum: '$repaid' } } }]),
    Interest.aggregate([{ $match: { committee: c?._id, ...(memberId ? { member: new mongoose.Types.ObjectId(memberId) } : {}) } }, { $group: { _id: null, total: { $sum: '$amount' } } }])
  ]);
  const d = depositAgg[0] || {}, l = loanAgg[0] || {}, i = interestAgg[0] || {};
  res.json({ summary: { installment: d.installment || 0, depositLoan: d.loan || 0, interest: (d.interest || 0) + (i.total || 0), totalLoan: l.total || 0, collectedLoan: l.repaid || 0, currentLoan: (l.total || 0) - (l.repaid || 0), received: d.received || 0, back: d.back || 0, committeeBalance: (d.installment || 0) + (d.loan || 0) + (d.interest || 0) - (d.received || 0) } });
}
// Resolve authorized committee without creating one
async function getMessagingCommittee(user, session = null) {

    let query;

    if (user.role === 'Admin') {

        query = Committee.findOne({
            admin: user._id
        });

    } else if (user.role === 'Member' && user.committee) {

        query = Committee.findById(user.committee);

    } else {

        return null;

    }

    if (session) {
        query.session(session);
    }

    return query;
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
                    const current = await getMessagingCommittee(user);
                    if (String(current?._id) !== String(committee._id) ||
                        String(user._id) !== socket.data.userId || user.role !== socket.data.role ||
                        session.sessionId !== socket.data.sessionId) {
                        socket.disconnect(true);
                        return;
                    }
                    if (socket.connected && socket.data.ready) socket.emit(event, payload);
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
  res.json({ transactions: await Transaction.find(filter).populate('member', 'name').sort({ effectiveAt: -1 }).limit(500), activity: req.user.role === 'Admin' ? await ActivityLog.find({ committee: c?._id }).sort({ createdAt: -1 }).limit(100) : [] });
}
export async function downloadRecords(req, res) {
  const c = await getCommittee(req.user); const filter = { committee: c?._id };
  if (req.user.role === 'Member') filter.member = req.user._id;
  const rows = await Deposit.find(filter).populate('member', 'name').sort({ year: 1, month: 1 });
  const csv = ['Month,Year,Name,Monthly,Loan,Interest,Received,Total', ...rows.map(r => [r.month, r.year, `"${r.member?.name || ''}"`, r.monthly, r.loan, r.interest, r.received, r.monthly + r.loan + r.interest].join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8'); res.setHeader('Content-Disposition', 'attachment; filename="committee-records.csv"'); res.send(csv);
}
