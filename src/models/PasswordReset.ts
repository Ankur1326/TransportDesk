import mongoose, { model, Schema, type Document } from "mongoose";

export interface IPasswordReset extends Document {
  email: string;
  otpHash?: string;
  otpExpiresAt?: Date;
  expiresAt: Date;
  resendAvailableAt: Date;
  attempts: number;
  otpConsumedAt?: Date;
  resetTokenHash?: string;
  resetTokenExpiresAt?: Date;
}

const passwordResetSchema = new Schema<IPasswordReset>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    index: true,
  },
  otpHash: { type: String, default: undefined },
  otpExpiresAt: { type: Date, default: undefined },
  expiresAt: { type: Date, required: true },
  resendAvailableAt: { type: Date, required: true },
  attempts: { type: Number, required: true, default: 0 },
  otpConsumedAt: { type: Date, default: undefined },
  resetTokenHash: { type: String, default: undefined },
  resetTokenExpiresAt: { type: Date, default: undefined },
}, { timestamps: true });

passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const PasswordResetModel =
  (mongoose.models.PasswordReset as mongoose.Model<IPasswordReset>) ||
  model<IPasswordReset>("PasswordReset", passwordResetSchema);

export default PasswordResetModel;
