import mongoose, { model, Schema, type Document } from "mongoose";

export interface IAttemptLimit extends Document {
  key: string;
  scope: "sign-in" | "sign-up";
  attempts: number;
  windowEndsAt: Date;
}

const attemptLimitSchema = new Schema<IAttemptLimit>({
  key: { type: String, required: true },
  scope: { type: String, required: true, enum: ["sign-in", "sign-up"] },
  attempts: { type: Number, required: true, default: 0 },
  windowEndsAt: { type: Date, required: true },
}, { timestamps: true });

attemptLimitSchema.index({ key: 1, scope: 1 }, { unique: true });
attemptLimitSchema.index({ windowEndsAt: 1 }, { expireAfterSeconds: 0 });

const AttemptLimitModel =
  (mongoose.models.AttemptLimit as mongoose.Model<IAttemptLimit>) ||
  model<IAttemptLimit>("AttemptLimit", attemptLimitSchema);

export default AttemptLimitModel;
