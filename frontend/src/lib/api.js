export const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8080/api";

export async function apiRequest(path, { method = "GET", token = "", body, isFormData = false } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isFormData) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.error || "请求失败");
  }
  return data;
}

export async function refreshProfile(token) {
  const data = await apiRequest("/me", { token });
  return {
    username: data.username || "",
    nickname: data.nickname || data.username || "",
    avatarDataURL: data.avatar_data_url || "",
  };
}
