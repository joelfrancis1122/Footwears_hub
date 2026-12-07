import dns from 'node:dns';
import mongoose from 'mongoose';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.mongooseCache ?? { conn: null, promise: null };
globalThis.mongooseCache = cached;

function applyPublicDnsIfNeeded() {
  try {
    const servers = dns.getServers();
    if (
      servers.length === 0 ||
      servers.some((s) => s === '127.0.0.1' || s === '::1')
    ) {
      dns.setServers(['8.8.8.8', '4.2.2.2', '1.1.1.1']);
    }
  } catch {
    // ignore if dns.setServers is unsupported in the current runtime
  }
}

export async function connectDB(): Promise<typeof mongoose> {
  if (cached.conn) {
    return cached.conn;
  }

  const uri = process.env.MONGO_URI;
  if (!uri) {
    throw new Error('MONGO_URI environment variable is not defined.');
  }

  applyPublicDnsIfNeeded();

  const connectOnce = () =>
    mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });

  if (!cached.promise) {
    cached.promise = connectOnce().catch(async (err) => {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('querySrv ECONNREFUSED') || msg.includes('ECONNREFUSED')) {
        dns.setServers(['8.8.8.8', '4.2.2.2', '1.1.1.1']);
        return connectOnce();
      }
      throw err;
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}
