import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const ROLES = ['owner', 'admin', 'staff'];
const BCRYPT_ROUNDS = 12;
const MAX_FAILED = 5;
const LOCK_MS = 15 * 60 * 1000;

const adminSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: 'admin' },
    active: { type: Boolean, default: true },
    // Incremented to invalidate every issued token (password change, forced logout).
    tokenVersion: { type: Number, default: 0, select: false },
    failedLogins: { type: Number, default: 0, select: false },
    lockedUntil: { type: Date, default: null, select: false },
    lastLoginAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform(_d, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.passwordHash;
        delete ret.tokenVersion;
        delete ret.failedLogins;
        delete ret.lockedUntil;
        return ret;
      },
    },
  },
);

adminSchema.statics.hashPassword = (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS);

adminSchema.methods.verifyPassword = function verifyPassword(plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

adminSchema.methods.isLocked = function isLocked() {
  return Boolean(this.lockedUntil && this.lockedUntil > new Date());
};

adminSchema.methods.registerFailedLogin = async function registerFailedLogin() {
  this.failedLogins = (this.failedLogins || 0) + 1;
  if (this.failedLogins >= MAX_FAILED) {
    this.lockedUntil = new Date(Date.now() + LOCK_MS);
    this.failedLogins = 0;
  }
  await this.save();
};

export const Admin = mongoose.model('Admin', adminSchema);
