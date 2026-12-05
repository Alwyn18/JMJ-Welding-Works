import AsyncStorage from '@react-native-async-storage/async-storage';
import axios from 'axios';
import { Platform } from 'react-native';

export const STORAGE_KEYS = {
  ACCESS_TOKEN: 'jmj_staff_access_token',
  REFRESH_TOKEN: 'jmj_staff_refresh_token',
  USER: 'jmj_staff_user',
  LANGUAGE: 'jmj_staff_lang',
  API_BASE_URL: 'jmj_staff_api_base_url',
};

export function getDefaultApiBaseUrl() {
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8081';
  }
  return 'http://localhost:8081';
}

let currentBaseUrl = getDefaultApiBaseUrl();

export const api = axios.create({
  baseURL: currentBaseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export async function initApiBaseUrl() {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEYS.API_BASE_URL);
    if (saved && saved.trim()) {
      currentBaseUrl = saved.trim().replace(/\/+$/, '');
      api.defaults.baseURL = currentBaseUrl;
    }
  } catch {
    // fallback to default
  }
  return currentBaseUrl;
}

export async function setApiBaseUrl(url) {
  const cleaned = (url || '').trim().replace(/\/+$/, '') || getDefaultApiBaseUrl();
  currentBaseUrl = cleaned;
  api.defaults.baseURL = cleaned;
  await AsyncStorage.setItem(STORAGE_KEYS.API_BASE_URL, cleaned);
  return cleaned;
}

export function getApiBaseUrl() {
  return currentBaseUrl;
}

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem(STORAGE_KEYS.ACCESS_TOKEN);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

let refreshPromise = null;

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/api/auth/login') &&
      !originalRequest.url?.includes('/api/auth/refresh')
    ) {
      originalRequest._retry = true;
      try {
        if (!refreshPromise) {
          refreshPromise = (async () => {
            const refreshToken = await AsyncStorage.getItem(STORAGE_KEYS.REFRESH_TOKEN);
            if (!refreshToken) return null;
            const res = await axios.post(`${currentBaseUrl}/api/auth/refresh`, { refreshToken });
            const data = res.data?.data;
            if (data?.accessToken) {
              await AsyncStorage.setItem(STORAGE_KEYS.ACCESS_TOKEN, data.accessToken);
              if (data.refreshToken) {
                await AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, data.refreshToken);
              }
              if (data.user) {
                await AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(data.user));
              }
              return data.accessToken;
            }
            return null;
          })().finally(() => {
            refreshPromise = null;
          });
        }
        const newAccess = await refreshPromise;
        if (newAccess) {
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return api(originalRequest);
        }
      } catch {
        // Refresh failed; caller handles 401
      }
    }
    return Promise.reject(error);
  }
);

export function extractError(error, fallback = 'Something went wrong') {
  const data = error?.response?.data;
  if (data?.data && typeof data.data === 'object') {
    const firstMsg = Object.values(data.data)[0];
    if (firstMsg) return String(firstMsg);
  }
  if (data?.message) return data.message;
  if (error?.message) return error.message;
  return fallback;
}
