import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getStoredToken, onUnauthorized, setStoredToken } from "@/api/client";
import { fetchMe } from "@/api/auth";
import type { User } from "@/types";

const USER_KEY = "taskflow-user";

interface AuthState {
  user: User | null;
  token: string | null;
  status: "loading" | "authenticated" | "unauthenticated";
}

interface AuthContextValue extends AuthState {
  signIn: (token: string, user: User) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [state, setState] = useState<AuthState>(() => {
    const token = getStoredToken();
    const user = readStoredUser();
    return {
      token,
      user,
      status: token && user ? "loading" : "unauthenticated",
    };
  });

  const signOut = useCallback(() => {
    setStoredToken(null);
    localStorage.removeItem(USER_KEY);
    // Wipe the query cache so the next sign-in doesn't see the previous
    // user's projects/tasks. The cache lives above AuthProvider and is
    // user-agnostic by design; clearing it here is the boundary.
    qc.clear();
    setState({ token: null, user: null, status: "unauthenticated" });
  }, [qc]);

  const signIn = useCallback(
    (token: string, user: User) => {
      setStoredToken(token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      qc.clear();
      setState({ token, user, status: "authenticated" });
    },
    [qc]
  );

  useEffect(() => {
    if (state.status !== "loading") return;
    let cancelled = false;
    fetchMe()
      .then((user) => {
        if (cancelled) return;
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        setState((prev) => ({ ...prev, user, status: "authenticated" }));
      })
      .catch(() => {
        if (cancelled) return;
        signOut();
      });
    return () => {
      cancelled = true;
    };
  }, [state.status, signOut]);

  useEffect(() => onUnauthorized(signOut), [signOut]);

  const value = useMemo<AuthContextValue>(
    () => ({ ...state, signIn, signOut }),
    [state, signIn, signOut]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
