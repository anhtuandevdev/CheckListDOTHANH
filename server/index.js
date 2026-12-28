import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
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
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(currentDir, "..", "dist");
const indexHtmlPath = path.join(distDir, "index.html");

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function getCustomerAccessRole(doc, currentUserId) {
  if (!doc) {
    return null;
  }
  if (doc.userId === currentUserId) {
    return "owner";
  }
  const sharedEntry = Array.isArray(doc.sharedWith)
    ? doc.sharedWith.find((item) => item.userId === currentUserId)
    : null;
  if (!sharedEntry) {
    return null;
  }
  return sharedEntry.permission === "edit" ? "edit" : "view";
}

function formatCustomerForUser(doc, currentUserId) {
  if (!doc) {
    return null;
  }
  const { _id, userId, ...rest } = doc;
  return {
    ...rest,
    ownerName: doc.ownerName || "",
    ownerEmail: doc.ownerEmail || "",
    sharedWith: Array.isArray(doc.sharedWith) ? doc.sharedWith : [],
    accessRole: getCustomerAccessRole(doc, currentUserId) || "owner",
  };
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    branch: user.branch || "",
  };
}

function sanitizeCustomerFields(raw, forcedId) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const {
    _id,
    userId: _ignoredUserId,
    sharedWith: _ignoredSharedWith,
    ownerName: _ignoredOwnerName,
    ownerEmail: _ignoredOwnerEmail,
    accessRole: _ignoredAccessRole,
    ...rest
  } = raw;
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

async function findEditableTarget(collection, customerId, currentUser) {
  const candidates = await collection
    .find({
      id: customerId,
      $or: [{ userId: currentUser.id }, { "sharedWith.userId": currentUser.id }],
    })
    .toArray();

  if (candidates.length === 0) {
    return { existing: null, role: "owner" };
  }

  const sharedDoc = candidates.find((doc) => doc.userId !== currentUser.id);
  const ownedDoc = candidates.find((doc) => doc.userId === currentUser.id);
  const existing = ownedDoc || sharedDoc;
  return {
    existing,
    role: getCustomerAccessRole(existing, currentUser.id),
  };
}

async function upsertAccessibleCustomer(req, res, forcedId) {
  const fields = sanitizeCustomerFields(req.body, forcedId);
  if (!fields) {
    res.status(400).json({ error: "Dữ liệu khách hàng không hợp lệ." });
    return null;
  }

  const collection = await getCustomersCollection();
  const preferredShared =
    req.body?.accessRole === "edit" || req.body?.accessRole === "view";

  const candidates = await collection
    .find({
      id: fields.id,
      $or: [{ userId: req.user.id }, { "sharedWith.userId": req.user.id }],
    })
    .toArray();

  let target = null;
  if (candidates.length > 0) {
    const owned = candidates.find((doc) => doc.userId === req.user.id);
    const shared = candidates.find((doc) => doc.userId !== req.user.id);
    target = preferredShared && shared ? shared : owned || shared;
  }

  if (target) {
    const role = getCustomerAccessRole(target, req.user.id);
    if (role !== "owner" && role !== "edit") {
      res.status(403).json({
        error: "Bạn chỉ có quyền xem khách hàng được chia sẻ này.",
      });
      return null;
    }

    const updatedDoc = {
      ...fields,
      userId: target.userId,
      ownerName: target.ownerName || req.user.name,
      ownerEmail: target.ownerEmail || req.user.email,
      sharedWith: Array.isArray(target.sharedWith) ? target.sharedWith : [],
    };
    await collection.replaceOne(
      { id: updatedDoc.id, userId: target.userId },
      updatedDoc
    );
    return formatCustomerForUser(updatedDoc, req.user.id);
  }

  const newDoc = {
    ...fields,
    userId: req.user.id,
    ownerName: req.user.name,
    ownerEmail: req.user.email,
    sharedWith: [],
  };
  await collection.insertOne(newDoc);
  return formatCustomerForUser(newDoc, req.user.id);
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
        {
          $set: {
            userId: newUser.id,
            ownerName: newUser.name,
            ownerEmail: newUser.email,
            sharedWith: [],
          },
        }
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

app.put("/api/auth/profile", requireAuth, async (req, res, next) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const phone =
      typeof req.body?.phone === "string" ? req.body.phone.trim() : "";
    const branch =
      typeof req.body?.branch === "string" ? req.body.branch.trim() : "";

    if (!name) {
      res.status(400).json({ error: "Vui lòng nhập họ và tên." });
      return;
    }

    const users = await getUsersCollection();
    const user = await users.findOne({ id: req.user.id });
    if (!user) {
      res.status(401).json({ error: "Tài khoản không còn tồn tại." });
      return;
    }

    const updatedUser = {
      ...user,
      name,
      phone,
      branch,
      updatedAt: new Date().toISOString(),
    };
    await users.updateOne(
      { id: user.id },
      { $set: { name, phone, branch, updatedAt: updatedUser.updatedAt } }
    );

    const publicUser = toPublicUser(updatedUser);
    const token = signAuthToken(publicUser);
    res.json({ user: publicUser, token });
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
      .find({
        $or: [{ userId: req.user.id }, { "sharedWith.userId": req.user.id }],
      })
      .sort({ updatedAt: -1, createdAt: -1 })
      .toArray();
    res.json({
      customers: docs.map((doc) => formatCustomerForUser(doc, req.user.id)),
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/customers", requireAuth, async (req, res, next) => {
  try {
    const saved = await upsertAccessibleCustomer(req, res);
    if (!saved) {
      return;
    }
    res.status(201).json({ customer: saved });
  } catch (error) {
    next(error);
  }
});

app.put("/api/customers/:id", requireAuth, async (req, res, next) => {
  try {
    const saved = await upsertAccessibleCustomer(req, res, req.params.id);
    if (!saved) {
      return;
    }
    res.json({ customer: saved });
  } catch (error) {
    next(error);
  }
});

app.delete("/api/customers/:id", requireAuth, async (req, res, next) => {
  try {
    const collection = await getCustomersCollection();
    const { existing, role } = await findEditableTarget(
      collection,
      req.params.id,
      req.user
    );
    if (existing && role !== "owner") {
      res.status(403).json({
        error: "Chỉ người tạo hồ sơ mới có quyền xóa khách hàng.",
      });
      return;
    }
    await collection.deleteOne({ id: req.params.id, userId: req.user.id });
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

app.post("/api/customers/:id/share", requireAuth, async (req, res, next) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const permission = req.body?.permission === "edit" ? "edit" : "view";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: "Vui lòng nhập email đồng nghiệp hợp lệ." });
      return;
    }
    if (email === normalizeEmail(req.user.email)) {
      res.status(400).json({
        error: "Không thể chia sẻ hồ sơ cho chính tài khoản của bạn.",
      });
      return;
    }

    const collection = await getCustomersCollection();
    const customer = await collection.findOne({
      id: req.params.id,
      userId: req.user.id,
    });
    if (!customer) {
      res.status(404).json({
        error: "Không tìm thấy khách hàng hoặc bạn không phải người tạo hồ sơ.",
      });
      return;
    }

    const users = await getUsersCollection();
    const member = await users.findOne({ email });
    if (!member) {
      res.status(404).json({
        error: "Chưa có tài khoản đồng nghiệp nào đăng ký bằng email này.",
      });
      return;
    }

    const existingList = Array.isArray(customer.sharedWith)
      ? customer.sharedWith.filter((item) => item.userId !== member.id)
      : [];
    const nextSharedWith = [
      ...existingList,
      {
        userId: member.id,
        name: member.name,
        email: member.email,
        permission,
        sharedAt: new Date().toISOString(),
      },
    ];

    const updated = {
      ...customer,
      sharedWith: nextSharedWith,
      updatedAt: new Date().toISOString(),
    };
    await collection.replaceOne(
      { id: customer.id, userId: req.user.id },
      updated
    );

    res.json({ customer: formatCustomerForUser(updated, req.user.id) });
  } catch (error) {
    next(error);
  }
});

app.delete(
  "/api/customers/:id/share/:memberId",
  requireAuth,
  async (req, res, next) => {
    try {
      const collection = await getCustomersCollection();
      const customer = await collection.findOne({
        id: req.params.id,
        userId: req.user.id,
      });
      if (!customer) {
        res.status(404).json({
          error: "Không tìm thấy khách hàng hoặc bạn không phải người tạo hồ sơ.",
        });
        return;
      }

      const nextSharedWith = Array.isArray(customer.sharedWith)
        ? customer.sharedWith.filter((item) => item.userId !== req.params.memberId)
        : [];
      const updated = {
        ...customer,
        sharedWith: nextSharedWith,
        updatedAt: new Date().toISOString(),
      };
      await collection.replaceOne(
        { id: customer.id, userId: req.user.id },
        updated
      );

      res.json({ customer: formatCustomerForUser(updated, req.user.id) });
    } catch (error) {
      next(error);
    }
  }
);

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
      .map((item) => sanitizeCustomerFields(item))
      .filter(Boolean)
      .map((item) => ({
        ...item,
        userId: req.user.id,
        ownerName: req.user.name,
        ownerEmail: req.user.email,
        sharedWith: [],
      }));

    const collection = await getCustomersCollection();
    await collection.deleteMany({ userId: req.user.id });
    if (sanitized.length > 0) {
      await collection.insertMany(sanitized);
    }
    res.json({
      customers: sanitized.map((doc) => formatCustomerForUser(doc, req.user.id)),
    });
  } catch (error) {
    next(error);
  }
});

if (fs.existsSync(indexHtmlPath)) {
  app.use(express.static(distDir));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) {
      next();
      return;
    }
    res.sendFile(indexHtmlPath);
  });
}

app.use((error, _req, res, _next) => {
  res.status(500).json({
    error: error?.message || "Lỗi kết nối máy chủ MongoDB.",
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Server listening on http://0.0.0.0:${port}`);
});
