import React, { useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Info } from 'lucide-react';

export default function Toast({ message, type = 'info', onClose, duration = 4000 }) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose();
    }, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  const styles = {
    success: {
      bg: 'bg-emerald-950/80 border-emerald-500/30 text-emerald-200',
      icon: <CheckCircle className="w-5 h-5 text-emerald-400" />,
      glow: 'shadow-emerald-900/20'
    },
    error: {
      bg: 'bg-rose-950/80 border-rose-500/30 text-rose-200',
      icon: <AlertCircle className="w-5 h-5 text-rose-400" />,
      glow: 'shadow-rose-900/20'
    },
    info: {
      bg: 'bg-blue-950/80 border-blue-500/30 text-blue-200',
      icon: <Info className="w-5 h-5 text-blue-400" />,
      glow: 'shadow-blue-900/20'
    }
  }[type] || styles.info;

  return (
    <div className={`fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl border backdrop-blur-md shadow-lg animate-float transition-all duration-300 ${styles.bg} ${styles.glow}`}>
      {styles.icon}
      <span className="text-sm font-medium pr-2">{message}</span>
      <button 
        onClick={onClose} 
        className="p-1 rounded-lg hover:bg-white/10 transition-colors"
        aria-label="Close notification"
      >
        <X className="w-4 h-4 opacity-70 hover:opacity-100" />
      </button>
    </div>
  );
}
