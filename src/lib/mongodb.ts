import { MongoClient, Db } from 'mongodb';

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB || 'lifequest';

let client: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;

declare global {
  // eslint-disable-next-line no-var
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export function isDbConfigured(): boolean {
  return Boolean(uri && (uri.startsWith('mongodb://') || uri.startsWith('mongodb+srv://')));
}

export async function getMongoClient(): Promise<MongoClient | null> {
  if (!isDbConfigured()) {
    return null;
  }

  if (process.env.NODE_ENV === 'development') {
    // In development mode, use a global variable so that the value
    // is preserved across module reloads caused by HMR.
    if (!global._mongoClientPromise) {
      client = new MongoClient(uri!, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
      });
      global._mongoClientPromise = client.connect();
    }
    clientPromise = global._mongoClientPromise;
  } else {
    // In production mode, it's best to not use a global variable.
    if (!clientPromise) {
      client = new MongoClient(uri!, {
        serverSelectionTimeoutMS: 10000,
        connectTimeoutMS: 10000,
      });
      clientPromise = client.connect();
    }
  }

  try {
    return await clientPromise;
  } catch (err) {
    console.error('[MongoDB] Connection failure:', err);
    global._mongoClientPromise = undefined;
    clientPromise = null;
    return null;
  }
}

export async function getDb(): Promise<Db | null> {
  const connectedClient = await getMongoClient();
  if (!connectedClient) return null;
  return connectedClient.db(dbName);
}

export async function checkDbConnection(): Promise<{ connected: boolean; message: string; dbName?: string }> {
  if (!isDbConfigured()) {
    return {
      connected: false,
      message: 'MONGODB_URI is not configured in .env.local',
    };
  }

  try {
    const db = await getDb();
    if (!db) {
      return {
        connected: false,
        message: 'Unable to establish client connection to MongoDB',
      };
    }
    await db.command({ ping: 1 });
    return {
      connected: true,
      message: 'MongoDB connected successfully',
      dbName,
    };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    return {
      connected: false,
      message: `MongoDB ping failed: ${errorMsg}`,
    };
  }
}
