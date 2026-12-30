import mongoose, { Document, Schema } from 'mongoose';

export type CertificateStatus = 'ACTIVE' | 'REVOKED';

export interface ICertificate extends Document {
  certificateId: string;
  certificateHash: string;
  ipfsCID: string;
  studentFullName: string;
  studentId: string;
  studentEmail?: string;
  studentUser?: mongoose.Types.ObjectId;
  universityName: string;
  degreeCourse: string;
  department: string;
  graduationYear: number;
  certificateTitle: string;
  issueDate: Date;
  issuerAddress: string;
  issuedByUser: mongoose.Types.ObjectId;
  transactionHash: string;
  blockNumber: number;
  networkChainId: number;
  status: CertificateStatus;
  allowPublicNameDisplay: boolean;
  revocationReason?: string;
  revokedAt?: Date;
  revokedByAddress?: string;
  revocationTxHash?: string;
  verificationCount: number;
  lastVerifiedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const certificateSchema = new Schema<ICertificate>(
  {
    certificateId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    certificateHash: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      index: true,
    },
    ipfsCID: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    studentFullName: {
      type: String,
      required: true,
      trim: true,
    },
    studentId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    studentEmail: {
      type: String,
      lowercase: true,
      trim: true,
      index: true,
    },
    studentUser: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    universityName: {
      type: String,
      required: true,
      trim: true,
    },
    degreeCourse: {
      type: String,
      required: true,
      trim: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
    },
    graduationYear: {
      type: Number,
      required: true,
    },
    certificateTitle: {
      type: String,
      required: true,
      trim: true,
    },
    issueDate: {
      type: Date,
      required: true,
    },
    issuerAddress: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    issuedByUser: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    transactionHash: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    blockNumber: {
      type: Number,
      required: true,
    },
    networkChainId: {
      type: Number,
      required: true,
      default: 31337,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'REVOKED'],
      default: 'ACTIVE',
      index: true,
    },
    allowPublicNameDisplay: {
      type: Boolean,
      default: true,
    },
    revocationReason: {
      type: String,
      trim: true,
    },
    revokedAt: {
      type: Date,
    },
    revokedByAddress: {
      type: String,
      lowercase: true,
      trim: true,
    },
    revocationTxHash: {
      type: String,
      lowercase: true,
      trim: true,
    },
    verificationCount: {
      type: Number,
      default: 0,
    },
    lastVerifiedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  },
);

certificateSchema.index({ createdAt: -1 });
certificateSchema.index({
  certificateId: 'text',
  studentFullName: 'text',
  studentId: 'text',
  degreeCourse: 'text',
  universityName: 'text',
});

export const Certificate = mongoose.model<ICertificate>('Certificate', certificateSchema);
