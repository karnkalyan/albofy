import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, User, Eye, EyeOff, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { authenticateUser } from '../data/mockStore';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
import Toast from '../components/Toast';

export default function AdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!username || !password) {
      setToast({ message: "Please fill in all fields.", type: "error" });
      return;
    }

    setLoading(true);

    try {
      const user = await authenticateUser(username, password);
      
      localStorage.setItem('photobook_auth', JSON.stringify({
        role: user.role,
        id: user.id,
        name: user.name,
        vendorData: user.vendorData || null
      }));

      setToast({ message: `Welcome back, ${user.name}!`, type: "success" });

      setTimeout(() => {
        if (user.role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate('/vendor/dashboard');
        }
      }, 800);
    } catch (error) {
      setToast({ message: error.message || "Invalid username or password.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`flex flex-col items-center justify-between min-h-screen relative overflow-hidden px-4 py-8 transition-colors duration-500 font-['Poppins'] ${
      isLight ? 'bg-[#fcfdfd]' : 'bg-[#0f1115]'
    }`}>
      {/* Minimalist Background Ambience */}
      <div className={`absolute top-1/4 left-1/3 w-[400px] h-[400px] rounded-full blur-[160px] pointer-events-none animate-pulse-slow ${isLight ? 'bg-emerald-100/60' : 'bg-emerald-500/10'}`} />
      <div className={`absolute bottom-1/4 right-1/3 w-[300px] h-[300px] rounded-full blur-[140px] pointer-events-none animate-pulse-slow ${isLight ? 'bg-teal-100/50' : 'bg-teal-500/10'}`} style={{ animationDelay: '2s' }} />
      
      {/* Top Bar Logo */}
      <div className="w-full max-w-7xl mx-auto flex justify-between items-center z-10">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}
        >
          <img src="/logo.png" alt="Albofy" className="h-8 w-auto object-contain" />
        </motion.div>
        <motion.div 
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-4"
        >
          <ThemeToggle />
          <button 
            onClick={() => navigate('/')} 
            className={`text-[13px] font-medium px-4 py-2 rounded-full border transition-all ${
              isLight ? 'text-gray-600 bg-white border-gray-200 hover:shadow-sm hover:border-emerald-200' : 'text-slate-300 bg-white/5 border-white/10 hover:bg-white/10'
            }`}
          >
            Back to Home
          </button>
        </motion.div>
      </div>

      {/* Login Card */}
      <motion.div 
        initial={{ opacity: 0, y: 30, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-sm my-auto z-10"
      >
        <div className={`rounded-3xl p-8 shadow-2xl relative flex flex-col backdrop-blur-3xl border transition-colors duration-500 ${
          isLight 
            ? 'bg-white/80 border-white/60 shadow-emerald-900/5' 
            : 'bg-zinc-900/40 border-white/10 shadow-black/60'
        }`}>
          
          <div className="mb-8 text-center space-y-2">
            <div className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center mb-6 shadow-sm border ${
              isLight ? 'bg-gradient-to-tr from-white to-gray-50 border-gray-100' : 'bg-gradient-to-tr from-zinc-800 to-zinc-900 border-white/5'
            }`}>
              <Lock className={`w-5 h-5 ${isLight ? 'text-emerald-500' : 'text-emerald-400'}`} />
            </div>
            <h2 className={`text-2xl font-semibold tracking-tight ${isLight ? 'text-gray-900' : 'text-white'}`}>
              Welcome Back
            </h2>
            <p className={`text-[13px] font-light ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
              Enter your credentials to access your portal.
            </p>
          </div>

          <form onSubmit={handleLogin} className="w-full space-y-4">
            {/* Username Input */}
            <div className="space-y-1.5">
              <label className={`text-[11px] font-medium tracking-wide block ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Username</label>
              <div className="relative group">
                <User className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${isLight ? 'text-gray-400 group-focus-within:text-emerald-500' : 'text-slate-500 group-focus-within:text-emerald-400'}`} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter your username"
                  className={`w-full pl-11 pr-4 py-3.5 rounded-2xl text-[14px] font-light focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all shadow-sm border ${
                    isLight 
                      ? 'bg-gray-50/50 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-emerald-400 focus:bg-white' 
                      : 'bg-black/20 border-white/10 text-white placeholder:text-slate-500 focus:border-emerald-500/50 focus:bg-black/40'
                  }`}
                  disabled={loading}
                />
              </div>
            </div>

            {/* Password Input */}
            <div className="space-y-1.5">
              <label className={`text-[11px] font-medium tracking-wide block ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Password</label>
              <div className="relative group">
                <Lock className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 transition-colors ${isLight ? 'text-gray-400 group-focus-within:text-emerald-500' : 'text-slate-500 group-focus-within:text-emerald-400'}`} />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className={`w-full pl-11 pr-12 py-3.5 rounded-2xl text-[14px] font-light focus:outline-none focus:ring-1 focus:ring-emerald-500/50 transition-all shadow-sm border ${
                    isLight 
                      ? 'bg-gray-50/50 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-emerald-400 focus:bg-white' 
                      : 'bg-black/20 border-white/10 text-white placeholder:text-slate-500 focus:border-emerald-500/50 focus:bg-black/40'
                  }`}
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-xl transition-colors ${isLight ? 'text-gray-400 hover:text-gray-600 hover:bg-gray-100' : 'text-slate-500 hover:text-slate-300 hover:bg-white/5'}`}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Login Button */}
            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.99 }}
              type="submit"
              disabled={loading}
              className={`w-full mt-6 py-4 rounded-2xl text-[14px] font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 ${
                isLight 
                  ? 'bg-gray-900 hover:bg-gray-800 text-white shadow-lg shadow-gray-900/10' 
                  : 'bg-white hover:bg-gray-100 text-black shadow-lg shadow-white/10'
              }`}
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Authenticating...</span>
                </>
              ) : (
                <>Sign In <ChevronRight className="w-4 h-4" /></>
              )}
            </motion.button>
          </form>
        </div>
      </motion.div>

      {/* Footer */}
      <footer className={`w-full text-center text-[11px] font-light z-10 mt-8 ${isLight ? 'text-gray-400' : 'text-slate-600'}`}>
        &copy; {new Date().getFullYear()} Albofy. Minimalist Portal.
      </footer>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
