import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, initApiBaseUrl, STORAGE_KEYS } from '../api/client';

const AuthContext = createContext({
  user: null,
  ready: false,
  isAuthenticated: false,
  isOwner: false,
  isWorker: false,
  login: async () => {},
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
          const roles = parsed?.roles || [];
          if (roles.includes('ROLE_OWNER') || roles.includes('ROLE_WORKER')) {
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

  const login = async (mobileNumber, password, portal = 'WORKER') => {
    const cleanPortal = portal === 'OWNER' ? 'OWNER' : 'WORKER';
    const res = await api.post('/api/auth/login', {
      mobileNumber,
      password,
      portal: cleanPortal,
    });
    const data = res.data.data;
    const roles = data?.user?.roles || [];
    if (cleanPortal === 'OWNER' && !roles.includes('ROLE_OWNER')) {
      throw new Error('Access denied: Only workshop owner accounts can enter the Owner portal.');
    }
    if (cleanPortal === 'WORKER' && !roles.includes('ROLE_WORKER')) {
      throw new Error('Use a registered worker batch account for the Worker portal.');
    }
    return persistAuth(data);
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
  const isOwner = roles.includes('ROLE_OWNER');
  const isWorker = !isOwner && roles.includes('ROLE_WORKER');

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        isAuthenticated: Boolean(user),
        isOwner,
        isWorker,
        login,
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
