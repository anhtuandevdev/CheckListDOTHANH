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
  return data.user;
}

export async function fetchCurrentUser() {
  if (!getStoredToken()) {
    return null;
  }
  const data = await requestJson("/api/auth/me");
  return data.user || null;
}

export function logoutUser() {
  clearStoredToken();
}
