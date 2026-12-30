import mongoose, { Document, Schema } from 'mongoose';

export type UserRole = 'ADMIN' | 'STUDENT' | 'VERIFIER';

export interface IUser extends Document {
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  studentId?: string;
  institution?: string;
  department?: string;
  walletAddress?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['ADMIN', 'STUDENT', 'VERIFIER'],
      default: 'STUDENT',
      required: true,
      index: true,
    },
    studentId: {
      type: String,
      trim: true,
      sparse: true,
      index: true,
    },
    institution: {
      type: String,
      trim: true,
      maxlength: 160,
    },
    department: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    walletAddress: {
      type: String,
      lowercase: true,
      trim: true,
      sparse: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

export const User = mongoose.model<IUser>('User', userSchema);
