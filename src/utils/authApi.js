import {
  clearStoredToken,
  getStoredToken,
  requestJson,
  setStoredToken,
} from "./apiClient";

export async function loginUser({ email, password }) {
  const data = await requestJson("/api/auth/login", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ email, password }),
  });
  if (data.token) {
    setStoredToken(data.token);
  }
  return data.user;
}

export async function registerUser({ name, email, password }) {
  const data = await requestJson("/api/auth/register", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ name, email, password }),
  });
  if (data.token) {
    setStoredToken(data.token);
  }
  return {
    user: data.user,
    recoveryCode: data.recoveryCode || "",
  };
}

export async function fetchCurrentUser() {
  if (!getStoredToken()) {
    return null;
  }
  const data = await requestJson("/api/auth/me");
  return data.user || null;
}

export async function changePassword({ currentPassword, newPassword }) {
  await requestJson("/api/auth/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

export async function updateProfile({ name, phone, branch }) {
  const data = await requestJson("/api/auth/profile", {
    method: "PUT",
    body: JSON.stringify({ name, phone, branch }),
  });
  if (data.token) {
    setStoredToken(data.token);
  }
  return data.user;
}

export async function regenerateRecoveryCode() {
  const data = await requestJson("/api/auth/recovery-code", {
    method: "POST",
  });
  return data.recoveryCode || "";
}

export async function resetPasswordWithCode({
  email,
  recoveryCode,
  newPassword,
}) {
  const data = await requestJson("/api/auth/reset-password", {
    method: "POST",
    skipAuth: true,
    body: JSON.stringify({ email, recoveryCode, newPassword }),
  });
  if (data.token) {
    setStoredToken(data.token);
  }
  return {
    user: data.user,
    recoveryCode: data.recoveryCode || "",
  };
}

export function logoutUser() {
  clearStoredToken();
}
