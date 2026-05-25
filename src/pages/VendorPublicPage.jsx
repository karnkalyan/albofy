import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, Globe, Mail, Camera, ExternalLink } from 'lucide-react';
import { getVendor } from '../data/mockStore';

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

export default function VendorPublicPage() {
  const { vendorId } = useParams();
  const navigate = useNavigate();
  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchVendor = async () => {
      try {
        const data = await getVendor(vendorId);
        if (mounted) {
          setVendor(data);
          setLoading(false);
        }
      } catch (e) {
        if (mounted) setLoading(false);
      }
    };
    fetchVendor();
    return () => { mounted = false; };
  }, [vendorId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#111113] text-white">
        <div className="w-12 h-12 rounded-full border-[3px] border-zinc-800 border-t-zinc-400 animate-spin" />
        <p className="text-xs text-zinc-500 mt-4 tracking-widest uppercase font-semibold animate-pulse">
          Loading studio…
        </p>
      </div>
    );
  }

  if (!vendor) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen bg-[#111113] text-white px-4">
        <div className="glass rounded-2xl p-8 max-w-md w-full border border-white/10 text-center flex flex-col items-center shadow-2xl">
          <Camera className="w-10 h-10 text-zinc-500 mb-4" />
          <h2 className="text-lg font-bold text-white">Studio Not Found</h2>
          <p className="text-xs text-zinc-400 mt-2">This studio profile doesn't exist or has been removed.</p>
          <button
            onClick={() => navigate(-1)}
            className="mt-6 flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-white transition-all border border-white/5 w-full"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>
        </div>
      </div>
    );
  }

  const themeColor = vendor.themeColor || '#a3a3a3';
  const { h, s, l } = hexToHSL(themeColor);
  const palette = {
    primary: themeColor,
    light: `hsl(${h}, ${Math.min(s + 10, 100)}%, ${Math.min(l + 15, 90)}%)`,
    dark: `hsl(${h}, ${s}%, ${Math.max(l - 15, 10)}%)`,
    glow: `hsla(${h}, ${s}%, ${l}%, 0.25)`,
    subtle: `hsla(${h}, ${s}%, ${l}%, 0.08)`,
    subtleBorder: `hsla(${h}, ${s}%, ${l}%, 0.15)`,
  };

  return (
    <div className="min-h-screen bg-[#111113] text-white relative">
      {/* Ambient glow */}
      <div
        className="absolute top-0 inset-x-0 h-[500px] pointer-events-none opacity-[0.15]"
        style={{
          background: `radial-gradient(ellipse at 50% -60px, ${themeColor} 0%, transparent 60%)`
        }}
      />

      {/* Top bar */}
      <header className="relative z-10 w-full px-4 py-3">
        <div className="max-w-3xl mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-white transition-colors px-3 py-2 rounded-xl bg-zinc-900/60 hover:bg-zinc-800 border border-white/5"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </div>
      </header>

      {/* Main content */}
      <main className="relative z-10 max-w-3xl mx-auto px-4 pb-16">
        {/* Hero card */}
        <div className="mt-6 rounded-2xl overflow-hidden border border-white/10 bg-[#1a1a1e] shadow-2xl">
          {/* Cover gradient bar */}
          <div
            className="h-28 w-full relative"
            style={{
              background: `linear-gradient(135deg, ${palette.dark} 0%, ${palette.primary} 50%, ${palette.light} 100%)`
            }}
          />

          {/* Logo & name */}
          <div className="px-6 pb-6 relative">
            <div className="flex items-end gap-4 -mt-10">
              <div className="w-20 h-20 rounded-2xl overflow-hidden border-4 border-[#1a1a1e] bg-zinc-900 flex-shrink-0 shadow-xl">
                {vendor.logoUrl ? (
                  <img src={vendor.logoUrl} alt={vendor.name} className="w-full h-full object-cover" />
                ) : (
                  <div
                    className="w-full h-full flex items-center justify-center font-bold text-2xl"
                    style={{ backgroundColor: palette.subtle, color: palette.primary }}
                  >
                    {vendor.name.charAt(0)}
                  </div>
                )}
              </div>
              <div className="pb-1 flex-1 min-w-0">
                <h1 className="text-xl font-bold text-white leading-tight truncate">{vendor.name}</h1>
                <p className="text-xs mt-1" style={{ color: palette.primary }}>
                  Photography Studio
                </p>
              </div>
            </div>

            {/* Promotional text */}
            {vendor.promotionalText && (
              <p className="text-sm text-zinc-400 mt-5 leading-relaxed">
                {vendor.promotionalText}
              </p>
            )}
          </div>
        </div>

        {/* Contact cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
          {/* Address */}
          {vendor.address && (
            <a
              href={`https://maps.google.com/?q=${encodeURIComponent(vendor.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex gap-4 items-start p-4 rounded-2xl bg-[#1a1a1e] border border-white/5 hover:border-white/10 transition-all"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: palette.subtle }}
              >
                <MapPin className="w-5 h-5" style={{ color: palette.primary }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wide">Studio Address</p>
                <p className="text-sm text-zinc-300 mt-1 leading-relaxed">{vendor.address}</p>
                <span className="inline-flex items-center gap-1 text-[11px] mt-2 group-hover:underline" style={{ color: palette.primary }}>
                  Open in Maps <ExternalLink className="w-3 h-3" />
                </span>
              </div>
            </a>
          )}

          {/* Phone */}
          {vendor.contactPhone && (
            <a
              href={`tel:${vendor.contactPhone}`}
              className="group flex gap-4 items-start p-4 rounded-2xl bg-[#1a1a1e] border border-white/5 hover:border-white/10 transition-all"
            >
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: palette.subtle }}
              >
                <Phone className="w-5 h-5" style={{ color: palette.primary }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-semibold text-zinc-500 uppercase tracking-wide">Contact Phone</p>
                <p className="text-sm mt-1 group-hover:underline" style={{ color: palette.primary }}>
                  {vendor.contactPhone}
                </p>
                <span className="text-[11px] text-zinc-500 mt-1 block">Tap to call</span>
              </div>
            </a>
          )}
        </div>

        {/* CTA */}
        <div className="mt-6 p-5 rounded-2xl border bg-[#1a1a1e] border-white/5 text-center">
          <p className="text-sm text-zinc-400 leading-relaxed">
            Interested in booking a session with <span className="text-white font-semibold">{vendor.name}</span>?
          </p>
          <a
            href={`tel:${vendor.contactPhone}`}
            className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white transition-all hover:opacity-90 active:scale-[0.98]"
            style={{
              backgroundColor: palette.primary,
              boxShadow: `0 8px 24px ${palette.glow}`,
            }}
          >
            <Phone className="w-4 h-4" /> Contact Studio
          </a>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full py-4 border-t border-white/5 text-center text-[10px] text-zinc-600">
        Powered by Albofy · <span className="text-emerald-500/40">scan · watch · feel</span>
      </footer>
    </div>
  );
}
