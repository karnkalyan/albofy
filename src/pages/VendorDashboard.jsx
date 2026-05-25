import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  LogOut, LayoutDashboard, PlusCircle, Compass, Copy, Check, ExternalLink,
  Upload, X, Image, AlertCircle, Package, Layers, Clock, Calendar, HardDrive,
  QrCode, Download, Trash2
} from 'lucide-react';
import {
  getVendorAlbums, createAlbum, getVendorSubscription, validateAlbumCreation,
  getVendor, generatePincode, rearrangeAlbumImages, logoutUser, submitPayment, getTransactions
} from '../data/mockStore';
import Toast from '../components/Toast';
import EditAlbumModal from '../components/EditAlbumModal';
import { useTheme } from '../context/ThemeContext';
import ThemeToggle from '../components/ThemeToggle';
import confetti from 'canvas-confetti';

export default function VendorDashboard() {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  
  const [vendor, setVendor] = useState(null);
  const [albums, setAlbums] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [toast, setToast] = useState(null);
  const [copiedCode, setCopiedCode] = useState('');
  const [qrAlbum, setQrAlbum] = useState(null); // Album to show QR for
  const [editingAlbum, setEditingAlbum] = useState(null); // Album being edited
  const [pendingTxn, setPendingTxn] = useState(null); // Pending transaction
  const [transactionIdInput, setTransactionIdInput] = useState(''); // Payment input
  const navigate = useNavigate();

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [coverImage, setCoverImage] = useState(null);
  const [backImage, setBackImage] = useState(null);
  const [uploadedImages, setUploadedImages] = useState([]); // { file, dataUrl, name, sizeBytes }
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);
  const coverInputRef = useRef(null);
  const backInputRef = useRef(null);

  useEffect(() => {
    const authData = localStorage.getItem('photobook_auth');
    if (!authData) { navigate('/admin/login'); return; }
    try {
      const auth = JSON.parse(authData);
      if (auth.role !== 'vendor') { navigate('/admin/login'); return; }
      
      const init = async () => {
        const freshVendor = await getVendor(auth.vendorData.vendorId) || auth.vendorData;
        setVendor(freshVendor);
        await loadData(freshVendor.vendorId);
      };
      init();
    } catch { navigate('/admin/login'); }
  }, [navigate]);

  const loadData = async (vendorId) => {
    const [albs, sub, txns] = await Promise.all([
      getVendorAlbums(vendorId),
      getVendorSubscription(vendorId),
      getTransactions()
    ]);
    setAlbums(albs);
    setSubscription(sub);
    const userTxns = txns.filter(t => t.vendorId === vendorId);
    setPendingTxn(userTxns.find(t => t.status === 'PENDING') || null);
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch (e) {}
    localStorage.removeItem('photobook_auth');
    navigate('/admin/login');
  };

  // ─── Image Upload ──────────────────────────────────────────────
  const processFiles = (files) => {
    return Promise.all(files.map(file => new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve({ file, dataUrl: reader.result, name: file.name, sizeBytes: file.size });
      reader.readAsDataURL(file);
    })));
  };

  const handleFileSelect = useCallback(async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploading(true);
    const results = await processFiles(files);
    setUploadedImages(prev => [...prev, ...results]);
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, []);

  const handleDrop = useCallback(async (e) => {
    e.preventDefault();
    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('image/') || f.type === 'application/pdf');
    if (files.length === 0) return;
    setUploading(true);
    const results = await processFiles(files);
    setUploadedImages(prev => [...prev, ...results]);
    setUploading(false);
  }, []);

  const handleSingleImage = async (e, setter) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const [result] = await processFiles([file]);
    setter(result);
  };

  const removeImage = (index) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  // ─── Create Album ──────────────────────────────────────────────
  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    if (!customerName) return setToast({ message: "Please enter a customer name.", type: "error" });
    if (uploadedImages.length === 0) return setToast({ message: "Please upload at least one image.", type: "error" });

    // Validate against subscription
    const imageSizes = uploadedImages.map(img => img.sizeBytes);
    if (coverImage) imageSizes.push(coverImage.sizeBytes);
    if (backImage) imageSizes.push(backImage.sizeBytes);

    const validation = await validateAlbumCreation(vendor.vendorId, uploadedImages.length, imageSizes);
    if (!validation.allowed) return setToast({ message: validation.reason, type: "error" });

    try {
      setUploading(true);
      const pincode = await generatePincode(vendor.vendorId);
      
      const formData = new FormData();
      formData.append('vendorId', vendor.vendorId);
      formData.append('customerName', customerName);
      formData.append('pincode', pincode);
      
      if (coverImage) formData.append('coverImage', coverImage.file);
      if (backImage) formData.append('backImage', backImage.file);
      uploadedImages.forEach(img => formData.append('images', img.file));

      const newAlbum = await createAlbum(formData);

      confetti({
        particleCount: 100, spread: 70, origin: { y: 0.6 },
        colors: [vendor.themeColor || '#6366f1', '#ffffff', '#1e1b4b']
      });

      setToast({ message: `Album "${customerName}" created! Code: ${newAlbum.pincode}`, type: "success" });
      await loadData(vendor.vendorId);
      setCustomerName('');
      setCoverImage(null);
      setBackImage(null);
      setUploadedImages([]);
    } catch (error) {
      setToast({ message: error.message || "Failed to create album.", type: "error" });
    } finally {
      setUploading(false);
    }
  };

  // Move image left/right in array
  const moveImage = (index, direction) => {
    const newImages = [...uploadedImages];
    if (direction === -1 && index > 0) {
      [newImages[index], newImages[index - 1]] = [newImages[index - 1], newImages[index]];
    } else if (direction === 1 && index < newImages.length - 1) {
      [newImages[index], newImages[index + 1]] = [newImages[index + 1], newImages[index]];
    }
    setUploadedImages(newImages);
  };

  const copyToClipboard = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const downloadQR = (pincode) => {
    const container = document.getElementById(`qr-container-${pincode}`);
    if (!container) return;
    const svg = container.querySelector('svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const img = new window.Image();
    img.onload = () => {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 512, 512);
      ctx.drawImage(img, 32, 32, 448, 448);
      const a = document.createElement('a');
      a.download = `albofy-${pincode}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svgData)));
  };

  if (!vendor) return null;

  const vendorColor = vendor.themeColor || '#6366f1';
  const pkg = subscription?.package;

  return (
    <div className={`min-h-screen flex flex-col transition-colors duration-500 ${isLight ? 'bg-[#f8fafc]' : 'bg-[#09090b]'}`} style={{ '--vendor-primary': vendorColor }}>
      {/* Header */}
      <header className={`w-full px-6 py-4 z-20 sticky top-0 backdrop-blur-xl border-b transition-colors duration-500 ${isLight ? 'bg-white/80 border-gray-200' : 'bg-[#09090b]/80 border-white/10'}`}>
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <img src={vendor.logoUrl} alt={vendor.name} className={`w-10 h-10 rounded-lg object-cover border ${isLight ? 'border-gray-200 bg-white' : 'border-white/10'}`} />
            <div>
              <div className="flex items-center gap-2">
                <h1 className={`text-sm font-bold leading-none ${isLight ? 'text-gray-900' : 'text-white'}`}>{vendor.name}</h1>
                <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border"
                  style={{ color: vendorColor, backgroundColor: isLight ? `${vendorColor}10` : `${vendorColor}15`, borderColor: `${vendorColor}20` }}>Studio Portal</span>
              </div>
              <span className={`text-[10px] font-medium ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>Create albums & manage pincodes · <span className="tracking-widest uppercase text-[9px]" style={{ color: vendorColor }}>scan · watch · feel</span></span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <button onClick={handleLogout}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-600 border-gray-200' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border-white/5'
              }`}>
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow w-full max-w-7xl mx-auto px-4 py-8 md:py-10 z-10 space-y-8">

        {vendor.status === 'PENDING' ? (
          <div className="max-w-2xl mx-auto">
            <div className={`rounded-3xl p-8 md:p-12 border shadow-2xl flex flex-col items-center text-center transition-all ${
              isLight ? 'bg-white border-gray-200 shadow-gray-200/50' : 'glass border-white/5 shadow-black/50'
            }`}>
              <div className="w-16 h-16 rounded-2xl bg-blue-500/10 flex items-center justify-center mb-6 border border-blue-500/20 shadow-lg shadow-blue-500/10">
                <Clock className="w-8 h-8 text-blue-500" />
              </div>
              <h2 className={`text-2xl md:text-3xl font-bold mb-3 ${isLight ? 'text-gray-900' : 'text-white'}`}>Awaiting Admin Approval</h2>
              <p className={`text-sm max-w-md mx-auto mb-8 ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
                Your studio registration has been received and is currently pending review by an administrator. Please check back later.
              </p>
            </div>
          </div>
        ) : vendor.status === 'AWAITING_PAYMENT' ? (
          <div className="max-w-2xl mx-auto">
            <div className={`rounded-3xl p-8 md:p-12 border shadow-2xl flex flex-col items-center text-center transition-all ${
              isLight ? 'bg-white border-gray-200 shadow-gray-200/50' : 'glass border-white/5 shadow-black/50'
            }`}>
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 flex items-center justify-center mb-6 border border-amber-500/20 shadow-lg shadow-amber-500/10">
                <AlertCircle className="w-8 h-8 text-amber-500" />
              </div>
              <h2 className={`text-2xl md:text-3xl font-bold mb-3 ${isLight ? 'text-gray-900' : 'text-white'}`}>Complete Your Registration</h2>
              <p className={`text-sm max-w-md mx-auto mb-8 ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>
                Your studio is currently pending activation. To unlock the portal and start delivering albums, please complete the payment for your selected package.
              </p>

              {pkg && (
                <div className={`w-full rounded-2xl border p-6 mb-8 text-left flex items-center justify-between ${
                  isLight ? 'bg-gray-50/50 border-gray-200' : 'bg-slate-900/50 border-white/5'
                }`}>
                  <div>
                    <h3 className={`font-bold ${isLight ? 'text-gray-800' : 'text-white'}`}>{pkg.name} Plan</h3>
                    <p className="text-emerald-500 font-black text-xl mt-1">{pkg.price}</p>
                  </div>
                  <Package className={`w-8 h-8 ${isLight ? 'text-gray-400' : 'text-slate-700'}`} />
                </div>
              )}

              {pkg?.qrImage ? (
                <div className="mb-8">
                  <p className={`text-xs font-bold uppercase tracking-widest mb-4 ${isLight ? 'text-gray-400' : 'text-slate-500'}`}>Scan to Pay</p>
                  <div className="bg-white p-4 rounded-2xl inline-block shadow-xl">
                    <img src={pkg.qrImage} alt="Payment QR Code" className="w-48 h-48 object-cover rounded-xl" />
                  </div>
                </div>
              ) : (
                <div className={`mb-8 p-6 rounded-2xl border inline-block ${isLight ? 'bg-gray-50 border-gray-200' : 'bg-slate-800/50 border-white/5'}`}>
                  <p className={`text-sm font-medium ${isLight ? 'text-gray-500' : 'text-slate-400'}`}>No QR Code available for this package.</p>
                  <p className={`text-xs mt-1 ${isLight ? 'text-gray-400' : 'text-slate-500'}`}>Please contact the admin for payment details.</p>
                </div>
              )}

              <div className="w-full max-w-sm space-y-4">
                {pendingTxn ? (
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
                    <p className="text-amber-500 font-bold text-sm mb-1">Awaiting Admin Approval</p>
                    <p className="text-amber-500/70 text-xs">Transaction ID: {pendingTxn.transactionId}</p>
                  </div>
                ) : (
                  <>
                    <input 
                      type="text" 
                      value={transactionIdInput}
                      onChange={(e) => setTransactionIdInput(e.target.value)}
                      placeholder="Enter Transaction ID" 
                      className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:border-emerald-500 transition-colors text-center font-mono text-sm ${
                        isLight ? 'bg-gray-50 border-gray-200 text-gray-900 placeholder-gray-400 focus:bg-white' : 'bg-slate-900 border-white/10 text-white placeholder-slate-500 focus:bg-slate-800'
                      }`}
                    />
                    <button 
                      onClick={async () => {
                        if (!transactionIdInput) return setToast({ message: 'Please enter a transaction ID', type: 'error' });
                        try {
                          await submitPayment({ vendorId: vendor.vendorId, packageId: pkg.packageId, transactionId: transactionIdInput, type: 'REGISTRATION' });
                          setToast({ message: 'Payment submitted successfully!', type: 'success' });
                          loadData(vendor.vendorId);
                        } catch (err) {
                          setToast({ message: err.message, type: 'error' });
                        }
                      }}
                      className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold transition-all shadow-lg shadow-emerald-500/20">
                      Submit Payment Details
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* ─── Subscription Status Banner ─── */}
            <section className={`rounded-2xl p-5 border shadow-lg transition-colors ${
              isLight ? 'bg-white border-gray-200 shadow-gray-200/50' : 'glass border-white/5 shadow-black/50'
            }`}>
              {pkg ? (
                <div>
                  <div className="flex items-center justify-between flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl border shadow-sm" style={{ backgroundColor: isLight ? `${vendorColor}10` : `${vendorColor}15`, borderColor: isLight ? `${vendorColor}20` : 'transparent' }}>
                        <Package className="w-5 h-5" style={{ color: vendorColor }} />
                      </div>
                      <div>
                        <h3 className={`text-sm font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>{pkg.name} Plan</h3>
                        <p className={`text-[10px] ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>{pkg.price}</p>
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
                    <SubStat icon={Layers} label="Pages / Album" value={`${pkg.maxPagesPerAlbum}`} isLight={isLight} />
                    <SubStat icon={HardDrive} label="Max Image Size" value={`${pkg.maxImageSizeMB} MB`} isLight={isLight} />
                    <SubStat icon={Clock} label="Today" value={`${subscription.albumsToday} / ${pkg.maxAlbumsPerDay}`}
                      warn={subscription.albumsToday >= pkg.maxAlbumsPerDay} isLight={isLight} />
                    <SubStat icon={Calendar} label="This Month" value={`${subscription.albumsThisMonth} / ${pkg.maxAlbumsPerMonth}`}
                      warn={subscription.albumsThisMonth >= pkg.maxAlbumsPerMonth} isLight={isLight} />
                    <SubStat icon={Calendar} label="Validity" value={`${pkg.albumValidityDays} days`} isLight={isLight} />
                  </div>
                </div>
              ) : (
                <div className={`flex items-center gap-3 p-3 rounded-xl border ${
                  isLight ? 'bg-red-50 border-red-100' : 'bg-red-500/5 border-red-500/10'
                }`}>
                  <AlertCircle className={`w-5 h-5 flex-shrink-0 ${isLight ? 'text-red-500' : 'text-red-400'}`} />
                  <div>
                    <p className={`text-xs font-semibold ${isLight ? 'text-red-600' : 'text-red-400'}`}>No Subscription Package</p>
                    <p className={`text-[10px] mt-0.5 ${isLight ? 'text-red-500' : 'text-slate-500'}`}>Contact your admin to get a package assigned before creating albums.</p>
                  </div>
                </div>
              )}
            </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* ─── Create Album Form (5 cols) ─── */}
          <section className="lg:col-span-5 space-y-6">
            <div className={`rounded-2xl p-6 border shadow-xl transition-all ${
              isLight ? 'bg-white border-gray-200' : 'glass border-white/5 shadow-black/50'
            }`}>
              <h2 className={`text-xs font-bold tracking-wider uppercase mb-5 flex items-center gap-2 ${
                isLight ? 'text-gray-900' : 'text-white'
              }`}>
                <PlusCircle className="w-5 h-5" style={{ color: vendorColor }} /> Create New Album
              </h2>

              <form onSubmit={handleCreateAlbum} className="space-y-4">
                {/* Customer Name */}
                <div className="space-y-1.5">
                  <label className={`text-xs font-semibold block ${isLight ? 'text-gray-600' : 'text-slate-400'}`}>Customer Name / Event *</label>
                  <input type="text" required value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Liam & Olivia Wedding"
                    className={`w-full px-3 py-2 rounded-xl text-xs transition-all shadow-inner focus:outline-none focus:border-vendor-primary ${
                      isLight ? 'bg-gray-50 border border-gray-200 text-gray-900 placeholder:text-gray-400' : 'bg-slate-950/70 border border-slate-800 text-white placeholder:text-slate-600'
                    }`} />
                </div>

                {/* Cover & Back Image Zones */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className={`text-xs font-semibold block ${isLight ? 'text-gray-600' : 'text-slate-400'}`}>Cover Image (Optional)</label>
                    <div onClick={() => coverInputRef.current?.click()} className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all h-24 flex items-center justify-center overflow-hidden relative group ${
                      isLight ? 'border-gray-300 hover:border-gray-400' : 'border-slate-700 hover:border-slate-500'
                    }`}>
                      {coverImage ? (
                        <>
                          <img src={coverImage.dataUrl} className="absolute inset-0 w-full h-full object-cover" alt="Cover" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <span className="text-xs text-white">Change Cover</span>
                          </div>
                        </>
                      ) : (
                        <div className={`text-xs ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>Click to upload cover</div>
                      )}
                    </div>
                    <input ref={coverInputRef} type="file" accept="image/*" onChange={(e) => handleSingleImage(e, setCoverImage)} className="hidden" />
                  </div>
                  <div className="space-y-2">
                    <label className={`text-xs font-semibold block ${isLight ? 'text-gray-600' : 'text-slate-400'}`}>Back Image (Optional)</label>
                    <div onClick={() => backInputRef.current?.click()} className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all h-24 flex items-center justify-center overflow-hidden relative group ${
                      isLight ? 'border-gray-300 hover:border-gray-400' : 'border-slate-700 hover:border-slate-500'
                    }`}>
                      {backImage ? (
                        <>
                          <img src={backImage.dataUrl} className="absolute inset-0 w-full h-full object-cover" alt="Back" />
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                            <span className="text-xs text-white">Change Back</span>
                          </div>
                        </>
                      ) : (
                        <div className={`text-xs ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>Click to upload back</div>
                      )}
                    </div>
                    <input ref={backInputRef} type="file" accept="image/*" onChange={(e) => handleSingleImage(e, setBackImage)} className="hidden" />
                  </div>
                </div>

                {/* Album Pages Upload Zone */}
                <div className="space-y-2 mt-4">
                  <label className={`text-xs font-semibold block flex items-center gap-1 ${isLight ? 'text-gray-600' : 'text-slate-400'}`}>
                    <Image className="w-3.5 h-3.5" style={{ color: vendorColor }} />
                    Upload Album Pages {pkg && <span className={`${isLight ? 'text-gray-400' : 'text-slate-600'}`}>(max {pkg.maxPagesPerAlbum})</span>}
                  </label>

                  {/* Drop zone */}
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all group ${
                      isLight ? 'border-gray-300 hover:border-gray-400 bg-gray-50/50' : 'border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <Upload className={`w-8 h-8 mx-auto mb-2 transition-colors ${isLight ? 'text-gray-400 group-hover:text-gray-500' : 'text-slate-600 group-hover:text-slate-400'}`} />
                    <p className={`text-xs ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>
                      {uploading ? 'Processing...' : 'Drag & drop pages or click to browse'}
                    </p>
                    {pkg && (
                      <p className={`text-[10px] mt-1 ${isLight ? 'text-gray-400' : 'text-slate-600'}`}>Max {pkg.maxImageSizeMB}MB per image • JPG, PNG, PDF</p>
                    )}
                  </div>
                  <input ref={fileInputRef} type="file" accept="image/*,application/pdf" multiple
                    onChange={handleFileSelect} className="hidden" />

                  {/* Preview thumbnails */}
                  {uploadedImages.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] text-slate-400 font-semibold">
                          {uploadedImages.length} image{uploadedImages.length > 1 ? 's' : ''} selected
                          {pkg && uploadedImages.length > pkg.maxPagesPerAlbum && (
                            <span className="text-red-400 ml-1">(exceeds {pkg.maxPagesPerAlbum} limit)</span>
                          )}
                        </span>
                        <button type="button" onClick={() => setUploadedImages([])}
                          className="text-[10px] text-red-400 hover:text-red-300 font-semibold">Clear all</button>
                      </div>
                      <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto">
                        {uploadedImages.map((img, i) => {
                          const sizeMB = (img.sizeBytes / (1024 * 1024)).toFixed(1);
                          const overSize = pkg && img.sizeBytes > pkg.maxImageSizeMB * 1024 * 1024;
                          return (
                            <div key={i} className={`relative group rounded-lg overflow-hidden border ${overSize ? 'border-red-500/50' : 'border-white/10'}`}>
                              {img.file?.type === 'application/pdf' ? (
                                <div className="w-full h-16 bg-slate-800 flex flex-col items-center justify-center text-slate-400">
                                  <span className="text-[10px] font-bold">PDF</span>
                                </div>
                              ) : (
                                <img src={img.dataUrl} alt={img.name} className="w-full h-16 object-cover" />
                              )}
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1">
                                <button type="button" onClick={() => removeImage(i)}
                                  className="p-1 rounded-full bg-red-500/80 hover:bg-red-500 text-white"><X className="w-3 h-3" /></button>
                                <div className="flex gap-2">
                                  <button type="button" onClick={(e) => { e.stopPropagation(); moveImage(i, -1); }} disabled={i === 0}
                                    className="p-1 rounded-full bg-slate-800 text-white disabled:opacity-30">{'<'}</button>
                                  <button type="button" onClick={(e) => { e.stopPropagation(); moveImage(i, 1); }} disabled={i === uploadedImages.length - 1}
                                    className="p-1 rounded-full bg-slate-800 text-white disabled:opacity-30">{'>'}</button>
                                </div>
                              </div>
                              <span className={`absolute bottom-0 inset-x-0 text-center text-[8px] py-0.5 ${overSize ? 'bg-red-900/90 text-red-300' : 'bg-black/70 text-slate-400'}`}>
                                {sizeMB}MB • Pg {i + 1}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Pincode will be auto-generated */}
                <div className="p-3 rounded-xl bg-slate-900/50 border border-white/5">
                  <p className="text-[10px] text-slate-500 flex items-center gap-1">
                    <QrCode className="w-3 h-3" /> Pincode & QR will be auto-generated from your studio name
                  </p>
                </div>

                <button type="submit" disabled={!pkg}
                  className="w-full mt-2 py-3 rounded-xl text-xs font-bold text-white shadow-lg active:scale-[0.98] transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background: `linear-gradient(to right, ${vendorColor}, ${vendorColor}cc)`,
                    boxShadow: `0 8px 24px ${vendorColor}30`
                  }}>
                  Create & Publish Album
                </button>
              </form>
            </div>
          </section>

          {/* ─── Albums List (7 cols) ─── */}
          <section className="lg:col-span-7 space-y-6">
            <div className={`rounded-2xl p-6 border shadow-xl flex flex-col transition-all ${
              isLight ? 'bg-white border-gray-200' : 'glass border-white/5 shadow-black/50'
            }`}>
              <h2 className={`text-sm font-bold tracking-wider uppercase mb-5 ${isLight ? 'text-gray-900' : 'text-white'}`}>
                Active Albums ({albums.length})
              </h2>

              {albums.length === 0 ? (
                <div className={`text-center py-16 border border-dashed rounded-2xl ${isLight ? 'border-gray-300 bg-gray-50' : 'border-slate-800'}`}>
                  <Compass className={`w-8 h-8 mx-auto mb-3 ${isLight ? 'text-gray-400' : 'text-slate-600'}`} />
                  <p className={`text-xs italic ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>No albums yet. Upload photos and create your first!</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                  {albums.map((album) => {
                    const isExpired = album.expiresAt && new Date(album.expiresAt) < new Date();
                    const expiryDate = album.expiresAt ? new Date(album.expiresAt).toLocaleDateString() : 'N/A';

                    return (
                      <div key={album.pincode}
                        className={`p-4 rounded-xl border transition-all duration-300 ${
                          isExpired ? (isLight ? 'bg-red-50 border-red-200 opacity-70' : 'bg-slate-900/50 border-red-500/20 opacity-70') : 
                          (isLight ? 'bg-gray-50 border-gray-200 hover:border-gray-300' : 'bg-slate-900/50 border-white/5 hover:border-vendor-primary/30')
                        }`}>
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 pr-4">
                            <div className="flex items-center gap-2">
                              <h3 className={`text-xs font-bold truncate ${isLight ? 'text-gray-900' : 'text-white'}`}>{album.customerName}</h3>
                              {isExpired && (
                                <span className={`text-[9px] border px-1.5 py-0.5 rounded-full font-semibold ${
                                  isLight ? 'text-red-600 bg-red-100 border-red-200' : 'text-red-400 bg-red-500/10 border-red-500/20'
                                }`}>Expired</span>
                              )}
                            </div>
                            <div className="flex gap-2 items-center mt-1.5 flex-wrap">
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border"
                                style={{ color: vendorColor, backgroundColor: isLight ? `${vendorColor}10` : `${vendorColor}15`, borderColor: isLight ? `${vendorColor}20` : 'transparent' }}>
                                {album.pincode}
                              </span>
                              <span className={`text-[10px] ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>{album.images.length} photos</span>
                              <span className={`text-[10px] ${isLight ? 'text-gray-400' : 'text-slate-600'}`}>Expires: {expiryDate}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {/* Copy Link */}
                            <button onClick={() => { copyToClipboard(`${window.location.origin}/album/${album.pincode}`); }}
                              className={`p-2 rounded-lg transition-all border ${
                                isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-600 border-gray-200' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-white/5'
                              }`} title="Copy Link">
                              {copiedCode === `${window.location.origin}/album/${album.pincode}` ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                            {/* QR Code button */}
                            <button onClick={() => setQrAlbum(album)}
                              className={`p-2 rounded-lg transition-all border ${
                                isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-600 border-gray-200' : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-white/5'
                              }`} title="Show QR Code">
                              <QrCode className="w-3.5 h-3.5" />
                            </button>
                            {/* View */}
                            {!isExpired && (
                              <button onClick={() => window.open(`/album/${album.pincode}`, '_blank')}
                                className="flex items-center gap-1 px-3 py-2 text-[10px] font-bold text-white rounded-lg transition-all"
                                style={{ backgroundColor: vendorColor }}>
                                <ExternalLink className="w-3 h-3" /> View
                              </button>
                            )}
                            {/* Edit */}
                            {!isExpired && (
                              <button onClick={() => setEditingAlbum(album)}
                                className={`flex items-center gap-1 px-3 py-2 text-[10px] font-bold rounded-lg transition-all border ${
                                  isLight ? 'bg-gray-800 hover:bg-gray-900 text-white border-transparent' : 'bg-slate-800 hover:bg-slate-700 text-white border-white/5'
                                }`}>
                                Manage Photos
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        </div>
        </>
        )}
      </main>

      {/* ─── QR Code Modal ─── */}
      {qrAlbum && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
          style={{ backgroundColor: isLight ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
          onClick={() => setQrAlbum(null)}>
          <div className={`w-full max-w-xs border rounded-2xl p-6 shadow-2xl animate-scale-in text-center ${
            isLight ? 'bg-white border-gray-200' : 'bg-slate-900 border-white/10'
          }`}
            onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setQrAlbum(null)}
              className={`absolute top-4 right-4 p-1.5 rounded-lg transition-colors ${
                isLight ? 'bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-900' : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white'
              }`}>
              <X className="w-4 h-4" />
            </button>

            <h3 className={`text-sm font-bold mb-1 ${isLight ? 'text-gray-900' : 'text-white'}`}>{qrAlbum.customerName}</h3>
            <p className={`text-[10px] mb-4 ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>Scan QR or use code: <span className="font-mono font-bold" style={{ color: vendorColor }}>{qrAlbum.pincode}</span></p>

            <div id={`qr-container-${qrAlbum.pincode}`} className={`p-4 rounded-xl inline-block mx-auto ${isLight ? 'bg-gray-50' : 'bg-white'}`}>
              <QRCodeSVG
                value={`${window.location.origin}/album/${qrAlbum.pincode}`}
                size={200}
                level="H"
                fgColor={vendorColor}
                bgColor={isLight ? '#f9fafb' : '#ffffff'}
              />
            </div>

            <div className="mt-4 flex gap-2">
              <button onClick={() => { copyToClipboard(qrAlbum.pincode); }}
                className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                  isLight ? 'bg-gray-100 hover:bg-gray-200 border-gray-200 text-gray-700' : 'bg-slate-800 hover:bg-slate-700 border-white/5 text-slate-200'
                }`}>
                <Copy className="w-3.5 h-3.5" /> Copy Code
              </button>
              <button onClick={() => downloadQR(qrAlbum.pincode)}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-white transition-all"
                style={{ backgroundColor: vendorColor }}>
                <Download className="w-3.5 h-3.5" /> Download
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Edit Album Modal */}
      {editingAlbum && (
        <EditAlbumModal
          album={editingAlbum}
          vendor={vendor}
          pkg={pkg}
          onClose={() => setEditingAlbum(null)}
          onUpdate={() => loadData(vendor.vendorId)}
          setToast={setToast}
        />
      )}
    </div>
  );
}

// ─── Sub-stat component ──────────────────────────────────────────
function SubStat({ icon: Icon, label, value, warn, isLight }) {
  return (
    <div className={`p-3 rounded-xl border ${
      warn 
        ? (isLight ? 'bg-red-50 border-red-200' : 'bg-red-500/5 border-red-500/20') 
        : (isLight ? 'bg-gray-50 border-gray-200' : 'bg-slate-900/50 border-white/5')
    }`}>
      <div className="flex items-center gap-1.5 mb-1">
        <Icon className={`w-3 h-3 ${warn ? (isLight ? 'text-red-500' : 'text-red-400') : (isLight ? 'text-gray-400' : 'text-slate-500')}`} />
        <span className={`text-[9px] font-semibold uppercase tracking-wide ${isLight ? 'text-gray-500' : 'text-slate-500'}`}>{label}</span>
      </div>
      <p className={`font-mono font-bold ${
        warn ? (isLight ? 'text-red-600' : 'text-red-400') : (isLight ? 'text-gray-900' : 'text-white')
      }`}>{value}</p>
    </div>
  );
}
