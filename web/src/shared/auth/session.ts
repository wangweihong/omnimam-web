export interface StoredAuthSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  remember: boolean;
}

const storageKey = "omnimam-auth-session";

export function readAuthSession(): StoredAuthSession | null {
  if (typeof window === "undefined") return null;
  for (const storage of [window.sessionStorage, window.localStorage]) {
    const raw = storage.getItem(storageKey);
    if (!raw) continue;
    try {
      const value = JSON.parse(raw) as Partial<StoredAuthSession>;
      if (typeof value.accessToken === "string" && typeof value.refreshToken === "string") {
        return {
          accessToken: value.accessToken,
          refreshToken: value.refreshToken,
          expiresIn: typeof value.expiresIn === "number" ? value.expiresIn : 0,
          remember: storage === window.localStorage
        };
      }
    } catch {
      storage.removeItem(storageKey);
    }
  }
  return null;
}

export function getAccessToken() {
  return readAuthSession()?.accessToken ?? null;
}

export function storeAuthSession(session: StoredAuthSession) {
  if (typeof window === "undefined") return;
  const target = session.remember ? window.localStorage : window.sessionStorage;
  const other = session.remember ? window.sessionStorage : window.localStorage;
  other.removeItem(storageKey);
  target.setItem(storageKey, JSON.stringify(session));
}

export function clearAuthSession() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(storageKey);
  window.sessionStorage.removeItem(storageKey);
}

export { storageKey as authSessionStorageKey };
