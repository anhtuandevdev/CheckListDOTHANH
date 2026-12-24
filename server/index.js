import "dotenv/config";
import crypto from "node:crypto";
import cors from "cors";
import express from "express";
import {
  generateRecoveryCode,
  hashPassword,
  hashSecret,
  normalizeEmail,
  normalizeRecoveryCode,
  requireAuth,
  signAuthToken,
  verifyPassword,
  verifySecret,
} from "./auth.js";
import {
  getCustomersCollection,
  getUsersCollection,
  pingDatabase,
} from "./db.js";

const app = express();
const port = Number(process.env.PORT) || 4000;

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function stripInternalFields(doc) {
  if (!doc) {
    return null;
  }
  const { _id, userId, ...rest } = doc;
  return rest;
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

function sanitizeCustomerPayload(raw, userId, forcedId) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const { _id, userId: _ignoredUserId, ...rest } = raw;
  const id = forcedId || (rest.id ? String(rest.id) : "");
  const name = typeof rest.name === "string" ? rest.name.trim() : "";
  if (!id || !name) {
    return null;
  }
  return {
    ...rest,
    id,
    userId,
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

app.post("/api/auth/register", async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!name) {
      res.status(400).json({ error: "Vui lòng nhập họ tên." });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Email không đúng định dạng." });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: "Mật khẩu phải có ít nhất 6 ký tự." });
      return;
    }

    const users = await getUsersCollection();
    const existing = await users.findOne({ email });
    if (existing) {
      res.status(409).json({ error: "Email này đã được đăng ký." });
      return;
    }

    const totalUsersBefore = await users.countDocuments({});
    const recoveryCode = generateRecoveryCode();
    const newUser = {
      id: `u-${crypto.randomUUID()}`,
      name,
      email,
      passwordHash: hashPassword(password),
      recoveryCodeHash: hashSecret(recoveryCode),
      createdAt: new Date().toISOString(),
    };

    await users.insertOne(newUser);

    if (totalUsersBefore === 0) {
      const customers = await getCustomersCollection();
      await customers.updateMany(
        { userId: { $exists: false } },
        { $set: { userId: newUser.id } }
      );
    }

    const publicUser = toPublicUser(newUser);
    const token = signAuthToken(publicUser);
    res.status(201).json({ token, user: publicUser, recoveryCode });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
      res.status(400).json({ error: "Vui lòng nhập đầy đủ email và mật khẩu." });
      return;
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ email });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: "Email hoặc mật khẩu không đúng." });
      return;
    }

    const publicUser = toPublicUser(user);
    const token = signAuthToken(publicUser);
    res.json({ token, user: publicUser });
  } catch (error) {
    next(error);
  }
});

app.get("/api/auth/me", requireAuth, async (req, res, next) => {
  try {
    const users = await getUsersCollection();
    const user = await users.findOne({ id: req.user.id });
    if (!user) {
      res.status(401).json({ error: "Tài khoản không còn tồn tại." });
      return;
    }
    res.json({ user: toPublicUser(user) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/change-password", requireAuth, async (req, res, next) => {
  try {
    const currentPassword =
      typeof req.body?.currentPassword === "string"
        ? req.body.currentPassword
        : "";
    const newPassword =
      typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!currentPassword || !newPassword) {
      res
        .status(400)
        .json({ error: "Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới." });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự." });
      return;
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ id: req.user.id });
    if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
      res.status(400).json({ error: "Mật khẩu hiện tại không đúng." });
      return;
    }

    await users.updateOne(
      { id: user.id },
      { $set: { passwordHash: hashPassword(newPassword) } }
    );
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/recovery-code", requireAuth, async (req, res, next) => {
  try {
    const recoveryCode = generateRecoveryCode();
    const users = await getUsersCollection();
    await users.updateOne(
      { id: req.user.id },
      { $set: { recoveryCodeHash: hashSecret(recoveryCode) } }
    );
    res.json({ recoveryCode });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/reset-password", async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const recoveryCode = normalizeRecoveryCode(req.body?.recoveryCode);
    const newPassword =
      typeof req.body?.newPassword === "string" ? req.body.newPassword : "";

    if (!email || !recoveryCode || !newPassword) {
      res.status(400).json({
        error: "Vui lòng nhập đầy đủ email, mã khôi phục và mật khẩu mới.",
      });
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({ error: "Mật khẩu mới phải có ít nhất 6 ký tự." });
      return;
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ email });
    if (
      !user ||
      !user.recoveryCodeHash ||
      !verifySecret(recoveryCode, user.recoveryCodeHash)
    ) {
      res.status(400).json({ error: "Email hoặc mã khôi phục không đúng." });
      return;
    }

    const nextRecoveryCode = generateRecoveryCode();
    await users.updateOne(
      { id: user.id },
      {
        $set: {
          passwordHash: hashPassword(newPassword),
          recoveryCodeHash: hashSecret(nextRecoveryCode),
        },
      }
    );

    const publicUser = toPublicUser(user);
    const token = signAuthToken(publicUser);
    res.json({
      token,
      user: publicUser,
      recoveryCode: nextRecoveryCode,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/customers", requireAuth, async (req, res, next) => {
  try {
    const collection = await getCustomersCollection();
    const docs = await collection
      .find({ userId: req.user.id })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();
    res.json({ customers: docs.map(stripInternalFields) });
  } catch (error) {
    next(error);
  }
});

app.post("/api/customers", requireAuth, async (req, res, next) => {
  try {
    const payload = sanitizeCustomerPayload(req.body, req.user.id);
    if (!payload) {
      res.status(400).json({ error: "Dữ liệu khách hàng không hợp lệ." });
      return;
    }
    const collection = await getCustomersCollection();
    await collection.replaceOne(
      { id: payload.id, userId: req.user.id },
      payload,
      { upsert: true }
    );
    res.status(201).json({ customer: stripInternalFields(payload) });
  } catch (error) {
    next(error);
  }
});

app.put("/api/customers/:id", requireAuth, async (req, res, next) => {
  try {
    const payload = sanitizeCustomerPayload(req.body, req.user.id, req.params.id);
    if (!payload) {
      res.status(400).json({ error: "Dữ liệu cập nhật không hợp lệ." });
      return;
    }
    const collection = await getCustomersCollection();
    await collection.replaceOne(
      { id: payload.id, userId: req.user.id },
      payload,
      { upsert: true }
    );
    res.json({ customer: stripInternalFields(payload) });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/customers/:id", requireAuth, async (req, res, next) => {
  try {
    const collection = await getCustomersCollection();
    await collection.deleteOne({ id: req.params.id, userId: req.user.id });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/customers/import", requireAuth, async (req, res, next) => {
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
      .map((item) => sanitizeCustomerPayload(item, req.user.id))
      .filter(Boolean);

    const collection = await getCustomersCollection();
    await collection.deleteMany({ userId: req.user.id });
    if (sanitized.length > 0) {
      await collection.insertMany(sanitized);
    }
    res.json({ customers: sanitized.map(stripInternalFields) });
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
