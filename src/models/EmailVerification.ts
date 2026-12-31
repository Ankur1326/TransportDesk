import mongoose, { model, Schema, type Document } from "mongoose";

export interface IEmailVerification extends Document {
  email: string;
  otpHash?: string;
  otpExpiresAt?: Date;
  expiresAt: Date;
  resendAvailableAt: Date;
  attempts: number;
  verifiedAt?: Date;
}

const emailVerificationSchema = new Schema<IEmailVerification>({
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
  verifiedAt: { type: Date, default: undefined },
}, { timestamps: true });

emailVerificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const EmailVerificationModel =
  (mongoose.models.EmailVerification as mongoose.Model<IEmailVerification>) ||
  model<IEmailVerification>("EmailVerification", emailVerificationSchema);

export default EmailVerificationModel;
