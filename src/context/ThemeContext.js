import React, { createContext, useContext, useState, useMemo } from 'react';
import { COLORS, SHADOWS } from '../constants/theme';

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDark, setIsDark] = useState(true);

  const theme = useMemo(() => ({
    colors: isDark ? COLORS.dark : COLORS.light,
    shadows: isDark ? SHADOWS.dark : SHADOWS.light,
    isDark,
  }), [isDark]);

  const toggleTheme = () => setIsDark(prev => !prev);

  return (
    <ThemeContext.Provider value={{ theme, isDark, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
