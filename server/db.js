import { MongoClient } from "mongodb";

let client = null;
let database = null;
let customersIndexReady = false;
let usersIndexReady = false;

export async function getDatabase() {
  if (database) {
    return database;
  }

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("Thiếu biến môi trường MONGODB_URI trong file .env");
  }

  const dbName = process.env.MONGODB_DB || "dothanh_checklist";
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  database = client.db(dbName);
  return database;
}

export async function getCustomersCollection() {
  const db = await getDatabase();
  const collection = db.collection("customers");
  if (!customersIndexReady) {
    const indexes = await collection.indexes();
    const legacyIdIndex = indexes.find((idx) => idx.name === "id_1");
    if (legacyIdIndex) {
      await collection.dropIndex("id_1");
    }
    await collection.createIndex({ userId: 1, id: 1 }, { unique: true });
    await collection.createIndex({ userId: 1, updatedAt: -1 });
    await collection.createIndex({ "sharedWith.userId": 1 });
    customersIndexReady = true;
  }
  return collection;
}

export async function getUsersCollection() {
  const db = await getDatabase();
  const collection = db.collection("users");
  if (!usersIndexReady) {
    await collection.createIndex({ email: 1 }, { unique: true });
    await collection.createIndex({ id: 1 }, { unique: true });
    usersIndexReady = true;
  }
  return collection;
}

export async function pingDatabase() {
  const db = await getDatabase();
  await db.command({ ping: 1 });
  return db.databaseName;
}

export async function closeDatabase() {
  if (client) {
    await client.close();
    client = null;
    database = null;
    customersIndexReady = false;
    usersIndexReady = false;
  }
}
