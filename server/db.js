import { MongoClient } from "mongodb";

let client = null;
let database = null;
let indexReady = false;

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
  if (!indexReady) {
    await collection.createIndex({ id: 1 }, { unique: true });
    indexReady = true;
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
    indexReady = false;
  }
}
