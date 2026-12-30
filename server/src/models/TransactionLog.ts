import mongoose, { Document, Schema } from 'mongoose';

export type TransactionType = 'ISSUE' | 'REVOKE';

export interface ITransactionLog extends Document {
  type: TransactionType;
  certificateId: string;
  transactionHash: string;
  blockNumber: number;
  fromAddress: string;
  chainId: number;
  gasUsed?: string;
  status: 'CONFIRMED' | 'FAILED';
  createdAt: Date;
}

const transactionLogSchema = new Schema<ITransactionLog>(
  {
    type: {
      type: String,
      enum: ['ISSUE', 'REVOKE'],
      required: true,
      index: true,
    },
    certificateId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    transactionHash: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    blockNumber: {
      type: Number,
      required: true,
    },
    fromAddress: {
      type: String,
      required: true,
      lowercase: true,
    },
    chainId: {
      type: Number,
      required: true,
    },
    gasUsed: {
      type: String,
    },
    status: {
      type: String,
      enum: ['CONFIRMED', 'FAILED'],
      default: 'CONFIRMED',
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const TransactionLog = mongoose.model<ITransactionLog>(
  'TransactionLog',
  transactionLogSchema,
);
