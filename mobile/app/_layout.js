import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { AuthProvider } from '../src/context/AuthContext';
import { LanguageProvider } from '../src/context/LanguageContext';
import { SavedProvider } from '../src/context/SavedContext';
import { ThemeProvider, useAppTheme } from '../src/context/ThemeContext';

function ThemedStack() {
  const { isDark, palette } = useAppTheme();

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} backgroundColor={palette.bg} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: palette.bg },
          headerTintColor: palette.text,
          headerTitleStyle: { fontWeight: '700', fontSize: 17 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: palette.bg },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="register" options={{ headerShown: false }} />
        <Stack.Screen name="product/[id]" options={{ title: 'Fabrication Spec' }} />
        <Stack.Screen name="design/[id]" options={{ title: 'Design Showcase' }} />
        <Stack.Screen name="enquiry/new" options={{ title: 'Custom Quote Request' }} />
        <Stack.Screen name="enquiry/[id]" options={{ title: 'Enquiry Details' }} />
        <Stack.Screen name="quotation/new" options={{ title: 'Quotation Builder' }} />
        <Stack.Screen name="quotation/[id]" options={{ title: 'Quotation Review' }} />
        <Stack.Screen name="order/[id]" options={{ title: 'Project Timeline' }} />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const id = 'jmj-no-focus-outline';
      if (!document.getElementById(id)) {
        const style = document.createElement('style');
        style.id = id;
        style.textContent =
          'html, body, #root { max-width: 100%; overflow-x: hidden; transition: background-color 0.25s ease; } input, textarea, select { outline: none !important; box-shadow: none !important; } input:focus, textarea:focus, select:focus, input:focus-visible, textarea:focus-visible { outline: none !important; box-shadow: none !important; }';
        document.head.appendChild(style);
      }
    }
  }, []);
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <SavedProvider>
            <ThemedStack />
          </SavedProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
