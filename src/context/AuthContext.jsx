// src/context/AuthContext.jsx - Staff session state (/api/auth/me on boot, login, and presence-aware logout)
import { createContext, useContext, useState, useEffect } from 'react';
import { authService } from '../services/authService';
import { socket } from '../services/socket';
import { unsubscribeBackgroundPush } from '../utils/browserNotifications';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Silent authentication check on initial load
  useEffect(() => {
    const checkAuthStatus = async () => {
      try {
        const data = await authService.getMe();
        setUser(data.user);
      } catch (err) {
        setUser(null); // Cookie is missing, invalid, or expired
        // Only revoke PushManager when auth is explicitly rejected (401/403), never on transient offline blips
        const status = err?.response?.status;
        if (status === 401 || status === 403) {
          unsubscribeBackgroundPush(false).catch(() => {});
        }
      } finally {
        setLoading(false);
      }
    };

    checkAuthStatus();
  }, []);

  const login = async (identifier, password) => {
    const data = await authService.login(identifier, password);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      // Unsubscribe Web Push BEFORE clearing auth cookie so backend removes this device immediately
      const pushEndpoint = await unsubscribeBackgroundPush(true).catch(
        () => null
      );
      if (user?._id && socket?.connected) {
        socket.emit('leave_user', { userId: user._id });
      }
      await authService.logout(pushEndpoint);
    } finally {
      setUser(null); // Clear local state regardless of API failure
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        login,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};