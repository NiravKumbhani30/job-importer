import mongoose from 'mongoose';
import { ImportLog } from './src/models/ImportLog';

async function test() {
  await mongoose.connect('mongodb://127.0.0.1:27017/job_importer');
  const logs = await ImportLog.find({ status: 'failed' }).sort({ createdAt: -1 }).limit(5);
  for (const log of logs) {
    console.log(`Failed log: ${log.fileName}`);
    console.log(JSON.stringify(log.failureReasons.slice(0, 2), null, 2));
  }
  process.exit(0);
}
test();
