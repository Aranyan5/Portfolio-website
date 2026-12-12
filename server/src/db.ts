import mongoose from 'mongoose';

/**
 * Cached Mongoose connection for serverless (Vercel) warm invocations.
 * The promise is stored on globalThis so re-used function instances share a
 * single connection instead of opening a new one per request. In the
 * long-running server (local / Render / Docker) this is simply called once.
 */
interface MongooseCache {
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as typeof globalThis & {
  __portfolioMongoose?: MongooseCache;
};
const cache: MongooseCache = (globalForMongoose.__portfolioMongoose ??= { promise: null });

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (cache.promise) return cache.promise;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      'MONGODB_URI is not set. Add your MongoDB Atlas connection string to the environment variables (see README).',
    );
  }

  cache.promise = mongoose
    .connect(uri, {
      // Fail fast-ish instead of hanging a serverless invocation.
      serverSelectionTimeoutMS: 10_000,
      maxPoolSize: 10,
    })
    .catch((err: unknown) => {
      // Don't cache a failed attempt — the next request may succeed.
      cache.promise = null;
      throw err;
    });
  return cache.promise;
}
