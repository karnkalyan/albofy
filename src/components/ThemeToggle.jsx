import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      onClick={toggleTheme}
      className={`relative p-2 rounded-xl transition-all duration-300 group ${
        theme === 'dark'
          ? 'bg-slate-800 hover:bg-slate-700 text-amber-400 border border-white/5'
          : 'bg-gray-200 hover:bg-gray-300 text-slate-700 border border-gray-300'
      } ${className}`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? (
        <Sun className="w-4 h-4 transition-transform group-hover:rotate-45 duration-300" />
      ) : (
        <Moon className="w-4 h-4 transition-transform group-hover:-rotate-12 duration-300" />
      )}
    </button>
  );
}
