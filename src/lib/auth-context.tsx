import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { loginUser as apiLogin, fetchUserById, changePassword as apiChangePassword } from "./api";
import type { User } from "../types";

interface AuthContextValue {
  currentUser: User | null;
  isAuthenticated: boolean;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  changePassword: (oldPw: string, newPw: string) => Promise<boolean>;
  /** Refresh currentUser from backend (e.g. after profile update) */
  refreshUser: () => Promise<void>;
}

const STORAGE_KEY = "visilean_user";

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // On mount: try to restore session from localStorage
  useEffect(() => {
    const savedId = localStorage.getItem(STORAGE_KEY);
    if (!savedId) {
      // No saved session — resolve asynchronously to avoid synchronous setState in effect
      Promise.resolve().then(() => setLoading(false));
      return;
    }
    fetchUserById(savedId)
      .then((user) => {
        if (user) {
          setCurrentUser(user);
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
      })
      .catch(() => {
        localStorage.removeItem(STORAGE_KEY);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const user = await apiLogin(email, password);
    if (user) {
      localStorage.setItem(STORAGE_KEY, user.id);
      setCurrentUser(user);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(STORAGE_KEY);
    setCurrentUser(null);
  }, []);

  const changePassword = useCallback(
    async (oldPw: string, newPw: string): Promise<boolean> => {
      if (!currentUser) return false;
      return apiChangePassword(currentUser.id, oldPw, newPw);
    },
    [currentUser]
  );

  const refreshUser = useCallback(async () => {
    if (!currentUser) return;
    const user = await fetchUserById(currentUser.id);
    if (user) setCurrentUser(user);
  }, [currentUser]);

  const isAuthenticated = currentUser !== null;

  return (
    <AuthContext.Provider
      value={{ currentUser, isAuthenticated, loading, login, logout, changePassword, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

/**
 * Use in protected pages where currentUser is guaranteed non-null.
 * Returns the same context but with `currentUser: User` (not nullable).
 */
export function useAuthUser(): AuthContextValue & { currentUser: User } {
  const ctx = useAuth();
  if (!ctx.currentUser) throw new Error("useAuthUser called outside of authenticated context");
  return ctx as AuthContextValue & { currentUser: User };
}
