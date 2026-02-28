import React, { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../utils/api';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  bio: string;
  interests: string[];
  experience_level: string;
  profile_photo: string | null;
  is_verified: boolean;
  followers_count: number;
  following_count: number;
  sessions_hosted: number;
  sessions_attended: number;
  rating: number;
  reviews_count: number;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, name: string, role: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (data: Partial<User>) => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  async function loadUser() {
    try {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        await api.setToken(token);
        const userData = await api.get('/auth/me');
        setUser(userData);
      }
    } catch {
      await api.setToken(null);
    } finally {
      setLoading(false);
    }
  }

  async function login(email: string, password: string) {
    const data = await api.post('/auth/login', { email, password });
    await api.setToken(data.token);
    setUser(data.user);
  }

  async function signup(email: string, password: string, name: string, role: string) {
    const data = await api.post('/auth/signup', { email, password, name, role });
    await api.setToken(data.token);
    setUser(data.user);
  }

  async function logout() {
    await api.setToken(null);
    setUser(null);
  }

  async function updateUser(data: Partial<User>) {
    const updated = await api.put('/auth/profile', data);
    setUser(updated);
  }

  async function refreshUser() {
    const userData = await api.get('/auth/me');
    setUser(userData);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, signup, logout, updateUser, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
