import mongoose, { Document, Schema } from 'mongoose';

export type VerificationOutcome = 'VERIFIED' | 'INVALID' | 'TAMPERED' | 'REVOKED';
export type VerificationMethod = 'ID' | 'QR' | 'PDF_UPLOAD';

export interface IVerificationLog extends Document {
  certificateId?: string;
  certificateHashProvided?: string;
  method: VerificationMethod;
  outcome: VerificationOutcome;
  verifierIpHash: string;
  verifierUser?: mongoose.Types.ObjectId;
  verifiedAt: Date;
}

const verificationLogSchema = new Schema<IVerificationLog>(
  {
    certificateId: { type: String, trim: true, index: true },
    certificateHashProvided: { type: String, lowercase: true, trim: true },
    method: {
      type: String,
      enum: ['ID', 'QR', 'PDF_UPLOAD'],
      required: true,
    },
    outcome: {
      type: String,
      enum: ['VERIFIED', 'INVALID', 'TAMPERED', 'REVOKED'],
      required: true,
      index: true,
    },
    verifierIpHash: { type: String, required: true },
    verifierUser: { type: Schema.Types.ObjectId, ref: 'User' },
    verifiedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: false },
);

export const VerificationLog = mongoose.model<IVerificationLog>(
  'VerificationLog',
  verificationLogSchema,
);
