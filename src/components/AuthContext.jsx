import React, { createContext, useContext, useEffect, useState } from "react";
import { authenticateUser, ROLE_HOME_PATH } from "../auth/auth";

const SESSION_STORAGE_KEY = "drishti_auth_session";

function readStoredSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      typeof parsed.id === "string" &&
      typeof parsed.role === "string" &&
      ROLE_HOME_PATH[parsed.role]
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredSession(user) {
  try {
    if (user) {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStoredSession());

  useEffect(() => {
    writeStoredSession(user);
  }, [user]);

  function login(identifier, password) {
    const result = authenticateUser(identifier, password);
    if (result.ok) {
      setUser(result.user);
    }
    return result;
  }

  function logout() {
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an AuthProvider");
  }
  return ctx;
}
