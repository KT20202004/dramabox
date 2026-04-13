"use client";

import { createContext, useContext, useEffect, useState } from 'react';

type SettingsContextType = {
  autoUnlock: boolean;
  setAutoUnlock: (value: boolean) => void;
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [autoUnlock, setAutoUnlockState] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('autoUnlock');
    if (saved) {
      const parsed = JSON.parse(saved); setTimeout(() => setAutoUnlockState(parsed), 0);
    }
  }, []);

  const setAutoUnlock = (value: boolean) => {
    setAutoUnlockState(value);
    localStorage.setItem('autoUnlock', JSON.stringify(value));
  };

  return (
    <SettingsContext.Provider value={{ autoUnlock, setAutoUnlock }}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
};
