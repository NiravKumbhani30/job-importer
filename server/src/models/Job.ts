import mongoose, { Document, Schema } from 'mongoose';

export interface IJob extends Document {
  guid: string;
  title: string;
  company: string;
  location: string;
  jobType: string;
  category: string;
  description: string;
  link: string;
  pubDate: Date;
  sourceUrl: string;
  salary: string;
  tags: string[];
  region: string;
  createdAt: Date;
  updatedAt: Date;
}

const JobSchema = new Schema<IJob>(
  {
    guid: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    company: { type: String, default: '', trim: true },
    location: { type: String, default: '', trim: true },
    jobType: { type: String, default: '', trim: true },
    category: { type: String, default: '', trim: true },
    description: { type: String, default: '' },
    link: { type: String, required: true, trim: true },
    pubDate: { type: Date, default: Date.now },
    sourceUrl: { type: String, required: true, trim: true },
    salary: { type: String, default: '' },
    tags: [{ type: String }],
    region: { type: String, default: '' },
  },
  {
    timestamps: true,
    collection: 'jobs',
  }
);

JobSchema.index({ category: 1, pubDate: -1 });
JobSchema.index({ sourceUrl: 1, pubDate: -1 });

export const Job = mongoose.model<IJob>('Job', JobSchema);
