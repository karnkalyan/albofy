import React, { useState } from 'react';
import { Phone, MapPin, Share2, Info, X } from 'lucide-react';

export default function VendorHeader({ vendor }) {
  const [showDetails, setShowDetails] = useState(false);

  if (!vendor) return null;

  return (
    <header className="w-full relative z-40 bg-slate-900/40 border-b border-white/5 backdrop-blur-md px-6 py-4">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        {/* Brand Details */}
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/10 bg-slate-900 flex-shrink-0 shadow-lg shadow-black/30">
            {vendor.logoUrl ? (
              <img src={vendor.logoUrl} alt={vendor.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-vendor-primary/10 text-vendor-primary font-bold text-lg">
                {vendor.name.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-bold text-white tracking-tight leading-none m-0">{vendor.name}</h1>
              <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-vendor-primary/10 border border-vendor-primary/20 text-vendor-primary">
                PRO PARTNER
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 italic font-light">
              "{vendor.promotionalText}"
            </p>
          </div>
        </div>

        {/* Action Panel */}
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowDetails(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-white/5 text-xs font-semibold text-slate-200 transition-all hover:text-white"
          >
            <Info className="w-3.5 h-3.5" /> Info
          </button>
          
          <button 
            onClick={() => {
              navigator.clipboard.writeText(window.location.href);
              alert("Album URL copied to clipboard!");
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-vendor-primary hover:bg-vendor-secondary text-xs font-semibold text-white shadow-lg shadow-vendor-primary/25 transition-all"
          >
            <Share2 className="w-3.5 h-3.5" /> Share Album
          </button>
        </div>
      </div>

      {/* Info Modal Drawer */}
      {showDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-white/10 rounded-2xl p-6 shadow-2xl relative">
            <button 
              onClick={() => setShowDetails(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            
            <div className="flex items-center gap-4 mb-6">
              <img src={vendor.logoUrl} alt={vendor.name} className="w-14 h-14 rounded-xl object-cover border border-white/10 shadow-md" />
              <div>
                <h3 className="text-md font-bold text-white leading-tight">{vendor.name}</h3>
                <p className="text-xs text-vendor-primary font-medium mt-0.5">Official Photography Partner</p>
              </div>
            </div>

            <div className="space-y-4 text-sm text-slate-300">
              <div className="flex gap-3 items-start">
                <MapPin className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">Studio Address</h4>
                  <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">{vendor.address}</p>
                </div>
              </div>

              <div className="flex gap-3 items-start">
                <Phone className="w-5 h-5 text-slate-500 flex-shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wide">Contact Phone</h4>
                  <a href={`tel:${vendor.contactPhone}`} className="text-xs text-vendor-primary hover:underline mt-0.5 block">{vendor.contactPhone}</a>
                </div>
              </div>

              <div className="pt-4 border-t border-white/5 text-center">
                <p className="text-[11px] text-slate-500">
                  Are you happy with the photobook? Leave a review or contact us for your own custom collections.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
