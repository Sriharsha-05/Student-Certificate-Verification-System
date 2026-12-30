import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';

let mongod: MongoMemoryServer | null = null;

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key-with-at-least-thirty-two-characters';
process.env.BCRYPT_ROUNDS = '4';
process.env.IPFS_MODE = 'local';
process.env.ENABLE_RELAYED_SIGNING = 'true';
process.env.ISSUER_PRIVATE_KEY =
  '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80';

jest.setTimeout(180000);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create({
    binary: {
      downloadDir: 'D:\\mongodb-binaries',
    },
  });
  await mongoose.connect(mongod.getUri());
}, 180000);

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongod) {
    await mongod.stop();
  }
});
