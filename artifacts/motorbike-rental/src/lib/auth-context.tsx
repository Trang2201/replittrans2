import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

export interface AuthUser {
  id_taikhoan: number;
  ten_tai_khoan: string;
  vai_tro: "khach" | "nhanvien" | "admin";
  id_khach?: number;
  id_nhanvien?: number;
  ten?: string;
  sdt?: string;
  email?: string | null;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (token: string) => void;
  logout: () => void;
  isAuthenticated: boolean;
  isStaff: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");

async function fetchMe(token: string): Promise<AuthUser | null> {
  try {
    const res = await fetch(`${BASE}/api/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(localStorage.getItem("token"));
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(!!localStorage.getItem("token"));
  const [, setLocation] = useLocation();

  const loadUser = useCallback(async (t: string) => {
    setIsLoading(true);
    const me = await fetchMe(t);
    if (!me) {
      localStorage.removeItem("token");
      setToken(null);
      setUser(null);
    } else {
      setUser(me);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    if (token) {
      loadUser(token);
    } else {
      setUser(null);
      setIsLoading(false);
    }
  }, [token, loadUser]);

  const login = (newToken: string) => {
    localStorage.setItem("token", newToken);
    setIsLoading(true);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
    setUser(null);
    setLocation("/dang-nhap");
  };

  const value: AuthContextType = {
    user,
    isLoading,
    login,
    logout,
    isAuthenticated: !!user,
    isStaff: user?.vai_tro === "nhanvien",
    isAdmin: user?.vai_tro === "admin",
  };

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
