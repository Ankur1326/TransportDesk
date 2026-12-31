import mongoose, { model, Schema, type Document } from "mongoose";

export interface IQuoteRequest extends Document {
  name: string;
  email?: string;
  phone?: string;
  message: string;
  sourceIp?: string;
}

const quoteRequestSchema = new Schema<IQuoteRequest>({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, trim: true, maxlength: 40 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  sourceIp: { type: String, trim: true, maxlength: 80 },
}, { timestamps: true });

const QuoteRequestModel =
  (mongoose.models.QuoteRequest as mongoose.Model<IQuoteRequest>) ||
  model<IQuoteRequest>("QuoteRequest", quoteRequestSchema);

export default QuoteRequestModel;
