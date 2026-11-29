import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, UserRole, LoginCredentials } from '../types/auth';
import { authApi } from '../services/api/authApi';

interface AuthContextType {
  user: User | null;
  token: string | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  logout: () => void;
  updateUserSession: (updatedUser: User, updatedToken?: string) => void;
  quickLoginAs: (role: UserRole) => Promise<User>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    // Check saved session
    const savedToken = localStorage.getItem('SANNIDHI _token');
    const savedUser = localStorage.getItem('SANNIDHI _user');

    if (savedToken && savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
        setToken(savedToken);
      } catch (err) {
        localStorage.removeItem('SANNIDHI _token');
        localStorage.removeItem('SANNIDHI _user');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (credentials: LoginCredentials): Promise<User> => {
    setIsLoading(true);
    try {
      const result = await authApi.login(credentials);
      setUser(result.user);
      setToken(result.token);
      localStorage.setItem('SANNIDHI _token', result.token);
      localStorage.setItem('SANNIDHI _user', JSON.stringify(result.user));
      return result.user;
    } finally {
      setIsLoading(false);
    }
  };

  const updateUserSession = (updatedUser: User, updatedToken?: string) => {
    setUser(updatedUser);
    localStorage.setItem('SANNIDHI _user', JSON.stringify(updatedUser));
    if (updatedToken) {
      setToken(updatedToken);
      localStorage.setItem('SANNIDHI _token', updatedToken);
    }
  };

  const quickLoginAs = async (role: UserRole): Promise<User> => {
    let credentials: LoginCredentials = { username: 'admin', password: 'password123' };
    if (role === 'faculty') {
      credentials = { username: 'CSD0001', password: 'faculty123' };
    } else if (role === 'student') {
      credentials = { username: '24A31A4401', password: 'pragati2026' };
    }
    return await login(credentials);
  };

  const logout = () => {
    authApi.logout();
    setUser(null);
    setToken(null);
    localStorage.removeItem('SANNIDHI _token');
    localStorage.removeItem('SANNIDHI _user');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role || null,
        isAuthenticated: !!user && !!token,
        isLoading,
        login,
        logout,
        updateUserSession,
        quickLoginAs,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
