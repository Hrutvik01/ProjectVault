import mongoose from 'mongoose';
import { ensureApplicationIndexes } from '../src/database/ensure-indexes.js';

try {
  const results = await ensureApplicationIndexes();

  for (const result of results) {
    console.log(`Indexes ready: ${result.collection} (${result.model})`);
  }

  console.log('Project Vault database indexes created successfully.');
} catch (error) {
  console.error(`Index creation failed (${error?.name ?? 'Error'}). Check MONGODB_URI and Atlas access.`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect().catch(() => {});
}
