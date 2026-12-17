import { ExtensionStorage } from "@bacons/apple-targets";
import { apiBase, appGroup, sessionKeys } from "@/src/config";

function storage() {
  return new ExtensionStorage(appGroup);
}

export function readToken(): string | null {
  try {
    const token = storage().get(sessionKeys.token);
    if (!token) return null;
    storage().set(sessionKeys.apiBase, apiBase);
    return token;
  } catch {
    return null;
  }
}

export function writeToken(token: string) {
  const box = storage();
  box.set(sessionKeys.token, token);
  box.set(sessionKeys.apiBase, apiBase);
}

export function clearToken() {
  const box = storage();
  box.remove(sessionKeys.token);
  box.remove(sessionKeys.apiBase);
}
