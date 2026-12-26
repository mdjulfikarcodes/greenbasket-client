import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { ensureDatabaseConnection } from "../src/lib/db.ts";

// Regression coverage for the production login 500: when the MongoDB driver's
// first connection attempt fails, the cached MongoClient's topology is closed
// and lazy auto-connect on that same client keeps throwing
// MongoTopologyClosedError for every later request. ensureDatabaseConnection()
// explicitly calls connect() each time so the driver can build a fresh
// topology and recover.

const originalClient = globalThis.__greenbasketMongoClient;
const originalDb = globalThis.__greenbasketDb;

function restoreGlobals() {
  globalThis.__greenbasketMongoClient = originalClient;
  globalThis.__greenbasketDb = originalDb;
}

test("ensureDatabaseConnection explicitly connects the shared client", async () => {
  let connectCalls = 0;
  const fakeClient = {
    async connect() {
      connectCalls += 1;
      return fakeClient;
    },
  };

  globalThis.__greenbasketMongoClient = fakeClient;

  try {
    assert.equal(await ensureDatabaseConnection(), fakeClient);
    assert.equal(await ensureDatabaseConnection(), fakeClient);
    assert.equal(connectCalls, 2);
  } finally {
    restoreGlobals();
  }
});

test("a failed connection attempt is not cached as a poisoned client", async () => {
  let connectCalls = 0;
  const fakeClient = {
    async connect() {
      connectCalls += 1;

      if (connectCalls === 1) {
        throw new Error("MongoServerSelectionError: Server selection timed out");
      }

      return fakeClient;
    },
  };

  globalThis.__greenbasketMongoClient = fakeClient;

  try {
    await assert.rejects(
      ensureDatabaseConnection(),
      /Server selection timed out/
    );
    assert.equal(await ensureDatabaseConnection(), fakeClient);
    assert.equal(connectCalls, 2);
  } finally {
    restoreGlobals();
  }
});

test("auth adapter and session hook ensure the DB connection before operations", () => {
  const authSource = readFileSync(
    new URL("../src/lib/auth.ts", import.meta.url),
    "utf8"
  );
  const dbSource = readFileSync(
    new URL("../src/lib/db.ts", import.meta.url),
    "utf8"
  );

  assert.match(dbSource, /export async function ensureDatabaseConnection/);
  assert.match(dbSource, /await client\.connect\(\)/);
  assert.match(authSource, /await ensureDatabaseConnection\(\)/);
  assert.match(authSource, /new Proxy\(adapter/);
  assert.match(authSource, /MONGO_ADAPTER_DB_METHODS/);

  for (const method of [
    "create",
    "findOne",
    "findMany",
    "count",
    "update",
    "updateMany",
    "delete",
    "deleteMany",
    "consumeOne",
    "incrementOne",
    "transaction",
  ]) {
    assert.match(
      authSource,
      new RegExp(`"${method}"`),
      `adapter wrapper must cover ${method}`
    );
  }
});
