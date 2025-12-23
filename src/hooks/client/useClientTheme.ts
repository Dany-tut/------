/**
 * Хук для управления темой в клиентской части
 * Изолирован от админской части
 */

import { useState, useEffect } from 'react';
import type { ClientTheme } from '@/utils/themes/clientTheme';

export function useClientTheme() {
  const [theme, setTheme] = useState<ClientTheme>(() => {
    if (typeof window === 'undefined') return 'light';
    
    const savedTheme = localStorage.getItem('client_theme') as ClientTheme | null;
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
    
    return 'light';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('client_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return { theme, setTheme, toggleTheme };
}







