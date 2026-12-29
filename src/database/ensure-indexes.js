import { connectToDatabase } from './connection.js';
import { applicationModels } from '../models/index.js';

export async function ensureApplicationIndexes() {
  await connectToDatabase();
  const results = [];

  for (const model of applicationModels) {
    await model.createIndexes();
    results.push({ model: model.modelName, collection: model.collection.name });
  }

  return results;
}
