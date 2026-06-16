import React, { createContext, useContext, useState, useEffect } from 'react';

export interface User {
  id: number;
  email: string;
  full_name: string;
  created_at: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => void;
  seedDemo: () => Promise<{ success: boolean; message: string }>;
  apiFetch: (endpoint: string, options?: RequestInit) => Promise<any>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const API_BASE = "http://127.0.0.1:8000/api";

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  // Sync token changes
  useEffect(() => {
    if (token) {
      localStorage.setItem('token', token);
      fetchCurrentUser(token);
    } else {
      localStorage.removeItem('token');
      setUser(null);
      setLoading(false);
    }
  }, [token]);

  const fetchCurrentUser = async (authToken: string) => {
    try {
      const response = await fetch(`${API_BASE}/auth/me`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setUser(data);
      } else {
        // Token might have expired
        setToken(null);
      }
    } catch (e) {
      console.error("Failed to load user profile:", e);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      if (response.ok) {
        const data = await response.json();
        setToken(data.access_token);
        return true;
      }
      return false;
    } catch (e) {
      console.error("Login request error:", e);
      return false;
    }
  };

  const register = async (name: string, email: string, password: string): Promise<boolean> => {
    try {
      const response = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: name, email, password })
      });
      return response.ok;
    } catch (e) {
      console.error("Register request error:", e);
      return false;
    }
  };

  const logout = () => {
    setToken(null);
  };

  const seedDemo = async (): Promise<{ success: boolean; message: string }> => {
    try {
      const response = await fetch(`${API_BASE}/seed-demo`, {
        method: 'POST'
      });
      const data = await response.json();
      if (response.ok) {
        // Automatically login the seeded demo account
        const logRes = await login(data.demo_user.email, data.demo_user.password);
        if (logRes) {
          return { success: true, message: data.message };
        }
      }
      return { success: false, message: data.detail || "Seeding failed" };
    } catch (e) {
      console.error("Demo seeding error:", e);
      return { success: false, message: "Could not establish database seed connection" };
    }
  };

  // Wrapper for authenticated fetch calls
  const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    const headers = {
      ...(options.headers || {}),
    } as Record<string, string>;

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers
    });

    if (response.status === 401) {
      setToken(null); // log out if unauthorized
      throw new Error("Unauthorized session expired");
    }

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.detail || `Request failed with code ${response.status}`);
    }

    return response.json();
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, seedDemo, apiFetch }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
};
