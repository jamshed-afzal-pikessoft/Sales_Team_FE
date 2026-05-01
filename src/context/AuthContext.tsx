import React, { createContext, useContext, useEffect, useState } from 'react';
import { AppUser } from '../types';

interface User {
  id: string;
  email?: string;
  user_metadata?: { full_name?: string; avatar_url?: string };
}

interface AuthContextType {
  user: User | null;
  appUser: AppUser | null;
  loading: boolean;
  signOut: () => Promise<void>;
  setSession: (token: string, user: User, appUser: AppUser | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSession = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }
      
      try {
        const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/auth/me`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
          setAppUser(data.appUser);
        } else {
          localStorage.removeItem('token');
        }
      } catch (err) {
        console.error('Session fetch error', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchSession();
  }, []);

  const setSession = (token: string, newUser: User, newAppUser: AppUser | null) => {
    localStorage.setItem('token', token);
    setUser(newUser);
    setAppUser(newAppUser);
  };

  const signOut = async () => {
    localStorage.removeItem('token');
    setUser(null);
    setAppUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, appUser, loading, signOut, setSession }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
