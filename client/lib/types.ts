export type ImportStatus = 'pending' | 'running' | 'completed' | 'failed';

export interface FailureReason {
  jobGuid?: string;
  jobTitle?: string;
  reason: string;
}

export interface ImportLog {
  _id: string;
  fileName: string;
  timestamp: string;
  status: ImportStatus;
  totalFetched: number;
  totalImported: number;
  newJobs: number;
  updatedJobs: number;
  failedJobs: number;
  failureReasons: FailureReason[];
  duration: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  total: number;
  page: number;
  pages: number;
}

export interface ImportSummaryStats {
  totalRuns: number;
  totalFetched: number;
  totalImported: number;
  totalNew: number;
  totalUpdated: number;
  totalFailed: number;
}

export interface FeedSource {
  url: string;
  name: string;
  category?: string;
}

export interface ImportProgressEvent {
  importLogId: string;
  status: ImportStatus;
  totalFetched?: number;
  totalImported?: number;
  newJobs?: number;
  updatedJobs?: number;
  failedJobs?: number;
  message?: string;
}
