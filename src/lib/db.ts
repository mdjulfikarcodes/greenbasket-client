import { MongoClient, type Db } from "mongodb";

// Reuse a single MongoClient across Next.js dev hot reloads.
declare global {
  var __greenbasketMongoClient: MongoClient | undefined;
  var __greenbasketDb: Db | undefined;
}

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

function resolveDatabaseName(uri: string): string {
  const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/.exec(uri);

  if (!match?.[1]) {
    return "greenbasket";
  }

  try {
    const name = decodeURIComponent(match[1]).trim();
    return name || "greenbasket";
  } catch {
    return "greenbasket";
  }
}

/**
 * Returns the single MongoClient instance for this server process.
 * The client connects lazily on the first database operation.
 */
export function getMongoClient(): MongoClient {
  if (!global.__greenbasketMongoClient) {
    const mongodbUri = readRequiredEnv("MONGODB_URI");

    if (!/^mongodb(\+srv)?:\/\//.test(mongodbUri)) {
      throw new Error("MONGODB_URI must start with mongodb:// or mongodb+srv://.");
    }

    global.__greenbasketMongoClient = new MongoClient(mongodbUri, {
      appName: "greenbasket-client",
      connectTimeoutMS: 10_000,
      serverSelectionTimeoutMS: 10_000,
    });
  }

  return global.__greenbasketMongoClient;
}

/**
 * Connects the shared MongoClient before it is used.
 *
 * The MongoDB driver's lazy auto-connect leaves the client's topology closed
 * when the initial connection attempt fails (for example a serverless cold
 * start that cannot reach Atlas within the server-selection window). Calling
 * an operation on that same cached client afterwards fails permanently with
 * MongoTopologyClosedError. Explicitly calling connect() lets the driver
 * create a fresh topology on the next request after a failed attempt, so a
 * transient outage never poisons the warm serverless instance.
 */
export async function ensureDatabaseConnection(): Promise<MongoClient> {
  const client = getMongoClient();

  await client.connect();
  return client;
}

/**
 * Returns the database in MONGODB_URI, or "greenbasket" when the
 * connection string does not include a database name. This matches the
 * database name resolution used by the Express backend so both auth
 * servers share the same Better Auth collections.
 */
export function getDb(): Db {
  if (!global.__greenbasketDb) {
    const mongodbUri = readRequiredEnv("MONGODB_URI");
    global.__greenbasketDb = getMongoClient().db(resolveDatabaseName(mongodbUri));
  }

  return global.__greenbasketDb;
}
