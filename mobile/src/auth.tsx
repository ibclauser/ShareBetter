import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { ApiError, api } from "@/src/api";
import { clearToken, readToken, writeToken } from "@/src/session";
import type { Category, PairPayload, Profile } from "@/src/types";

type SessionValue = {
  ready: boolean;
  token: string | null;
  profile: Profile | null;
  partner: Profile | null;
  categories: Category[];
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, displayName: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);

  const applyPair = useCallback((payload: PairPayload) => {
    setProfile(payload.viewer);
    setPartner(payload.partner);
    setCategories(payload.categories);
  }, []);

  const refresh = useCallback(async () => {
    const current = token ?? readToken();
    if (!current) {
      setToken(null);
      setProfile(null);
      setPartner(null);
      setCategories([]);
      return;
    }
    try {
      const payload = await api<PairPayload>("/api/pair", { token: current });
      setToken(current);
      writeToken(current);
      applyPair(payload);
    } catch (error) {
      if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
        clearToken();
        setToken(null);
        setProfile(null);
        setPartner(null);
        setCategories([]);
        return;
      }
      throw error;
    }
  }, [applyPair, token]);

  useEffect(() => {
    const stored = readToken();
    setToken(stored);
    if (!stored) {
      setReady(true);
      return;
    }
    api<PairPayload>("/api/pair", { token: stored })
      .then((payload) => {
        writeToken(stored);
        applyPair(payload);
      })
      .catch((error: unknown) => {
        if (error instanceof ApiError && (error.status === 401 || error.status === 403)) {
          clearToken();
          setToken(null);
        }
      })
      .finally(() => setReady(true));
  }, [applyPair]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await api<{ token: string }>("/api/auth/mobile", {
        body: { email, password },
      });
      writeToken(result.token);
      setToken(result.token);
      const payload = await api<PairPayload>("/api/pair", { token: result.token });
      applyPair(payload);
    },
    [applyPair],
  );

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      const result = await api<{ token: string }>("/api/auth/mobile", {
        body: { email, password, displayName, mode: "signup" },
      });
      writeToken(result.token);
      setToken(result.token);
      const payload = await api<PairPayload>("/api/pair", { token: result.token });
      applyPair(payload);
    },
    [applyPair],
  );

  const signOut = useCallback(async () => {
    const current = token;
    clearToken();
    setToken(null);
    setProfile(null);
    setPartner(null);
    setCategories([]);
    if (current) {
      await api("/api/auth/mobile", { method: "DELETE", token: current }).catch(() => undefined);
    }
  }, [token]);

  const value = useMemo(
    () => ({
      ready,
      token,
      profile,
      partner,
      categories,
      refresh,
      signIn,
      signUp,
      signOut,
    }),
    [ready, token, profile, partner, categories, refresh, signIn, signUp, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const value = useContext(SessionContext);
  if (!value) throw new Error("useSession must be used inside SessionProvider");
  return value;
}
