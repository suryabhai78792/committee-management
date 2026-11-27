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
  committee: { type: Schema.Types.ObjectId, ref: 'Committee', required: true },
  sender: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  recipient: { type: Schema.Types.ObjectId, ref: 'User' },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  readAt: Date
}, { timestamps: true });

const notificationSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true },
  body: { type: String, default: '' },
  readAt: Date
}, { timestamps: true });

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
export const Notification = models.Notification || model('Notification', notificationSchema);
export const ActivityLog = models.ActivityLog || model('ActivityLog', activityLogSchema);
