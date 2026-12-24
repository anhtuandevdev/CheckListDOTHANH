import "dotenv/config";
import cors from "cors";
import express from "express";
import { getCustomersCollection, pingDatabase } from "./db.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function stripMongoId(doc) {
  if (!doc) {
    return null;
  }
  const { _id, ...rest } = doc;
  return rest;
}

function sanitizeCustomerPayload(raw, forcedId) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const { _id, ...rest } = raw;
  const id = forcedId || (rest.id ? String(rest.id) : "");
  const name = typeof rest.name === "string" ? rest.name.trim() : "";
  if (!id || !name) {
    return null;
  }
  return {
    ...rest,
    id,
    name,
    updatedAt: rest.updatedAt || new Date().toISOString(),
  };
}

app.get("/api/health", async (_req, res, next) => {
  try {
    const dbName = await pingDatabase();
    res.json({ ok: true, database: dbName });
  } catch (error) {
    next(error);
  }
});

app.get("/api/customers", async (_req, res, next) => {
  try {
    const collection = await getCustomersCollection();
    const docs = await collection
      .find({})
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();
    res.json({ customers: docs.map(stripMongoId) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/customers", async (req, res, next) => {
  try {
    const payload = sanitizeCustomerPayload(req.body);
    if (!payload) {
      res.status(400).json({ error: "Dữ liệu khách hàng không hợp lệ." });
      return;
    }
    const collection = await getCustomersCollection();
    await collection.replaceOne({ id: payload.id }, payload, { upsert: true });
    res.status(201).json({ customer: payload });
  } catch (error) {
    next(error);
  }
});

app.put("/api/customers/:id", async (req, res, next) => {
  try {
    const payload = sanitizeCustomerPayload(req.body, req.params.id);
    if (!payload) {
      res.status(400).json({ error: "Dữ liệu cập nhật không hợp lệ." });
      return;
    }
    const collection = await getCustomersCollection();
    await collection.replaceOne({ id: payload.id }, payload, { upsert: true });
    res.json({ customer: payload });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/customers/:id", async (req, res, next) => {
  try {
    const collection = await getCustomersCollection();
    await collection.deleteOne({ id: req.params.id });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/customers/import", async (req, res, next) => {
  try {
    const rawList = Array.isArray(req.body)
      ? req.body
      : Array.isArray(req.body?.customers)
      ? req.body.customers
      : null;

    if (!rawList) {
      res.status(400).json({ error: "Danh sách nhập vào không hợp lệ." });
      return;
    }

    const sanitized = rawList
      .map((item) => sanitizeCustomerPayload(item))
      .filter(Boolean);

    const collection = await getCustomersCollection();
    await collection.deleteMany({});
    if (sanitized.length > 0) {
      await collection.insertMany(sanitized);
    }
    res.json({ customers: sanitized });
  } catch (error) {
    next(error);
  }
});

app.use((error, _req, res, _next) => {
  res.status(500).json({
    error: error?.message || "Lỗi kết nối máy chủ MongoDB.",
  });
});

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
