import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';

let localMongod = null;

export const connectDB = async (uri) => {
  const mongoUri = uri || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/verdant_fit';
  mongoose.set('strictQuery', true);

  try {
    const conn = await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 2500 });
    return { conn, mode: 'external', uri: mongoUri };
  } catch (err) {
    const isLocalUri = mongoUri.includes('127.0.0.1') || mongoUri.includes('localhost');
    if (!isLocalUri || process.env.NODE_ENV === 'production') {
      throw err;
    }

    // Boot a persistent local WiredTiger mongod instance stored in server/data/mongodb
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const dbPath = path.resolve(process.cwd(), 'data', 'mongodb');
    fs.mkdirSync(dbPath, { recursive: true });

    localMongod = await MongoMemoryServer.create({
      instance: {
        dbPath,
        dbName: 'verdant_fit',
        storageEngine: 'wiredTiger',
      },
    });

    const embeddedUri = `${localMongod.getUri()}verdant_fit`;
    const conn = await mongoose.connect(embeddedUri);
    return { conn, mode: 'embedded-wiredtiger', uri: embeddedUri, dbPath };
  }
};

export const disconnectDB = async () => {
  await mongoose.disconnect();
  if (localMongod) {
    await localMongod.stop();
    localMongod = null;
  }
};
