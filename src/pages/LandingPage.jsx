import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, ShieldAlert, Sparkles, BookOpen, Image, CheckCircle, X, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAlbum, getAlbums, getPackages, registerVendor } from '../data/mockStore';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
import Toast from '../components/Toast';
import AlbumBook from '../components/AlbumBook';

export default function LandingPage() {
  const [pincode, setPincode] = useState('');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [packages, setPackages] = useState([]);
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [demoAlbum, setDemoAlbum] = useState(null);

  const [isRegistering, setIsRegistering] = useState(false);
  const [regForm, setRegForm] = useState({
    name: '', username: '', password: '', address: '', contactPhone: '', promotionalText: ''
  });

  const navigate = useNavigate();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  const [text, setText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [loopNum, setLoopNum] = useState(0);
  const [typingSpeed, setTypingSpeed] = useState(150);
  const tagWords = ["Scan.", "Watch.", "Feel."];

  useEffect(() => {
    document.documentElement.style.scrollBehavior = 'smooth';
    getPackages().then(pkgs => {
      setPackages(pkgs.filter(p => p.isActive));
    }).catch(err => console.error(err));

    getAlbums().then(async (albs) => {
      if (albs && albs.length > 0) {
        let selectedDemo = albs.find(a => a.pincode === 'WEE001') || albs[0];
        const fullAlbum = await getAlbum(selectedDemo.pincode);
        if (fullAlbum) {
          setDemoAlbum(fullAlbum);
        }
      }
    }).catch(err => console.error("Error loading demo album:", err));

    return () => {
      document.documentElement.style.scrollBehavior = 'auto';
    };
  }, []);

  useEffect(() => {
    const handleType = () => {
      const i = loopNum % tagWords.length;
      const fullText = tagWords[i];

      setText(isDeleting ? fullText.substring(0, text.length - 1) : fullText.substring(0, text.length + 1));
      setTypingSpeed(isDeleting ? 50 : 150);

      if (!isDeleting && text === fullText) {
        setTimeout(() => setIsDeleting(true), 1500);
      } else if (isDeleting && text === '') {
        setIsDeleting(false);
        setLoopNum(loopNum + 1);
      }
    };

    const timer = setTimeout(handleType, typingSpeed);
    return () => clearTimeout(timer);
  }, [text, isDeleting, loopNum, typingSpeed, tagWords]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (pincode.length < 6) return setToast({ message: "Pincode must be at least 6 characters.", type: "error" });
    setLoading(true);
    try {
      const album = await getAlbum(pincode);
      if (album) navigate(`/album/${pincode}`);
      else setToast({ message: "Invalid Pincode. Please try again or ask your photographer.", type: "error" });
    } catch {
      setToast({ message: "Network error occurred.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (!selectedPackage) return setToast({ message: "Please select a package first.", type: "error" });
    setLoading(true);
    try {
      await registerVendor({
        ...regForm,
        packageId: selectedPackage.packageId,
        themeColor: '#10b981',
        logoUrl: ''
      });
      setToast({ message: "Registration successful! Your account is pending admin verification.", type: "success" });
      setIsRegistering(false);
      setRegForm({ name: '', username: '', password: '', address: '', contactPhone: '', promotionalText: '' });
      setSelectedPackage(null);
    } catch (err) {
      setToast({ message: err.message || "Registration failed.", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`flex flex-col min-h-screen relative overflow-hidden transition-colors duration-500 font-['Poppins'] ${isLight ? 'bg-[#fcfdfd]' : 'bg-[#0f1115]'
      }`}>

      {/* Delicate Background Gradients */}
      <div className={`absolute top-0 left-1/4 w-[600px] h-[600px] rounded-full blur-[160px] pointer-events-none animate-pulse-slow ${isLight ? 'bg-emerald-100/60' : 'bg-emerald-500/10'}`} />
      <div className={`absolute top-1/2 right-0 w-[500px] h-[500px] rounded-full blur-[150px] pointer-events-none animate-pulse-slow ${isLight ? 'bg-teal-100/50' : 'bg-teal-500/10'}`} style={{ animationDelay: '2s' }} />

      {/* ─── Header ─── */}
      <header className={`w-full z-50 sticky top-0 backdrop-blur-2xl transition-all duration-500 ${isLight ? 'bg-white/70 border-b border-gray-100/50' : 'bg-black/40 border-b border-white/5'
        }`}>
        <div className="max-w-7xl mx-auto px-6 py-5 flex justify-between items-center">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-2 cursor-pointer" onClick={() => window.scrollTo(0, 0)}
          >
            <img src="/logo.png" alt="Albofy" className="h-[5rem] w-auto object-contain" />
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-6"
          >
            <nav className={`hidden md:flex items-center gap-8 text-[13px] font-medium tracking-wide ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
              <a href="#features" className={`hover:${isLight ? 'text-emerald-600' : 'text-emerald-400'} transition-colors`}>Features</a>
              <a href="#pricing" className={`hover:${isLight ? 'text-emerald-600' : 'text-emerald-400'} transition-colors`}>Pricing</a>
            </nav>
            <div className="flex items-center gap-3 border-l pl-6 border-gray-200/20">
              <ThemeToggle />
              <button onClick={() => navigate('/admin/login')}
                className={`text-[13px] font-semibold px-5 py-2 rounded-full border transition-all ${isLight
                    ? 'text-gray-700 bg-white border-gray-200 shadow-sm hover:shadow-md hover:border-emerald-200'
                    : 'text-white bg-white/5 border-white/10 hover:bg-white/10'
                  }`}>
                Login
              </button>
            </div>
          </motion.div>
        </div>
      </header>

      {/* ─── Hero Section ─── */}
      <section className="relative w-full max-w-7xl mx-auto px-6 min-h-[calc(100vh-100px)] py-12 flex flex-col lg:flex-row items-center justify-between gap-16 z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 space-y-8 text-center lg:text-left max-w-2xl"
        >
          <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-[11px] font-semibold tracking-widest uppercase ${isLight ? 'bg-emerald-50/50 text-emerald-600 border-emerald-100' : 'bg-emerald-500/5 text-emerald-400 border-emerald-500/10'
            }`}>
            <Sparkles className="w-3.5 h-3.5" /> A New Era of Digital Delivery
          </div>

          <h1 className={`text-5xl md:text-6xl lg:text-7xl font-semibold tracking-tight leading-[1.1] ${isLight ? 'text-gray-900' : 'text-white'}`}>
            Deliver Memories <br />
            <span className="font-['Pacifico'] font-normal text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-teal-400 drop-shadow-sm pb-4 inline-block">
              Beautifully
            </span>
          </h1>
          
          <div className={`text-xl md:text-2xl font-semibold tracking-widest uppercase ${isLight ? 'text-emerald-600' : 'text-emerald-400'} h-8 flex items-center justify-center lg:justify-start`}>
            {text}<span className="animate-pulse">_</span>
          </div>

          <p className={`text-lg md:text-xl font-light leading-relaxed ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
            Experience the elegance of physical photo albums merged with the limitless potential of digital. Secure, fluid, and brilliantly designed.
          </p>
        </motion.div>

        {/* Minimalist PIN Entry Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-md"
        >
          <div className={`rounded-3xl p-10 relative flex flex-col items-center backdrop-blur-3xl border transition-all duration-500 ${isLight
              ? 'bg-white/60 border-white/50 shadow-2xl shadow-emerald-900/5'
              : 'bg-zinc-900/30 border-white/10 shadow-2xl shadow-black/60'
            }`}>
            <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-sm border ${isLight ? 'bg-gradient-to-tr from-white to-gray-50 border-gray-100' : 'bg-gradient-to-tr from-zinc-800 to-zinc-900 border-white/5'
              }`}>
              <KeyRound className={`w-7 h-7 ${isLight ? 'text-emerald-500' : 'text-emerald-400'}`} />
            </div>

            <div className="mb-8 text-center space-y-2">
              <h2 className={`text-2xl font-semibold tracking-tight ${isLight ? 'text-gray-800' : 'text-white'}`}>View Your Album</h2>
              <p className={`text-[13px] font-light ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
                Enter the 6-character code provided by your photographer.
              </p>
            </div>

            <form onSubmit={handleVerify} className="w-full space-y-5">
              <input type="text" maxLength={7} value={pincode} onChange={(e) => setPincode(e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase())}
                placeholder="••••••"
                className={`w-full py-5 text-center text-3xl font-medium tracking-[0.4em] rounded-2xl shadow-inner focus:ring-1 focus:ring-emerald-500/30 transition-all outline-none border ${isLight
                    ? 'bg-gray-50/50 border-gray-200/60 text-emerald-600 focus:bg-white placeholder:text-gray-300'
                    : 'bg-black/20 border-white/5 text-emerald-400 focus:bg-black/40 placeholder:text-slate-700'
                  }`} disabled={loading}
              />
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                type="submit" disabled={loading || pincode.length < 6}
                className={`w-full py-4 rounded-2xl text-[14px] font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${isLight
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20'
                    : 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-500/20'
                  }`}>
                {loading ? 'Verifying...' : 'Unlock Memories'} <ChevronRight className="w-4 h-4" />
              </motion.button>
            </form>
          </div>
        </motion.div>
      </section>

      {/* ─── Services Section ─── */}
      <section id="features" className={`w-full py-32 z-10 transition-colors duration-500 ${isLight ? 'bg-white' : 'bg-black/20'}`}>
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <h2 className={`text-3xl md:text-4xl font-semibold tracking-tight ${isLight ? 'text-gray-900' : 'text-white'}`}>Crafted for Professionals</h2>
            <p className={`mt-4 text-[15px] font-light max-w-xl mx-auto ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>We've meticulously designed every aspect to elevate your brand.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <FeatureCard icon={BookOpen} title="Immersive 3D Experience" desc="A lifelike page-turning engine that replicates the tactile joy of physical photo books." isLight={isLight} delay={0.1} />
            <FeatureCard icon={ShieldAlert} title="Secure & Private" desc="Bank-grade encryption and PIN protection ensure your clients' memories remain strictly theirs." isLight={isLight} delay={0.2} />
            <FeatureCard icon={Image} title="Uncompressed Quality" desc="Deliver full-resolution imagery without sacrificing load times or visual fidelity." isLight={isLight} delay={0.3} />
          </div>
        </div>
      </section>

      {/* ─── Packages Section ─── */}
      <section id="pricing" className="w-full py-32 z-10 relative">
        <div className="max-w-7xl mx-auto px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-20"
          >
            <h2 className={`text-3xl md:text-4xl font-semibold tracking-tight ${isLight ? 'text-gray-900' : 'text-white'}`}>Transparent Plans</h2>
            <p className={`mt-4 text-[15px] font-light max-w-xl mx-auto ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Simple, predictable pricing to scale alongside your studio.</p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {packages.map((pkg, idx) => (
              <motion.div
                key={pkg.packageId}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1 }}
                className={`rounded-3xl p-10 flex flex-col relative group transition-all duration-500 border ${isLight
                    ? 'bg-white border-gray-100 hover:border-emerald-200 shadow-xl shadow-gray-200/30 hover:shadow-2xl hover:shadow-emerald-900/5'
                    : 'bg-zinc-900/30 backdrop-blur-xl border-white/5 hover:border-emerald-500/30 hover:bg-zinc-900/50'
                  }`}
              >
                <h3 className={`text-xl font-semibold tracking-tight relative z-10 ${isLight ? 'text-gray-800' : 'text-slate-200'}`}>{pkg.name}</h3>
                <div className="mt-6 mb-8 flex items-baseline text-4xl font-semibold text-emerald-500 tracking-tight relative z-10">
                  {pkg.price}
                </div>
                <ul className={`space-y-4 flex-grow text-[14px] font-light relative z-10 ${isLight ? 'text-gray-600' : 'text-slate-400'}`}>
                  <li className="flex items-center gap-3"><CheckCircle className="w-4 h-4 text-emerald-500 opacity-80 flex-shrink-0" /> {pkg.maxPagesPerAlbum} pages / album</li>
                  <li className="flex items-center gap-3"><CheckCircle className="w-4 h-4 text-emerald-500 opacity-80 flex-shrink-0" /> {pkg.maxAlbumsPerMonth} albums / month</li>
                  <li className="flex items-center gap-3"><CheckCircle className="w-4 h-4 text-emerald-500 opacity-80 flex-shrink-0" /> {pkg.maxImageSizeMB}MB image size limit</li>
                  <li className="flex items-center gap-3"><CheckCircle className="w-4 h-4 text-emerald-500 opacity-80 flex-shrink-0" /> {pkg.albumValidityDays} days validity</li>
                </ul>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { setSelectedPackage(pkg); setIsRegistering(true); }}
                  className={`mt-10 w-full py-3.5 rounded-2xl text-[14px] font-medium transition-all relative z-10 ${isLight ? 'bg-gray-50 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 border border-gray-200' : 'bg-white/5 hover:bg-emerald-500/10 text-white hover:text-emerald-400 border border-white/10'
                    }`}>
                  Select {pkg.name}
                </motion.button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ─── Footer ─── */}
      <footer className={`w-full py-12 border-t z-10 text-center text-[12px] font-light ${isLight ? 'bg-white/50 border-gray-100 text-gray-500' : 'bg-[#0f1115]/50 border-white/5 text-slate-500'}`}>
        <div className="flex items-center justify-center gap-2 mb-6">
          <img src="/logo.png" alt="Albofy" className="h-6 opacity-40 grayscale" />
        </div>
        &copy; {new Date().getFullYear()} Albofy. Minimalist Portals. <br />
      </footer>

      {/* ─── Registration Modal ─── */}
      <AnimatePresence>
        {isRegistering && selectedPackage && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => setIsRegistering(false)}
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className={`w-full max-w-lg rounded-3xl p-8 md:p-10 shadow-2xl relative max-h-[90vh] overflow-y-auto border ${isLight ? 'bg-white border-white shadow-emerald-900/10' : 'bg-[#111113] border-white/10 shadow-black/50'
                }`}
            >
              <button onClick={() => setIsRegistering(false)} className={`absolute top-6 right-6 p-2 rounded-full transition-colors ${isLight ? 'hover:bg-gray-100 text-gray-400' : 'hover:bg-white/10 text-slate-500'
                }`}><X className="w-5 h-5" /></button>

              <h2 className={`text-2xl font-semibold mb-2 tracking-tight ${isLight ? 'text-gray-900' : 'text-white'}`}>Studio Setup</h2>
              <p className={`text-[13px] mb-8 font-light ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
                Selected Plan: <span className="font-medium text-emerald-500">{selectedPackage.name}</span>
              </p>

              <form onSubmit={handleRegister} className="space-y-5">
                <RegInput label="Studio Name" value={regForm.name} onChange={v => setRegForm({ ...regForm, name: v })} isLight={isLight} required />
                <div className="grid grid-cols-2 gap-4">
                  <RegInput label="Username" value={regForm.username} onChange={v => setRegForm({ ...regForm, username: v })} isLight={isLight} required />
                  <RegInput label="Password" value={regForm.password} onChange={v => setRegForm({ ...regForm, password: v })} type="password" isLight={isLight} required />
                </div>
                <RegInput label="Address" value={regForm.address} onChange={v => setRegForm({ ...regForm, address: v })} isLight={isLight} required />
                <RegInput label="Contact Phone" value={regForm.contactPhone} onChange={v => setRegForm({ ...regForm, contactPhone: v })} isLight={isLight} required />

                <div className="space-y-1.5">
                  <label className={`text-[11px] font-medium tracking-wide block ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Promotional Text</label>
                  <textarea required rows={2} value={regForm.promotionalText} onChange={(e) => setRegForm({ ...regForm, promotionalText: e.target.value })}
                    className={`w-full px-4 py-3 rounded-2xl text-[14px] font-light focus:outline-none focus:border-emerald-500 transition-all resize-none shadow-sm border ${isLight ? 'bg-gray-50/50 border-gray-200 text-gray-900 focus:bg-white' : 'bg-black/20 border-white/10 text-white focus:bg-black/40'
                      }`} />
                </div>

                <motion.button
                  whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                  type="submit" disabled={loading}
                  className={`w-full py-4 rounded-2xl text-[14px] font-medium transition-all disabled:opacity-50 mt-4 ${isLight ? 'bg-gray-900 hover:bg-gray-800 text-white' : 'bg-white hover:bg-gray-100 text-black'
                    }`}>
                  {loading ? 'Processing...' : 'Complete Registration'}
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}

function FeatureCard({ icon: Icon, title, desc, isLight, delay }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay }}
      className={`p-8 md:p-10 rounded-3xl border transition-all duration-300 group ${isLight ? 'bg-white border-gray-100 hover:shadow-xl hover:shadow-gray-200/30' : 'bg-zinc-900/20 border-white/5 hover:bg-zinc-900/40'
        }`}
    >
      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-8 border transition-transform group-hover:scale-105 ${isLight ? 'bg-gray-50 border-gray-200/60' : 'bg-white/5 border-white/10'
        }`}>
        <Icon className={`w-5 h-5 ${isLight ? 'text-gray-700' : 'text-slate-300'}`} />
      </div>
      <h3 className={`text-lg font-semibold mb-3 tracking-tight ${isLight ? 'text-gray-800' : 'text-white'}`}>{title}</h3>
      <p className={`text-[14px] font-light leading-relaxed ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>{desc}</p>
    </motion.div>
  );
}

function RegInput({ label, value, onChange, type = "text", required, isLight }) {
  return (
    <div className="space-y-1.5">
      <label className={`text-[11px] font-medium tracking-wide block ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>{label}</label>
      <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)}
        className={`w-full px-4 py-3.5 rounded-2xl text-[14px] font-light focus:outline-none focus:border-emerald-500 transition-all shadow-sm border ${isLight ? 'bg-gray-50/50 border-gray-200 text-gray-900 focus:bg-white' : 'bg-black/20 border-white/10 text-white focus:bg-black/40'
          }`} />
    </div>
  );
}
