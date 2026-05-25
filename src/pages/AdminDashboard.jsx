import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LogOut, Users, PlusCircle, Palette, Eye, Phone, MapPin,
  Package, Edit3, Trash2, Check, X, Layers, Clock, HardDrive, Calendar,
  User, Lock, KeyRound, CheckCircle, RefreshCcw, FileText
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  getVendors, createVendor, getAlbums, getPackages, createPackage, updatePackage,
  deletePackage, updateVendor, getTransactions, createTransaction, approvePayment
} from '../data/mockStore';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
import Toast from '../components/Toast';

const PRESET_COLORS = [
  { name: 'Royal Gold', hex: '#b89047' },
  { name: 'Teal Wilderness', hex: '#0d9488' },
  { name: 'Rose Petal', hex: '#ec4899' },
  { name: 'Emerald Forest', hex: '#059669' },
  { name: 'Midnight Purple', hex: '#7c3aed' },
  { name: 'Classic Indigo', hex: '#4f46e5' }
];

export default function AdminDashboard() {
  const [vendors, setVendors] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [packages, setPackages] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [toast, setToast] = useState(null);
  const [activeTab, setActiveTab] = useState('vendors');
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isLight = theme === 'light';

  // Vendor Form State
  const [name, setName] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [themeColor, setThemeColor] = useState(PRESET_COLORS[0].hex);
  const [address, setAddress] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [promotionalText, setPromotionalText] = useState('');
  const [vendorPackageId, setVendorPackageId] = useState('');
  const [vendorUsername, setVendorUsername] = useState('');
  const [vendorPassword, setVendorPassword] = useState('');

  // Modals
  const [editingVendor, setEditingVendor] = useState(null);
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  
  const [rechargeVendor, setRechargeVendor] = useState(null);
  const [rechargePackageId, setRechargePackageId] = useState('');
  const [rechargeType, setRechargeType] = useState('RECHARGE');

  // Package Form State
  const [pkgName, setPkgName] = useState('');
  const [pkgMaxPages, setPkgMaxPages] = useState(10);
  const [pkgMaxDay, setPkgMaxDay] = useState(5);
  const [pkgMaxMonth, setPkgMaxMonth] = useState(50);
  const [pkgMaxImageMB, setPkgMaxImageMB] = useState(5);
  const [pkgValidityDays, setPkgValidityDays] = useState(30);
  const [pkgPrice, setPkgPrice] = useState('');
  const [pkgQrImage, setPkgQrImage] = useState('');
  const [editingPkgId, setEditingPkgId] = useState(null);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [v, a, p, t] = await Promise.all([getVendors(), getAlbums(), getPackages(), getTransactions()]);
      setVendors(v); setAlbums(a); setPackages(p); setTransactions(t || []);
    } catch (e) { console.error(e); }
  };

  const handleLogout = () => {
    localStorage.removeItem('photobook_auth');
    navigate('/admin/login');
  };

  const handleCreateVendor = async (e) => {
    e.preventDefault();
    if (!name || !themeColor) return setToast({ message: "Name and Theme Color are required", type: "error" });
    if (!vendorUsername || !vendorPassword) return setToast({ message: "Credentials are required", type: "error" });
    
    try {
      const newVendor = await createVendor({ 
        name, logoUrl, themeColor, address, contactPhone, promotionalText, 
        packageId: vendorPackageId || null, username: vendorUsername, password: vendorPassword, status: 'ACTIVE' 
      });
      
      if (vendorPackageId) {
        await createTransaction({
          vendorId: newVendor.vendorId,
          packageId: vendorPackageId,
          amount: packages.find(p => p.packageId === vendorPackageId)?.price || "0",
          type: "REGISTRATION"
        });
      }

      setToast({ message: `Vendor "${name}" created successfully!`, type: "success" });
      setName(''); setLogoUrl(''); setAddress(''); setContactPhone(''); setPromotionalText(''); setVendorPackageId('');
      setVendorUsername(''); setVendorPassword('');
      loadData();
    } catch (error) {
      setToast({ message: error.message || "Failed to create vendor.", type: "error" });
    }
  };

  const openEditVendor = (vendor) => { setEditingVendor(vendor); setEditUsername(vendor.username || ''); setEditPassword(''); };

  const handleUpdateVendor = async (e) => {
    e.preventDefault();
    if (!editingVendor) return;
    const updates = {};
    if (editUsername && editUsername !== editingVendor.username) updates.username = editUsername;
    if (editPassword) updates.password = editPassword;
    if (Object.keys(updates).length === 0) return setToast({ message: "No changes to save.", type: "info" });

    try {
      await updateVendor(editingVendor.vendorId, updates);
      setToast({ message: `Credentials updated!`, type: "success" });
      setEditingVendor(null);
      loadData();
    } catch (error) {
      setToast({ message: error.message || "Failed to update vendor.", type: "error" });
    }
  };

  const handleRecharge = async (e) => {
    e.preventDefault();
    if (!rechargeVendor || !rechargePackageId) return;
    try {
      const selectedPkg = packages.find(p => p.packageId === rechargePackageId);
      await createTransaction({
        vendorId: rechargeVendor.vendorId,
        packageId: rechargePackageId,
        amount: selectedPkg.price,
        type: rechargeType
      });
      setToast({ message: `Successfully processed ${rechargeType.toLowerCase()} for ${rechargeVendor.name}!`, type: "success" });
      setRechargeVendor(null);
      loadData();
    } catch (error) {
      setToast({ message: error.message || "Failed to process transaction.", type: "error" });
    }
  };

  const resetPkgForm = () => { setPkgName(''); setPkgMaxPages(10); setPkgMaxDay(5); setPkgMaxMonth(50); setPkgMaxImageMB(5); setPkgValidityDays(30); setPkgPrice(''); setPkgQrImage(''); setEditingPkgId(null); };

  const handleCreatePackage = async (e) => {
    e.preventDefault();
    if (!pkgName || !pkgPrice) return setToast({ message: "Package name and price are required", type: "error" });
    const pkgData = { name: pkgName, maxPagesPerAlbum: Number(pkgMaxPages), maxAlbumsPerDay: Number(pkgMaxDay), maxAlbumsPerMonth: Number(pkgMaxMonth), maxImageSizeMB: Number(pkgMaxImageMB), albumValidityDays: Number(pkgValidityDays), price: pkgPrice, qrImage: pkgQrImage };
    try {
      if (editingPkgId) { await updatePackage(editingPkgId, pkgData); setToast({ message: "Package updated!", type: "success" }); }
      else { await createPackage(pkgData); setToast({ message: "Package created!", type: "success" }); }
      resetPkgForm();
      loadData();
    } catch (error) { setToast({ message: error.message || "Failed to save package.", type: "error" }); }
  };

  const handleEditPackage = (pkg) => { setEditingPkgId(pkg.packageId); setPkgName(pkg.name); setPkgMaxPages(pkg.maxPagesPerAlbum); setPkgMaxDay(pkg.maxAlbumsPerDay); setPkgMaxMonth(pkg.maxAlbumsPerMonth); setPkgMaxImageMB(pkg.maxImageSizeMB); setPkgValidityDays(pkg.albumValidityDays); setPkgPrice(pkg.price); setPkgQrImage(pkg.qrImage || ''); };
  const handleDeletePackage = (pkgId) => { deletePackage(pkgId); setToast({ message: "Package deleted.", type: "info" }); loadData(); };

  const tabs = [
    { id: 'vendors', label: 'Studios', icon: Users },
    { id: 'packages', label: 'Packages', icon: Package },
    { id: 'transactions', label: 'Transactions', icon: FileText },
  ];

  const cardCls = isLight ? 'bg-white border-gray-200 shadow-xl shadow-gray-200/40' : 'bg-zinc-950/60 backdrop-blur-xl border-white/10 shadow-black/50';
  const headerCls = isLight ? 'text-gray-900' : 'text-white';

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${isLight ? 'bg-[#f8fafc]' : 'bg-[#09090b]'}`}>
      {/* Header */}
      <header className={`w-full px-6 py-4 z-20 sticky top-0 backdrop-blur-xl border-b transition-colors duration-500 ${
        isLight ? 'bg-white/80 border-gray-200' : 'bg-[#09090b]/80 border-white/10'
      }`}>
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="Albofy" className="h-9 w-auto object-contain" />
            <div>
              <h1 className={`text-md font-black tracking-tight ${headerCls}`}>Super Admin Portal</h1>
              <span className="text-[9px] font-bold text-emerald-500 tracking-[0.2em] uppercase">Scan • Watch • Feel</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button onClick={handleLogout} className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
              isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-600 border-gray-200' : 'bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border-white/10'
            }`}>
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      </header>

      {/* Tab Bar */}
      <div className={`w-full px-6 border-b transition-colors duration-500 ${isLight ? 'bg-white/50 border-gray-200' : 'bg-[#09090b]/50 border-white/10'}`}>
        <div className="max-w-7xl mx-auto flex gap-6">
          {tabs.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 py-4 text-xs font-bold transition-all border-b-2 relative ${
                activeTab === tab.id
                  ? `${isLight ? 'text-emerald-600' : 'text-emerald-400'} border-emerald-500`
                  : `${isLight ? 'text-gray-400' : 'text-slate-500'} border-transparent hover:${isLight ? 'text-gray-700' : 'text-slate-300'}`
              }`}>
              <tab.icon className="w-4 h-4" /> {tab.label}
              {activeTab === tab.id && (
                <motion.div layoutId="activeTabIndicator" className="absolute bottom-[-2px] left-0 right-0 h-[2px] bg-emerald-500" />
              )}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-grow w-full max-w-7xl mx-auto px-6 py-10 z-10">

        {/* Stats */}
        <section className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-10">
          <StatCard label="Active Studios" value={vendors.filter(v=>v.status==='ACTIVE').length} icon={Users} color="emerald" isLight={isLight} />
          <StatCard label="Pending Verifications" value={vendors.filter(v=>v.status==='PENDING').length} icon={CheckCircle} color="amber" isLight={isLight} />
          <StatCard label="Total Albums" value={albums.length} icon={Eye} color="green" isLight={isLight} />
          <StatCard label="Packages" value={packages.length} icon={Package} color="emerald" isLight={isLight} />
        </section>

        <AnimatePresence mode="wait">
          {/* ═══ VENDORS TAB ═══ */}
          {activeTab === 'vendors' && (
            <motion.div key="vendors" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="grid grid-cols-1 xl:grid-cols-12 gap-8">
              
              <section className="xl:col-span-4">
                <div className={`rounded-[2rem] p-8 border transition-colors duration-500 ${cardCls}`}>
                  <h2 className={`text-xl font-black tracking-tight mb-6 flex items-center gap-2 ${headerCls}`}>
                    <PlusCircle className="w-5 h-5 text-emerald-500" /> Create Studio
                  </h2>

                  <form onSubmit={handleCreateVendor} className="space-y-5">
                    <FormInput label="Studio Name *" value={name} onChange={setName} placeholder="e.g. Dream Weddings" isLight={isLight} />

                    <div className={`p-4 rounded-2xl space-y-4 border ${isLight ? 'bg-emerald-50/50 border-emerald-100' : 'bg-emerald-500/5 border-emerald-500/10'}`}>
                      <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-500 uppercase tracking-widest">
                        <KeyRound className="w-4 h-4" /> Credentials
                      </div>
                      <FormInput label="Username *" value={vendorUsername} onChange={setVendorUsername} placeholder="e.g. dreamweddings" required isLight={isLight} icon={User} />
                      <FormInput label="Password *" value={vendorPassword} onChange={setVendorPassword} placeholder="Set strong password" required type="password" isLight={isLight} icon={Lock} />
                    </div>

                    <FormInput label="Logo Image URL" value={logoUrl} onChange={setLogoUrl} placeholder="https://... (Optional)" isLight={isLight} />

                    <div className="space-y-2">
                      <label className={`text-[11px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
                        <Palette className="w-4 h-4 text-emerald-500" /> Theme Color
                      </label>
                      <div className="grid grid-cols-6 gap-2">
                        {PRESET_COLORS.map((color) => (
                          <button key={color.hex} type="button" onClick={() => setThemeColor(color.hex)}
                            className={`h-8 rounded-xl border relative transition-all ${
                              themeColor === color.hex ? 'border-emerald-500 scale-110 shadow-lg' : 'border-transparent opacity-50 hover:opacity-100'
                            }`} style={{ backgroundColor: color.hex }} title={color.name}>
                            {themeColor === color.hex && <span className="absolute inset-0 m-auto w-2 h-2 bg-white rounded-full shadow-sm" />}
                          </button>
                        ))}
                      </div>
                    </div>

                    <FormInput label="Address *" value={address} onChange={setAddress} placeholder="Street, City, ZIP" required isLight={isLight} />
                    <FormInput label="Phone *" value={contactPhone} onChange={setContactPhone} placeholder="+1 (555) 000-0000" required isLight={isLight} />

                    <div className="space-y-1.5">
                      <label className={`text-[11px] font-bold uppercase tracking-widest block ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Promotional Text *</label>
                      <textarea required rows={2} value={promotionalText} onChange={(e) => setPromotionalText(e.target.value)}
                        className={`w-full px-4 py-3 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all resize-none shadow-sm ${
                          isLight ? 'bg-gray-50/50 border border-gray-200 focus:bg-white text-gray-900' : 'bg-zinc-900/50 border border-white/5 focus:bg-zinc-900 text-white'
                        }`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className={`text-[11px] font-bold uppercase tracking-widest flex items-center gap-1.5 ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
                        <Package className="w-4 h-4 text-emerald-500" /> Assign Package
                      </label>
                      <select value={vendorPackageId} onChange={(e) => setVendorPackageId(e.target.value)}
                        className={`w-full px-4 py-3 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all shadow-sm ${
                          isLight ? 'bg-gray-50/50 border-gray-200 focus:bg-white text-gray-900' : 'bg-zinc-900/50 border-white/5 focus:bg-zinc-900 text-white'
                        }`}>
                        <option value="">No package</option>
                        {packages.filter(p => p.isActive).map(p => (
                          <option key={p.packageId} value={p.packageId}>{p.name} — {p.price}</option>
                        ))}
                      </select>
                    </div>

                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" 
                      className="w-full py-4 rounded-2xl bg-emerald-500 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all">
                      Register Studio
                    </motion.button>
                  </form>
                </div>
              </section>

              <section className="xl:col-span-8">
                <div className={`rounded-[2rem] p-8 border flex flex-col transition-colors duration-500 ${cardCls}`}>
                  <h2 className={`text-xl font-black tracking-tight mb-6 flex items-center justify-between ${headerCls}`}>
                    Studio Registry ({vendors.length})
                  </h2>

                  {vendors.length === 0 ? (
                    <div className={`text-center py-16 border border-dashed rounded-3xl ${isLight ? 'border-gray-200' : 'border-white/10'}`}>
                      <p className={`text-sm font-medium ${isLight ? 'text-gray-400' : 'text-slate-500'}`}>No studios registered yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[800px] overflow-y-auto pr-2">
                      {vendors.map((v) => {
                        const vendorAlbums = albums.filter(a => a.vendorId === v.vendorId);
                        const assignedPkg = packages.find(p => p.packageId === v.packageId);
                        return (
                          <div key={v.vendorId} className={`p-6 rounded-3xl border transition-all duration-300 group ${
                            isLight ? 'bg-white border-gray-200 hover:border-emerald-300 shadow-sm hover:shadow-md' : 'bg-zinc-900/40 border-white/5 hover:border-emerald-500/30'
                          }`}>
                            <div className="flex gap-5">
                              <img src={v.logoUrl} alt={v.name} className={`w-14 h-14 rounded-2xl object-cover border flex-shrink-0 ${isLight ? 'border-gray-200 bg-gray-50' : 'border-white/10 bg-zinc-950'}`} />
                              <div className="flex-grow min-w-0">
                                <div className="flex items-center gap-3 flex-wrap">
                                  <h3 className={`text-lg font-black truncate max-w-[200px] tracking-tight ${headerCls}`}>{v.name}</h3>
                                  {v.status === 'PENDING' && (
                                    <span className="text-[10px] font-black text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-lg tracking-widest">PENDING</span>
                                  )}
                                  <span className="w-3 h-3 rounded-full border border-white/20 shadow-sm" style={{ backgroundColor: v.themeColor }} />
                                </div>
                                <div className={`flex gap-4 mt-2 text-xs font-medium flex-wrap ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
                                  <span className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {v.address}</span>
                                  <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5" /> {v.contactPhone}</span>
                                </div>
                              </div>
                              <div className={`flex flex-col items-end gap-1 flex-shrink-0 border-l pl-5 ${isLight ? 'border-gray-100' : 'border-white/10'}`}>
                                <span className={`text-[10px] uppercase font-bold tracking-widest ${isLight ? 'text-gray-400' : 'text-slate-500'}`}>Albums</span>
                                <span className="text-xl font-black text-emerald-500 leading-none">{vendorAlbums.length}</span>
                                <span className={`text-[10px] font-mono mt-1 ${isLight ? 'text-gray-400' : 'text-slate-500'}`}>
                                  ID: <strong className="text-emerald-500">{v.username}</strong>
                                </span>
                              </div>
                            </div>

                            {/* Actions & Package Footer */}
                            <div className={`mt-5 pt-4 border-t flex items-center justify-between ${isLight ? 'border-gray-100' : 'border-white/10'}`}>
                              <div className="flex items-center gap-3">
                                <Package className={`w-4 h-4 ${isLight ? 'text-gray-400' : 'text-slate-500'}`} />
                                {assignedPkg ? (
                                  <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-xl">
                                    {assignedPkg.name}
                                  </span>
                                ) : (
                                  <span className={`text-xs font-medium italic ${isLight ? 'text-gray-400' : 'text-slate-500'}`}>No active subscription</span>
                                )}
                              </div>
                              
                              <div className="flex gap-2">
                                {v.status === 'PENDING' ? (
                                  <button onClick={async () => {
                                      try {
                                        await updateVendor(v.vendorId, { status: 'AWAITING_PAYMENT' });
                                        setToast({ message: "Vendor approved! They can now proceed to payment.", type: "success" });
                                        loadData();
                                      } catch(err) {
                                        setToast({ message: "Failed to approve vendor", type: "error" });
                                      }
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                                      isLight ? 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-100' : 'bg-amber-500/10 text-amber-400 border-amber-500/20 hover:bg-amber-500/20'
                                    }`}>
                                    <Check className="w-3.5 h-3.5" /> Approve Vendor
                                  </button>
                                ) : v.status === 'AWAITING_PAYMENT' ? (
                                  <span className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 ${
                                    isLight ? 'bg-gray-100 text-gray-500 border-gray-200' : 'bg-white/5 text-slate-400 border-white/10'
                                  }`}>
                                    Awaiting Payment
                                  </span>
                                ) : (
                                  <button onClick={() => { setRechargeVendor(v); setRechargePackageId(v.packageId || packages[0]?.packageId || ''); setRechargeType('RECHARGE'); }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all border flex items-center gap-1.5 ${
                                      isLight ? 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20'
                                    }`}>
                                    <RefreshCcw className="w-3.5 h-3.5" /> Recharge / Change
                                  </button>
                                )}
                                <button onClick={() => openEditVendor(v)}
                                  className={`p-1.5 rounded-xl border transition-all ${
                                    isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-500 border-gray-200' : 'bg-white/5 hover:bg-white/10 text-slate-400 border-white/10'
                                  }`} title="Edit Credentials">
                                  <Edit3 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            </motion.div>
          )}

          {/* ═══ TRANSACTIONS TAB ═══ */}
          {activeTab === 'transactions' && (
            <motion.div key="transactions" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
              <div className={`rounded-[2rem] p-8 border flex flex-col transition-colors duration-500 ${cardCls}`}>
                <h2 className={`text-xl font-black tracking-tight mb-6 ${headerCls}`}>
                  Transaction Logs
                </h2>
                {transactions.length === 0 ? (
                  <div className={`text-center py-16 border border-dashed rounded-3xl ${isLight ? 'border-gray-200' : 'border-white/10'}`}>
                    <p className={`text-sm font-medium ${isLight ? 'text-gray-400' : 'text-slate-500'}`}>No transactions recorded yet.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className={`border-b font-bold tracking-wider text-[11px] uppercase ${isLight ? 'border-gray-200 text-gray-400' : 'border-white/10 text-slate-500'}`}>
                          <th className="pb-4 pl-4">Date</th>
                          <th className="pb-4">Studio / Vendor</th>
                          <th className="pb-4">Package</th>
                          <th className="pb-4">Type</th>
                          <th className="pb-4">Txn ID</th>
                          <th className="pb-4">Amount</th>
                          <th className="pb-4">Status</th>
                          <th className="pb-4 pr-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isLight ? 'divide-gray-100 text-gray-600' : 'divide-white/5 text-slate-300'}`}>
                        {transactions.map(txn => (
                          <tr key={txn.id} className={`hover:${isLight ? 'bg-gray-50' : 'bg-white/5'} transition-colors`}>
                            <td className="py-4 pl-4 font-mono text-xs">{new Date(txn.createdAt).toLocaleDateString()}</td>
                            <td className="py-4 font-bold">{txn.vendor?.name} <span className="font-mono font-normal text-[10px] opacity-60">({txn.vendor?.username})</span></td>
                            <td className="py-4">{txn.package?.name}</td>
                            <td className="py-4">
                              <span className={`px-2 py-1 rounded-lg text-[10px] font-bold ${
                                txn.type === 'REGISTRATION' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                                txn.type === 'RECHARGE' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                'bg-purple-500/10 text-purple-500 border-purple-500/20'
                              } border`}>{txn.type}</span>
                            </td>
                            <td className="py-4 font-mono text-[11px]">{txn.transactionId || '-'}</td>
                            <td className="py-4 font-black">{txn.amount}</td>
                            <td className="py-4">
                              {txn.status === 'PENDING' ? (
                                <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-amber-500/10 text-amber-500 border border-amber-500/20">PENDING</span>
                              ) : (
                                <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">{txn.status}</span>
                              )}
                            </td>
                            <td className="py-4 pr-4 text-right">
                              {txn.status === 'PENDING' && (
                                <button 
                                  onClick={async () => {
                                    try {
                                      await approvePayment(txn.id);
                                      setToast({ message: "Transaction approved!", type: "success" });
                                      loadData();
                                    } catch (err) {
                                      setToast({ message: err.message, type: "error" });
                                    }
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                                    isLight ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-600 border-emerald-200' : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border-emerald-500/20'
                                  }`}>
                                  Approve
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ═══ PACKAGES TAB ═══ */}
          {activeTab === 'packages' && (
            <motion.div key="packages" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="grid grid-cols-1 xl:grid-cols-12 gap-8">
              <section className="xl:col-span-4">
                <div className={`rounded-[2rem] p-8 border transition-colors duration-500 ${cardCls}`}>
                  <h2 className={`text-xl font-black tracking-tight mb-6 flex items-center gap-2 ${headerCls}`}>
                    <PlusCircle className="w-5 h-5 text-emerald-500" />
                    {editingPkgId ? 'Edit Package' : 'Create Package'}
                  </h2>
                  <form onSubmit={handleCreatePackage} className="space-y-5">
                    <FormInput label="Package Name *" value={pkgName} onChange={setPkgName} placeholder="e.g. Professional" required isLight={isLight} />
                    <FormInput label="Display Price *" value={pkgPrice} onChange={setPkgPrice} placeholder="e.g. $49/mo" required isLight={isLight} />
                    <FormInput label="QR Image URL (Optional)" value={pkgQrImage} onChange={setPkgQrImage} placeholder="https://..." isLight={isLight} />
                    <div className="grid grid-cols-2 gap-4">
                      <NumberInput label="Max Pages" value={pkgMaxPages} onChange={setPkgMaxPages} icon={Layers} min={1} max={500} isLight={isLight} />
                      <NumberInput label="Max Size (MB)" value={pkgMaxImageMB} onChange={setPkgMaxImageMB} icon={HardDrive} min={1} max={100} isLight={isLight} />
                      <NumberInput label="Albums/Day" value={pkgMaxDay} onChange={setPkgMaxDay} icon={Clock} min={1} max={1000} isLight={isLight} />
                      <NumberInput label="Albums/Month" value={pkgMaxMonth} onChange={setPkgMaxMonth} icon={Calendar} min={1} max={10000} isLight={isLight} />
                    </div>
                    <NumberInput label="Validity (Days)" value={pkgValidityDays} onChange={setPkgValidityDays} icon={Calendar} min={1} max={3650} isLight={isLight} />
                    <div className="flex gap-3">
                      <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" className="flex-grow py-4 rounded-2xl bg-emerald-500 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 hover:shadow-emerald-500/40 transition-all">
                        {editingPkgId ? 'Update Package' : 'Create Package'}
                      </motion.button>
                      {editingPkgId && (
                        <button type="button" onClick={resetPkgForm}
                          className={`px-5 py-4 rounded-2xl text-sm font-bold border transition-all ${isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-600 border-gray-200' : 'bg-white/5 hover:bg-white/10 text-slate-300 border-white/10'}`}>
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </section>

              <section className="xl:col-span-8">
                <div className={`rounded-[2rem] p-8 border flex flex-col transition-colors duration-500 ${cardCls}`}>
                  <h2 className={`text-xl font-black tracking-tight mb-6 ${headerCls}`}>
                    Package Registry ({packages.length})
                  </h2>
                  {packages.length === 0 ? (
                    <div className={`text-center py-16 border border-dashed rounded-3xl ${isLight ? 'border-gray-200' : 'border-white/10'}`}>
                      <p className={`text-sm font-medium ${isLight ? 'text-gray-400' : 'text-slate-500'}`}>No packages created yet.</p>
                    </div>
                  ) : (
                    <div className="space-y-4 max-h-[800px] overflow-y-auto pr-2">
                      {packages.map(pkg => {
                        const assignedCount = vendors.filter(v => v.packageId === pkg.packageId).length;
                        return (
                          <div key={pkg.packageId} className={`p-6 rounded-3xl border transition-all duration-300 ${
                            editingPkgId === pkg.packageId 
                              ? 'border-emerald-500 shadow-lg shadow-emerald-500/10' 
                              : isLight ? 'bg-white border-gray-200 hover:border-emerald-300 shadow-sm' : 'bg-zinc-900/40 border-white/5 hover:border-emerald-500/30'
                          }`}>
                            <div className="flex items-start justify-between">
                              <div>
                                <div className="flex items-center gap-3">
                                  <h3 className={`text-lg font-black tracking-tight ${headerCls}`}>{pkg.name}</h3>
                                  <span className="text-[11px] font-black text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-xl">{pkg.price}</span>
                                </div>
                                <div className={`grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-2 mt-4 text-xs font-medium ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
                                  <span className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5" /> {pkg.maxPagesPerAlbum} pages/album</span>
                                  <span className="flex items-center gap-1.5"><HardDrive className="w-3.5 h-3.5" /> {pkg.maxImageSizeMB}MB max/image</span>
                                  <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" /> {pkg.maxAlbumsPerDay}/day</span>
                                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {pkg.maxAlbumsPerMonth}/month</span>
                                  <span className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" /> {pkg.albumValidityDays}d validity</span>
                                  <span className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> {assignedCount} studio{assignedCount !== 1 ? 's' : ''}</span>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <button onClick={() => handleEditPackage(pkg)} className={`p-2.5 rounded-xl border transition-all ${isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-500 border-gray-200' : 'bg-white/5 hover:bg-white/10 text-slate-400 border-white/10'}`} title="Edit">
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button onClick={() => handleDeletePackage(pkg.packageId)} className={`p-2.5 rounded-xl border transition-all ${isLight ? 'bg-gray-100 hover:bg-red-50 text-gray-500 hover:text-red-500 border-gray-200' : 'bg-white/5 hover:bg-red-900/20 text-slate-400 hover:text-red-400 border-white/10'}`} title="Delete">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ─── MODALS ─── */}
      <AnimatePresence>
        {rechargeVendor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setRechargeVendor(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className={`w-full max-w-md rounded-[2rem] p-8 shadow-2xl relative border ${isLight ? 'bg-white border-white' : 'bg-zinc-950 border-white/10'}`}>
              <button onClick={() => setRechargeVendor(null)} className={`absolute top-6 right-6 p-2 rounded-xl transition-colors ${isLight ? 'bg-gray-100 text-gray-500' : 'bg-white/5 text-slate-400'}`}><X className="w-5 h-5" /></button>
              
              <h3 className={`text-2xl font-black mb-2 ${headerCls}`}>Assign / Recharge</h3>
              <p className={`text-sm mb-6 ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Assigning a package to <strong className="text-emerald-500">{rechargeVendor.name}</strong></p>

              <form onSubmit={handleRecharge} className="space-y-5">
                <div className="space-y-1.5">
                  <label className={`text-[11px] font-bold uppercase tracking-widest block ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Select Package</label>
                  <select value={rechargePackageId} onChange={(e) => setRechargePackageId(e.target.value)} required
                    className={`w-full px-4 py-3.5 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 shadow-sm ${
                      isLight ? 'bg-gray-50/50 border-gray-200' : 'bg-zinc-900/50 border-white/5'
                    }`}>
                    <option value="" disabled>Select package</option>
                    {packages.filter(p => p.isActive).map(p => (
                      <option key={p.packageId} value={p.packageId}>{p.name} — {p.price}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className={`text-[11px] font-bold uppercase tracking-widest block ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Transaction Type</label>
                  <select value={rechargeType} onChange={(e) => setRechargeType(e.target.value)} required
                    className={`w-full px-4 py-3.5 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 shadow-sm ${
                      isLight ? 'bg-gray-50/50 border-gray-200' : 'bg-zinc-900/50 border-white/5'
                    }`}>
                    <option value="REGISTRATION">Initial Registration (Approval)</option>
                    <option value="RECHARGE">Monthly Recharge</option>
                    <option value="UPGRADE">Plan Upgrade/Downgrade</option>
                  </select>
                </div>

                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" className="w-full py-4 rounded-2xl bg-emerald-500 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 mt-2">
                  Confirm Transaction
                </motion.button>
              </form>
            </motion.div>
          </div>
        )}

        {editingVendor && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setEditingVendor(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className={`w-full max-w-md rounded-[2rem] p-8 shadow-2xl relative border ${isLight ? 'bg-white border-white' : 'bg-zinc-950 border-white/10'}`}>
              <button onClick={() => setEditingVendor(null)} className={`absolute top-6 right-6 p-2 rounded-xl transition-colors ${isLight ? 'bg-gray-100 text-gray-500' : 'bg-white/5 text-slate-400'}`}><X className="w-5 h-5" /></button>
              
              <h3 className={`text-2xl font-black mb-2 ${headerCls}`}>Edit Credentials</h3>
              <p className={`text-sm mb-6 ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>Updating <strong className="text-emerald-500">{editingVendor.name}</strong></p>

              <form onSubmit={handleUpdateVendor} className="space-y-4">
                <FormInput label="Username" value={editUsername} onChange={setEditUsername} placeholder="Enter new username" isLight={isLight} icon={User} />
                <FormInput label="New Password" value={editPassword} onChange={setEditPassword} placeholder="Leave blank to keep current" type="password" isLight={isLight} icon={Lock} />
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} type="submit" className="w-full py-4 rounded-2xl bg-emerald-500 text-sm font-bold text-white shadow-lg shadow-emerald-500/25 mt-2">
                  Save Changes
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

// ─── Reusable Form Components ───────────────────────────────────
function FormInput({ label, value, onChange, placeholder, required, type = "text", icon: Icon, isLight }) {
  return (
    <div className="space-y-1.5 group">
      <label className={`text-[11px] font-bold uppercase tracking-widest flex items-center gap-1.5 transition-colors ${isLight ? 'text-gray-500 group-focus-within:text-emerald-600' : 'text-slate-400 group-focus-within:text-emerald-400'}`}>
        {Icon && <Icon className="w-3.5 h-3.5 text-emerald-500" />} {label}
      </label>
      <input type={type} required={required} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className={`w-full px-4 py-3.5 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all shadow-sm ${
          isLight ? 'bg-gray-50/50 border-gray-200 text-gray-900 placeholder:text-gray-400 focus:bg-white' : 'bg-zinc-900/50 border-white/5 text-white placeholder:text-slate-600 focus:bg-zinc-900'
        }`} />
    </div>
  );
}

function NumberInput({ label, value, onChange, icon: Icon, min = 0, max = 9999, isLight }) {
  return (
    <div className="space-y-1.5 group">
      <label className={`text-[11px] font-bold uppercase tracking-widest flex items-center gap-1.5 transition-colors ${isLight ? 'text-gray-500 group-focus-within:text-emerald-600' : 'text-slate-400 group-focus-within:text-emerald-400'}`}>
        {Icon && <Icon className="w-3.5 h-3.5 text-emerald-500" />} {label}
      </label>
      <input type="number" min={min} max={max} value={value} onChange={(e) => onChange(e.target.value)}
        className={`w-full px-4 py-3.5 border rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all shadow-sm ${
          isLight ? 'bg-gray-50/50 border-gray-200 text-gray-900 focus:bg-white' : 'bg-zinc-900/50 border-white/5 text-white focus:bg-zinc-900'
        }`} />
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color, isLight }) {
  const colors = {
    emerald: { bg: 'bg-emerald-500/10', text: 'text-emerald-500', border: 'border-emerald-500/20' },
    amber: { bg: 'bg-amber-500/10', text: 'text-amber-500', border: 'border-amber-500/20' },
    green: { bg: 'bg-green-500/10', text: 'text-green-500', border: 'border-green-500/20' },
  };
  const c = colors[color] || colors.emerald;
  return (
    <motion.div whileHover={{ y: -5 }} className={`rounded-[2rem] p-6 border flex flex-col justify-between shadow-xl transition-colors duration-500 ${
      isLight ? 'bg-white border-gray-200 shadow-gray-200/40' : 'bg-zinc-950/60 backdrop-blur-xl border-white/10 shadow-black/50'
    }`}>
      <div className="flex justify-between items-start mb-4">
        <div className={`p-4 ${c.bg} rounded-2xl ${c.text} border ${c.border} ring-1 ring-white/10 shadow-inner`}>
          <Icon className="w-6 h-6" />
        </div>
      </div>
      <div>
        <span className={`text-[11px] font-bold uppercase tracking-widest ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>{label}</span>
        <p className={`text-4xl font-black mt-1 tracking-tight ${c.text}`}>{value}</p>
      </div>
    </motion.div>
  );
}
