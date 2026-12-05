import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, initApiBaseUrl, STORAGE_KEYS } from '../api/client';

const AuthContext = createContext({
  user: null,
  ready: false,
  isAuthenticated: false,
  isOwner: false,
  isWorker: false,
  isCustomer: false,
  login: async () => {},
  register: async () => {},
  refreshProfile: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      await initApiBaseUrl();
      try {
        const [token, savedUser] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN),
          AsyncStorage.getItem(STORAGE_KEYS.USER),
        ]);
        if (token && savedUser) {
          const parsed = JSON.parse(savedUser);
          if ((parsed?.roles || []).includes('ROLE_CUSTOMER')) {
            setUser(parsed);
          } else {
            await AsyncStorage.multiRemove([
              STORAGE_KEYS.ACCESS_TOKEN,
              STORAGE_KEYS.REFRESH_TOKEN,
              STORAGE_KEYS.USER,
            ]);
          }
        }
      } catch {
        // ignore corrupted storage
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const persistAuth = async (authData) => {
    await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, authData.accessToken);
    if (authData.refreshToken) {
      await AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, authData.refreshToken);
    }
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(authData.user));
    setUser(authData.user);
    return authData.user;
  };

  const login = async (mobileNumber, password) => {
    const res = await api.post('/api/auth/login', { mobileNumber, password, portal: 'CUSTOMER' });
    const data = res.data.data;
    if (!(data?.user?.roles || []).includes('ROLE_CUSTOMER')) {
      throw new Error('Use the JMJ Workshop Staff app for owner or worker accounts.');
    }
    return persistAuth(data);
  };

  const register = async (payload) => {
    const res = await api.post('/api/auth/register', payload);
    return persistAuth(res.data.data);
  };

  const refreshProfile = async () => {
    const res = await api.get('/api/auth/me');
    const freshUser = res.data.data;
    await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(freshUser));
    setUser(freshUser);
    return freshUser;
  };

  const logout = async () => {
    await AsyncStorage.multiRemove([
      STORAGE_KEYS.ACCESS_TOKEN,
      STORAGE_KEYS.REFRESH_TOKEN,
      STORAGE_KEYS.USER,
    ]);
    setUser(null);
  };

  const roles = user?.roles || [];
  const isOwner = false;
  const isWorker = false;
  const isCustomer = roles.includes('ROLE_CUSTOMER');

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        isAuthenticated: Boolean(user),
        isOwner,
        isWorker,
        isCustomer,
        login,
        register,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
