import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';

const SAVED_KEY = 'jmj_saved_items';

const SavedContext = createContext({
  savedProducts: [],
  savedDesigns: [],
  isProductSaved: () => false,
  isDesignSaved: () => false,
  toggleProductSaved: async () => {},
  toggleDesignSaved: async () => {},
});

export function SavedProvider({ children }) {
  const [savedProducts, setSavedProducts] = useState([]);
  const [savedDesigns, setSavedDesigns] = useState([]);

  useEffect(() => {
    AsyncStorage.getItem(SAVED_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          setSavedProducts(Array.isArray(parsed.products) ? parsed.products : []);
          setSavedDesigns(Array.isArray(parsed.designs) ? parsed.designs : []);
        }
      })
      .catch(() => {});
  }, []);

  const persist = async (products, designs) => {
    await AsyncStorage.setItem(SAVED_KEY, JSON.stringify({ products, designs }));
  };

  const toggleProductSaved = async (id) => {
    const numId = Number(id);
    const next = savedProducts.includes(numId)
      ? savedProducts.filter((x) => x !== numId)
      : [...savedProducts, numId];
    setSavedProducts(next);
    await persist(next, savedDesigns);
  };

  const toggleDesignSaved = async (id) => {
    const numId = Number(id);
    const next = savedDesigns.includes(numId)
      ? savedDesigns.filter((x) => x !== numId)
      : [...savedDesigns, numId];
    setSavedDesigns(next);
    await persist(savedProducts, next);
  };

  return (
    <SavedContext.Provider
      value={{
        savedProducts,
        savedDesigns,
        isProductSaved: (id) => savedProducts.includes(Number(id)),
        isDesignSaved: (id) => savedDesigns.includes(Number(id)),
        toggleProductSaved,
        toggleDesignSaved,
      }}
    >
      {children}
    </SavedContext.Provider>
  );
}

export function useSaved() {
  return useContext(SavedContext);
}
