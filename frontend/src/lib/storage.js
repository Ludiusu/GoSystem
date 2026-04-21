export function safeStorageGet(key) {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    return "";
  }
}

export function safeStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}

export function safeStorageRemove(key) {
  try {
    localStorage.removeItem(key);
  } catch {}
}

export function clearAuthStorage() {
  safeStorageRemove("token");
  safeStorageRemove("username");
  safeStorageRemove("nickname");
  safeStorageRemove("avatar_data_url");
}

export function writeProfileToStorage(profile) {
  safeStorageSet("username", profile.username || "");
  safeStorageSet("nickname", profile.nickname || profile.username || "");
  safeStorageSet("avatar_data_url", profile.avatarDataURL || "");
}
