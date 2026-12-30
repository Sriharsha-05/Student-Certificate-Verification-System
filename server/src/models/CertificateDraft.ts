import mongoose, { Document, Schema } from 'mongoose';

export interface ICertificateDraft extends Document {
  certificateId: string;
  certificateHash: string;
  ipfsCID: string;
  studentFullName: string;
  studentId: string;
  studentEmail?: string;
  universityName: string;
  degreeCourse: string;
  department: string;
  graduationYear: number;
  certificateTitle: string;
  issueDate: Date;
  allowPublicNameDisplay: boolean;
  preparedByUser: mongoose.Types.ObjectId;
  expiresAt: Date;
  createdAt: Date;
}

const certificateDraftSchema = new Schema<ICertificateDraft>(
  {
    certificateId: { type: String, required: true, unique: true, index: true },
    certificateHash: { type: String, required: true, unique: true },
    ipfsCID: { type: String, required: true },
    studentFullName: { type: String, required: true },
    studentId: { type: String, required: true },
    studentEmail: { type: String, lowercase: true, trim: true },
    universityName: { type: String, required: true },
    degreeCourse: { type: String, required: true },
    department: { type: String, required: true },
    graduationYear: { type: Number, required: true },
    certificateTitle: { type: String, required: true },
    issueDate: { type: Date, required: true },
    allowPublicNameDisplay: { type: Boolean, default: true },
    preparedByUser: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + 60 * 60 * 1000),
      index: { expires: 0 },
    },
  },
  { timestamps: true },
);

export const CertificateDraft = mongoose.model<ICertificateDraft>(
  'CertificateDraft',
  certificateDraftSchema,
);
