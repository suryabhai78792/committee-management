import mongoose from 'mongoose';
const { Schema, model, models } = mongoose;

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, lowercase: true, trim: true, sparse: true, unique: true },
  username: { type: String, required: true, lowercase: true, trim: true, unique: true },
  password: { type: String, required: true, select: false },
  mobile: { type: String, trim: true, default: '' },
  role: { type: String, enum: ['Admin', 'Member'], required: true },
  active: { type: Boolean, default: true },
  monthlyInstallment: { type: Number, min: 0, default: 0 },
  committee: { type: Schema.Types.ObjectId, ref: 'Committee', index: true }
}, { timestamps: true });


const interestRateChangeSchema = new Schema({
  rate: {
    type: Number,
    required: true,
    min: 0
  },
  effectiveFrom: {
    type: Date,
    required: true
  },
  changedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  }
}, { _id: false });

const committeeSchema = new Schema({
  name: { type: String, required: true, trim: true },
  currency: { type: String, default: 'INR' },
  admin: { type: Schema.Types.ObjectId, ref: 'User', required: true },

  // वर्तमान मासिक ब्याज दर
  monthlyInterestRate: {
    type: Number,
    min: 0,
    default: 2
  },

  // ब्याज दर में बदलाव का पूरा इतिहास
  interestRateHistory: {
    type: [interestRateChangeSchema],
    default: function () {
      return [{
        rate: 2,
        effectiveFrom: new Date()
      }];
    }
  }
}, { timestamps: true });


const depositSchema = new Schema({
  committee: { type: Schema.Types.ObjectId, ref: 'Committee', required: true, index: true },
  member: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  year: { type: Number, required: true },
  month: { type: Number, required: true, min: 1, max: 12 },
  monthly: { type: Number, min: 0, default: 0 },
  loan: { type: Number, min: 0, default: 0 },
  interest: { type: Number, min: 0, default: 0 },
  received: { type: Number, min: 0, default: 0 },
  back: { type: Number, min: 0, default: 0 },
  note: { type: String, default: '' }
}, { timestamps: true });
depositSchema.index({ committee: 1, member: 1, year: 1, month: 1 }, { unique: true });

const loanSchema = new Schema({
  committee: { type: Schema.Types.ObjectId, ref: 'Committee', required: true },
  member: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  principal: { type: Number, min: 0, required: true },
  repaid: { type: Number, min: 0, default: 0 },
  interestRate: { type: Number, min: 0, default: 0 },
  issuedAt: { type: Date, default: Date.now },
  note: { type: String, default: '' }
}, { timestamps: true });

const interestSchema = new Schema({
  committee: { type: Schema.Types.ObjectId, ref: 'Committee', required: true },
  member: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, min: 0, required: true },
  year: Number,
  month: Number,
  note: String
}, { timestamps: true });

const transactionSchema = new Schema({
  committee: { type: Schema.Types.ObjectId, ref: 'Committee', required: true },
  member: { type: Schema.Types.ObjectId, ref: 'User' },
  type: { type: String, enum: ['deposit', 'loan', 'repayment', 'interest', 'adjustment'], required: true },
  amount: { type: Number, required: true },
  description: { type: String, default: '' },
  effectiveAt: { type: Date, default: Date.now }
}, { timestamps: true });


const messageSchema = new Schema({
  replyTo: { type: Schema.Types.ObjectId, ref: 'Message' },
  revision: Number,
  editedAt: Date,
  deletedAt: Date,
  submissionDigest: { type: String, select: false },
  committee: {
    type: Schema.Types.ObjectId,
    ref: 'Committee',
    required: true
  },

  sender: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  type: {
    type: String,
    enum: ['group'],
    required: true
  },

  body: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000
  },

  clientMessageId: {
    type: String,
    trim: true
  }

}, { timestamps: true });

messageSchema.index({
  committee: 1,
  type: 1,
  createdAt: -1
});

messageSchema.index(
  {
    committee: 1,
    sender: 1,
    clientMessageId: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      clientMessageId: { $type: 'string' }
    }
  }
);


const messageReceiptSchema = new Schema({
  committee: {
    type: Schema.Types.ObjectId,
    ref: 'Committee',
    required: true
  },

  message: {
    type: Schema.Types.ObjectId,
    ref: 'Message',
    required: true
  },

  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  deliveredAt: {
    type: Date,
    default: null
  },

  readAt: {
    type: Date,
    default: null
  }

}, { timestamps: true });

messageReceiptSchema.index(
  { message: 1, user: 1 },
  { unique: true }
);

messageReceiptSchema.index({
  committee: 1,
  user: 1,
  readAt: 1
});

messageReceiptSchema.index({
  committee: 1,
  user: 1,
  deliveredAt: 1
});


const notificationSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },

  committee: {
    type: Schema.Types.ObjectId,
    ref: 'Committee'
  },

  type: {
    type: String,
    enum: ['message', 'payment', 'loan', 'system'],
    default: 'system'
  },

  sender: {
    type: Schema.Types.ObjectId,
    ref: 'User'
  },

  message: {
    type: Schema.Types.ObjectId,
    ref: 'Message'
  },

  title: {
    type: String,
    required: true
  },

  body: {
    type: String,
    default: ''
  },

  readAt: {
    type: Date,
    default: null
  }

}, { timestamps: true });

notificationSchema.index({
  user: 1,
  readAt: 1,
  createdAt: -1
});

notificationSchema.index(
  { user: 1, message: 1 },
  {
    unique: true,
    partialFilterExpression: {
      message: { $type: 'objectId' }
    }
  }
);


const sessionSchema = new Schema({
  user: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  sessionId: {
    type: String,
    required: true,
    unique: true
  },

  deviceId: {
    type: String,
    required: true
  },

  deviceName: {
    type: String,
    default: ''
  },

  userAgent: {
    type: String,
    default: ''
  },

  loginAt: {
    type: Date,
    default: Date.now
  },

  lastSeenAt: {
    type: Date,
    default: Date.now
  },

  expiresAt: {
    type: Date,
    required: true
  },

  revokedAt: {
    type: Date,
    default: null
  }

}, { timestamps: true });

sessionSchema.index({
  user: 1,
  revokedAt: 1
});

sessionSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);


// Latest Admin Visit and Current Presence
const adminPresenceSchema = new Schema({

  admin: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },

  softwareId: {
    type: String,
    default: 'committee-management',
    required: true
  },

  status: {
    type: String,
    enum: ['online', 'offline'],
    default: 'offline'
  },

  activeConnections: {
    type: Number,
    min: 0,
    default: 0
  },

  // Unique ID of the latest logical visit
  currentPresenceId: {
    type: String,
    default: null
  },

  // Original start time of the latest visit
  lastOnlineAt: {
    type: Date,
    default: null
  },

  // Null while the visit is online
  lastOfflineAt: {
    type: Date,
    default: null
  },

  // Last safely persisted confirmation
  lastSeenAt: {
    type: Date,
    default: null
  },

  lastActivityAt: {
    type: Date,
    default: null
  },

  // Same visit can resume within 120 seconds
  reconnectUntil: {
    type: Date,
    default: null
  },

  // Duration already included in monthly totals
  accountedDurationMs: {
    type: Number,
    min: 0,
    default: 0
  },

  // Prevent duplicate monthly visit counting
  visitCounted: {
    type: Boolean,
    default: false
  },

  // Number of successful visit resumptions
  reconnectCount: {
    type: Number,
    min: 0,
    default: 0
  },

  // Whether the offline timestamp is estimated
  estimatedOfflineTime: {
    type: Boolean,
    default: false
  },

  closeReason: {
    type: String,
    enum: [
      'disconnected',
      'server_restart',
      'server_shutdown',
      'session_revoked'
    ],
    default: null
  },

  // Distinguish legacy records from the new engine
  presenceVersion: {
    type: Number,
    enum: [1, 2],
    default: 1
  },

  lastAppliedOperationId: {
    type: String,
    default: null
  },

}, { timestamps: true });


adminPresenceSchema.index({
  softwareId: 1,
  status: 1
});

const adminPresenceHistorySchema = new Schema({

  admin: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  softwareId: {
    type: String,
    default: 'committee-management',
    required: true
  },

  presenceId: {
    type: String,
    required: true,
    unique: true
  },

  onlineAt: {
    type: Date,
    required: true
  },

  offlineAt: {
    type: Date,
    default: null
  },

  durationSeconds: {
    type: Number,
    min: 0,
    default: null
  },

  lastConfirmedAt: {
    type: Date,
    required: true
  },

  closeReason: {
    type: String,
    enum: [
      'disconnected',
      'server_restart',
      'server_shutdown',
      'session_revoked'
    ],
    default: null
  },


  estimatedOfflineTime: {
    type: Boolean,
    default: false
  },

  dayKey: {
    type: String,
    required: true
  },

  monthKey: {
    type: String,
    required: true
  },

  lastConnectedAt: {
    type: Date,
    default: null
  },

  totalOnlineMs: {
    type: Number,
    min: 0,
    default: 0
  },

  reconnectCount: {
    type: Number,
    min: 0,
    default: 0
  },

  reconnectUntil: {
    type: Date,
    default: null
  },

  visitCount: {
    type: Number,
    enum: [0, 1],
    default: 1
  }


}, { timestamps: true });


adminPresenceHistorySchema.index({
  softwareId: 1,
  admin: 1,
  onlineAt: -1
});


adminPresenceHistorySchema.index({
  softwareId: 1,
  onlineAt: -1
});


adminPresenceHistorySchema.index(
  {
    softwareId: 1,
    admin: 1
  },
  {
    unique: true,
    partialFilterExpression: {
      offlineAt: null
    }
  }
);

adminPresenceHistorySchema.index({
  softwareId: 1,
  dayKey: 1,
  admin: 1
});


const adminPresenceMonthlySchema = new Schema({

  admin: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  softwareId: {
    type: String,
    default: 'committee-management',
    required: true
  },

  monthKey: {
    type: String,
    required: true
  },

  year: {
    type: Number,
    required: true
  },

  month: {
    type: Number,
    required: true,
    min: 1,
    max: 12
  },

  totalOnlineDays: {
    type: Number,
    min: 0,
    max: 31,
    default: 0
  },

  totalVisits: {
    type: Number,
    min: 0,
    default: 0
  },

  totalOnlineMs: {
    type: Number,
    min: 0,
    default: 0
  },

  aggregatedDays: {
    type: [String],
    default: []
  },

  lastAggregatedAt: {
    type: Date,
    default: null
  }

}, { timestamps: true });


adminPresenceMonthlySchema.index(
  {
    admin: 1,
    softwareId: 1,
    monthKey: 1
  },
  {
    unique: true
  }
);


adminPresenceMonthlySchema.index({
  softwareId: 1,
  monthKey: -1
});


const activityLogSchema = new Schema({
  committee: { type: Schema.Types.ObjectId, ref: 'Committee' },
  actor: { type: Schema.Types.ObjectId, ref: 'User' },
  action: { type: String, required: true },
  details: { type: Schema.Types.Mixed, default: {} }
}, { timestamps: true });

export const User = models.User || model('User', userSchema);
export const Committee = models.Committee || model('Committee', committeeSchema);
export const Member = User;
export const Deposit = models.Deposit || model('Deposit', depositSchema);
export const Loan = models.Loan || model('Loan', loanSchema);
export const Interest = models.Interest || model('Interest', interestSchema);
export const Transaction = models.Transaction || model('Transaction', transactionSchema);
export const Message = models.Message || model('Message', messageSchema);
export const MessageReceipt = models.MessageReceipt || model('MessageReceipt', messageReceiptSchema);
export const Notification = models.Notification || model('Notification', notificationSchema);
export const Session = models.Session || model('Session', sessionSchema);
export const AdminPresence = models.AdminPresence || model('AdminPresence', adminPresenceSchema);
export const AdminPresenceHistory = models.AdminPresenceHistory || model('AdminPresenceHistory', adminPresenceHistorySchema);
export const AdminPresenceMonthly = models.AdminPresenceMonthly || model('AdminPresenceMonthly', adminPresenceMonthlySchema);
export const ActivityLog = models.ActivityLog || model('ActivityLog', activityLogSchema);
