import mongoose, { Document, Schema } from 'mongoose';

export type ImportStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface IFailureReason {
  jobGuid?: string;
  jobTitle?: string;
  reason: string;
}

export interface IImportLog extends Document {
  fileName: string;
  timestamp: Date;
  status: ImportStatus;
  totalFetched: number;
  totalImported: number;
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
  failureReasons: IFailureReason[];
  duration: number;       // milliseconds
  createdAt: Date;
  updatedAt: Date;
}

const FailureReasonSchema = new Schema<IFailureReason>(
  {
    jobGuid: { type: String },
    jobTitle: { type: String },
    reason: { type: String, required: true },
  },
  { _id: false }
);

const ImportLogSchema = new Schema<IImportLog>(
  {
    fileName: { type: String, required: true, index: true },
    timestamp: { type: Date, default: Date.now, index: true },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    totalFetched: { type: Number, default: 0 },
    totalImported: { type: Number, default: 0 },
    newJobs: { type: Number, default: 0 },
    updatedJobs: { type: Number, default: 0 },
    failedJobs: { type: Number, default: 0 },
    failureReasons: [FailureReasonSchema],
    duration: { type: Number, default: 0 },
  },
  {
    timestamps: true,
    collection: 'import_logs',
  }
);

ImportLogSchema.index({ timestamp: -1, status: 1 });

export const ImportLog = mongoose.model<IImportLog>('ImportLog', ImportLogSchema);
