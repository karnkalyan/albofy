import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { X, Info, AlertCircle, ExternalLink, Phone, MapPin, Share2, Download } from 'lucide-react';
import { getAlbum } from '../data/mockStore';
import AlbumBook from '../components/AlbumBook';

// ─── Helpers ────────────────────────────────────────────────────
function hexToHSL(hex) {
  let r = 0, g = 0, b = 0;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else if (hex.length === 7) {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0, l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function buildVendorPalette(themeColor) {
  const { h, s, l } = hexToHSL(themeColor);
  return {
    '--vendor-primary': themeColor,
    '--vendor-primary-light': `hsl(${h}, ${Math.min(s + 10, 100)}%, ${Math.min(l + 15, 90)}%)`,
    '--vendor-primary-dark': `hsl(${h}, ${s}%, ${Math.max(l - 15, 10)}%)`,
    '--vendor-primary-glow': `hsla(${h}, ${s}%, ${l}%, 0.25)`,
    '--vendor-primary-subtle': `hsla(${h}, ${s}%, ${l}%, 0.08)`,
    '--vendor-secondary': themeColor + 'e0',
    '--vendor-accent': themeColor + 'cc',
  };
}

async function fetchImageAsBlob(url) {
  const response = await fetch(url);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// ─── Download Screen ────────────────────────────────────────────
function DownloadScreen({ progress, total, vendorPalette }) {
  const pct = total > 0 ? Math.round((progress / total) * 100) : 0;
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#111113] px-4">
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full blur-[120px] opacity-20 pointer-events-none"
        style={{ backgroundColor: vendorPalette['--vendor-primary'] || '#a3a3a3' }}
      />
      <div className="relative z-10 flex flex-col items-center max-w-md w-full">
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-lg"
          style={{ backgroundColor: vendorPalette['--vendor-primary-subtle'] || 'rgba(163,163,163,0.08)' }}
        >
          <Download className="w-7 h-7 animate-pulse" style={{ color: vendorPalette['--vendor-primary'] || '#a3a3a3' }} />
        </div>
        <h2 className="text-xl font-bold text-white tracking-tight text-center">Preparing your album</h2>
        <p className="text-sm text-zinc-400 mt-2 text-center">
          Please wait while we download your photos for the best viewing experience
        </p>
        <div className="w-full mt-8">
          <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500 ease-out"
              style={{
                width: `${pct}%`,
                background: `linear-gradient(90deg, ${vendorPalette['--vendor-primary-dark'] || '#555'}, ${vendorPalette['--vendor-primary'] || '#a3a3a3'})`,
              }}
            />
          </div>
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-zinc-500">{progress} of {total} photos</span>
            <span className="text-xs font-semibold" style={{ color: vendorPalette['--vendor-primary'] || '#a3a3a3' }}>
              {pct}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Vendor Info Modal ──────────────────────────────────────────
function VendorInfoModal({ vendor, vendorPalette, onClose, onOpenVendorPage }) {
  if (!vendor) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in"
      style={{ backgroundColor: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#1a1a1e] border border-white/10 rounded-2xl p-6 shadow-2xl relative animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button onClick={onClose} className="absolute top-4 right-4 p-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors">
          <X className="w-4 h-4" />
        </button>
        <div className="flex items-center gap-4 mb-5">
          <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/10 bg-zinc-900 flex-shrink-0 shadow-md">
            {vendor.logoUrl ? (
              <img src={vendor.logoUrl} alt={vendor.name} className="w-full h-full object-cover" />
            ) : (
              <div
                className="w-full h-full flex items-center justify-center font-bold text-lg"
                style={{ backgroundColor: vendorPalette['--vendor-primary-subtle'], color: vendorPalette['--vendor-primary'] }}
              >
                {vendor.name.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <h3 className="text-base font-bold text-white leading-tight">{vendor.name}</h3>
            <p className="text-xs mt-0.5" style={{ color: vendorPalette['--vendor-primary'] }}>Photography Studio</p>
          </div>
        </div>
        <div className="space-y-3 text-sm mb-5">
          {vendor.address && (
            <div className="flex gap-3 items-start p-3 rounded-xl bg-zinc-900/60 border border-white/5">
              <MapPin className="w-4 h-4 text-zinc-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wide">Address</p>
                <p className="text-xs text-zinc-300 mt-0.5 leading-relaxed">{vendor.address}</p>
              </div>
            </div>
          )}
          {vendor.contactPhone && (
            <div className="flex gap-3 items-start p-3 rounded-xl bg-zinc-900/60 border border-white/5">
              <Phone className="w-4 h-4 text-zinc-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wide">Phone</p>
                <a href={`tel:${vendor.contactPhone}`} className="text-xs mt-0.5 block hover:underline" style={{ color: vendorPalette['--vendor-primary'] }}>
                  {vendor.contactPhone}
                </a>
              </div>
            </div>
          )}
        </div>
        <button
          onClick={onOpenVendorPage}
          className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98]"
          style={{ backgroundColor: vendorPalette['--vendor-primary'], boxShadow: `0 8px 24px ${vendorPalette['--vendor-primary-glow']}` }}
        >
          <ExternalLink className="w-4 h-4" /> View Studio Details
        </button>
      </div>
    </div>
  );
}

// ─── Main AlbumPage ─────────────────────────────────────────────
export default function AlbumPage() {
  const { pincode } = useParams();
  const navigate = useNavigate();

  const [album, setAlbum] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [dlProgress, setDlProgress] = useState(0);
  const [dlTotal, setDlTotal] = useState(0);
  const [cachedImages, setCachedImages] = useState(null);
  const [showVendorModal, setShowVendorModal] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchAlbum = async () => {
      try {
        const data = await getAlbum(pincode);
        if (mounted) { setAlbum(data); setLoading(false); }
      } catch (e) {
        if (mounted) setLoading(false);
      }
    };
    fetchAlbum();
    return () => { mounted = false; };
  }, [pincode]);

  const vendorPalette = useMemo(() => {
    if (!album?.vendor?.themeColor) return buildVendorPalette('#a3a3a3');
    return buildVendorPalette(album.vendor.themeColor);
  }, [album]);

  useEffect(() => {
    if (!album || !album.images || album.images.length === 0) return;
    const cacheKey = `albofy_album_${pincode}_assets`;
    const cached = localStorage.getItem(cacheKey);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        const coverMatches = parsed.coverUrl === album.coverImage;
        const backMatches = parsed.backUrl === album.backImage;
        const cachedPageUrls = parsed.pageUrls || [];
        const pagesMatch = cachedPageUrls.length === album.images.length &&
                           album.images.every((img, idx) => cachedPageUrls[idx] === img.url);

        if (coverMatches && backMatches && pagesMatch) {
          setCachedImages(parsed);
          return;
        }
      } catch { }
    }
    setDownloading(true);
    setDlTotal(album.images.length + (album.coverImage ? 1 : 0) + (album.backImage ? 1 : 0));
    setDlProgress(0);
    let cancelled = false;
    const downloadAll = async () => {
      let progress = 0;
      const fetchBlob = async (url) => {
        if (!url) return null;
        const base = import.meta.env.VITE_ASSET_BASE_URL || '';
        let resolvedBase = base;
        if (base.startsWith('http://localhost') || base.startsWith('http://127.0.0.1')) {
          resolvedBase = base.replace('localhost', window.location.hostname).replace('127.0.0.1', window.location.hostname);
        }
        const fullUrl = url.startsWith('http://') || url.startsWith('https://') ? url : `${resolvedBase}${url}`;
        try {
          const b = await fetchImageAsBlob(fullUrl);
          progress++;
          if (!cancelled) setDlProgress(progress);
          return b;
        } catch {
          progress++;
          if (!cancelled) setDlProgress(progress);
          return fullUrl;
        }
      };
      const cover = await fetchBlob(album.coverImage);
      if (cancelled) return;
      const back = await fetchBlob(album.backImage);
      if (cancelled) return;
      const pages = [];
      for (let i = 0; i < album.images.length; i++) {
        if (cancelled) return;
        const b = await fetchBlob(album.images[i].url);
        pages.push(b);
      }
      if (!cancelled) {
        const result = {
          cover,
          back,
          pages,
          coverUrl: album.coverImage,
          backUrl: album.backImage,
          pageUrls: album.images.map(img => img.url)
        };
        try { localStorage.setItem(cacheKey, JSON.stringify(result)); } catch { }
        setCachedImages(result);
        setDownloading(false);
      }
    };
    downloadAll();
    return () => { cancelled = true; };
  }, [album, pincode]);

  const handleCloseSession = useCallback(() => {
    localStorage.removeItem(`albofy_album_${pincode}_assets`);
    navigate('/');
  }, [pincode, navigate]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#111113] text-white">
        <div className="relative w-14 h-14">
          <div className="w-14 h-14 rounded-full border-[3px] border-zinc-800 border-t-zinc-400 animate-spin" />
        </div>
        <p className="text-xs text-zinc-500 mt-5 tracking-widest uppercase font-semibold animate-pulse">Loading album…</p>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#111113] text-white px-4">
        <div className="glass rounded-2xl p-8 max-w-md w-full border border-white/10 text-center flex flex-col items-center shadow-2xl animate-fade-in-up">
          <div className="p-4 bg-red-500/10 rounded-full border border-red-500/20 mb-4">
            <AlertCircle className="w-9 h-9 text-red-400" />
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">Album Not Found</h2>
          <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
            The pincode <span className="font-bold text-zinc-200">"{pincode}"</span> does not match any album.
          </p>
          <button onClick={() => navigate('/')} className="mt-6 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-all border border-white/5 w-full">
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (album.expiresAt && new Date(album.expiresAt) < new Date()) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#111113] text-white px-4" style={vendorPalette}>
        <div className="glass rounded-2xl p-8 max-w-md w-full border border-white/10 text-center flex flex-col items-center shadow-2xl animate-fade-in-up">
          <div className="p-4 rounded-full border mb-4" style={{ backgroundColor: 'var(--vendor-primary-subtle)', borderColor: 'var(--vendor-primary-glow)' }}>
            <AlertCircle className="w-9 h-9" style={{ color: 'var(--vendor-primary)' }} />
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight">Album Expired</h2>
          <p className="text-xs text-zinc-400 mt-2 leading-relaxed">
            The digital album for <span className="font-bold text-zinc-200">"{album.customerName}"</span> has expired.
          </p>
          <button onClick={() => navigate('/')} className="mt-6 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-all border border-white/5 w-full">
            Go to Home
          </button>
        </div>
      </div>
    );
  }

  if (downloading || !cachedImages) {
    return <DownloadScreen progress={dlProgress} total={dlTotal} vendorPalette={vendorPalette} />;
  }

  // ── Album ready ──────────────────────────────────────────────────────────
  return (
    <div
      className="min-h-screen bg-[#111113] flex flex-col transition-all duration-500 relative"
      style={vendorPalette}
    >
      {/* Ambient top glow */}
      <div
        className="absolute top-0 inset-x-0 h-[500px] pointer-events-none opacity-[0.12] transition-all duration-700"
        style={{ background: `radial-gradient(ellipse at 50% -80px, ${vendorPalette['--vendor-primary']} 0%, transparent 65%)` }}
      />

      {/* ─── Top Bar ─────────────────────────────────────────────────────── */}
      <header className="w-full relative z-40 px-4 py-3 flex items-center justify-between flex-shrink-0">
        <button
          onClick={handleCloseSession}
          className="flex items-center gap-2 px-3 py-2 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-white/5 text-xs font-medium text-zinc-400 hover:text-white transition-all"
          title="Close album & end session"
        >
          <X className="w-4 h-4" />
          <span className="hidden sm:inline">Close</span>
        </button>
        <div className="flex items-center gap-2">
          {album.vendor && (
            <button
              onClick={() => setShowVendorModal(true)}
              className="p-2.5 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-white/5 transition-all group"
              title="Studio info"
            >
              <Info className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
            </button>
          )}
          <button
            onClick={() => navigator.clipboard.writeText(window.location.href)}
            className="p-2.5 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-white/5 transition-all group"
            title="Copy album link"
          >
            <Share2 className="w-4 h-4 text-zinc-400 group-hover:text-white transition-colors" />
          </button>
        </div>
      </header>

      {/* ─── Album Viewer — edge-to-edge, no max-width, no side padding ─── */}
      <main className="flex-grow w-full flex flex-col items-center justify-center z-10 relative">
        <AlbumBook
          coverImage={cachedImages?.cover}
          backImage={cachedImages?.back}
          images={cachedImages?.pages || []}
          customerName={album.customerName}
          vendorPalette={vendorPalette}
        />
      </main>

      {/* ─── Footer ──────────────────────────────────────────────────────── */}
      <footer className="w-full py-4 border-t border-white/5 bg-[#111113]/60 text-center text-[10px] text-zinc-600 z-10 flex-shrink-0">
        Powered by Albofy · <span className="text-emerald-500/40">scan · watch · feel</span>
      </footer>

      {showVendorModal && album.vendor && (
        <VendorInfoModal
          vendor={album.vendor}
          vendorPalette={vendorPalette}
          onClose={() => setShowVendorModal(false)}
          onOpenVendorPage={() => { setShowVendorModal(false); navigate(`/vendor/${album.vendor.vendorId}`); }}
        />
      )}
    </div>
  );
}