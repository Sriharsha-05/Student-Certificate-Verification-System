import mongoose from 'mongoose';
import { env } from './env';

let memoryServerInstance: { stop: () => Promise<boolean | void>; getUri: () => string } | null =
  null;

export async function connectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  let uri = env.MONGODB_URI;

  if ((env.USE_IN_MEMORY_DB || uri.startsWith('memory://')) && env.NODE_ENV !== 'production') {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const mongod = await MongoMemoryServer.create({
      ...(process.env.MONGOMS_DOWNLOAD_DIR
        ? { binary: { downloadDir: process.env.MONGOMS_DOWNLOAD_DIR } }
        : {}),
    });
    memoryServerInstance = mongod;
    uri = mongod.getUri();
    console.log(`[DB] Connected to local development in-memory MongoDB at ${uri}`);
  } else if (!uri) {
    throw new Error(
      'MONGODB_URI is not configured. Set MONGODB_URI or USE_IN_MEMORY_DB=true for local dev.',
    );
  }

  await mongoose.connect(uri, {
    autoIndex: true,
  });

  console.log(`[DB] Mongoose connected (${mongoose.connection.name})`);
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
