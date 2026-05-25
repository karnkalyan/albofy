import React, { useRef, useEffect, useState, useCallback } from 'react';
import { PageFlip } from 'page-flip';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';

const resolveUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  const base = import.meta.env.VITE_ASSET_BASE_URL || '';
  if (base.startsWith('http://localhost') || base.startsWith('http://127.0.0.1')) {
    const resolvedBase = base.replace('localhost', window.location.hostname).replace('127.0.0.1', window.location.hostname);
    return `${resolvedBase}${url}`;
  }
  return `${base}${url}`;
};

export default function AlbumBook({
  coverImage,
  backImage,
  images = [],
  customerName = 'Photobook',
  vendorPalette = {},
  isEmbedded = false,
}) {
  const wrapperRef = useRef(null);  // measures true rendered width
  const containerRef = useRef(null);  // page-flip target
  const flipRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [bookState, setBookState] = useState('read');
  const [isMobileMode, setIsMobileMode] = useState(window.innerWidth < 768);
  const flipSoundRef = useRef(new Audio('/page.mp3'));

  const primaryColor = vendorPalette['--vendor-primary'] || '#a3a3a3';

  // ─── Core init ────────────────────────────────────────────────────────────
  useEffect(() => {
    const el = containerRef.current;
    if (!el || images.length === 0) return;

    const firstImg = resolveUrl(coverImage || images[0]);

    const initFlip = (imgWidth, imgHeight) => {
      const timer = setTimeout(() => {
        el.innerHTML = '';

        const createPage = (innerHtml, isHard = false) => {
          const div = document.createElement('div');
          div.className = 'pf-page';
          div.style.cssText = 'overflow:hidden;background:#111113;';
          if (isHard) div.setAttribute('data-density', 'hard');
          div.innerHTML = innerHtml;
          el.appendChild(div);
          return div;
        };

        const imgStyle =
          'position:absolute;top:0;left:0;width:100%;height:100%;object-fit:contain;display:block;';

        const pageWrap = (content) =>
          `<div style="position:relative;width:100%;height:100%;background:#111113;overflow:hidden">${content}</div>`;

        const renderSrc = (src) => {
          if (!src) return '';
          const fullSrc = resolveUrl(src);
          const isPdf =
            typeof fullSrc === 'string' &&
            (fullSrc.includes('application/pdf') || fullSrc.endsWith('.pdf'));
          if (isPdf) {
            return `<iframe src="${fullSrc}#toolbar=0&navpanes=0&scrollbar=0"
              style="position:absolute;top:0;left:0;width:100%;height:100%;border:none;pointer-events:none;"
              scrolling="no"></iframe>`;
          }
          return `<img src="${fullSrc}" style="${imgStyle}" draggable="false" />`;
        };

        const frontImg = coverImage || images[0];
        const backImg = backImage || images[images.length - 1];

        createPage(pageWrap(renderSrc(frontImg)), true);
        images.forEach((src) => createPage(pageWrap(renderSrc(src))));
        if (images.length % 2 !== 0) createPage(pageWrap(''));
        createPage(pageWrap(renderSrc(backImg)), true);

        // ── Explicit pixel sizing ─────────────────────────────────────────
        // Measure the wrapper's ACTUAL rendered width (after the parent's
        // layout has settled) — this is the full viewport width now that
        // AlbumPage no longer applies max-width or horizontal padding.
        const isMobile = window.innerWidth < 768;
        let wrapperW = wrapperRef.current?.offsetWidth || window.innerWidth;
        if (wrapperW < 200 && wrapperRef.current?.parentElement) {
          wrapperW = wrapperRef.current.parentElement.offsetWidth || window.innerWidth;
        }
        if (wrapperW < 200) {
          wrapperW = window.innerWidth;
        }

        // available space limits
        const padX = isMobile ? 24 : 64;
        const padY = isMobile ? 220 : 260; // safe margin for header, footer, controls

        const maxW = Math.max(200, window.innerWidth - padX);
        const maxH = Math.max(200, window.innerHeight - padY);

        let pageW, pageH;
        if (isMobile) {
          pageW = Math.min(maxW, wrapperW);
          pageH = Math.round(pageW * imgHeight / imgWidth);
          if (pageH > maxH) {
            pageH = maxH;
            pageW = Math.round(pageH * imgWidth / imgHeight);
          }
        } else {
          const pageW_limitByWidth = Math.floor(maxW / 2);
          const pageW_limitByHeight = Math.floor(maxH * imgWidth / imgHeight);
          pageW = Math.min(pageW_limitByWidth, pageW_limitByHeight);
          pageH = Math.round(pageW * imgHeight / imgWidth);
        }

        const totalW = isMobile ? pageW : pageW * 2;

        el.style.width = `${totalW}px`;
        el.style.height = `${pageH}px`;
        el.style.aspectRatio = '';
        el.style.maxHeight = '';

        const pageElements = el.querySelectorAll('.pf-page');

        const pf = new PageFlip(el, {
          width: pageW,
          height: pageH,
          size: 'fixed',
          drawShadow: true,
          flippingTime: 700,
          usePortrait: isMobile,
          showCover: true,
          mobileScrollSupport: false,
          maxShadowOpacity: 0.4,
          showPageCorners: true,
          useMouseEvents: true,
          swipeDistance: 30,
          autoSize: false,
          startZIndex: 10,
        });

        pf.loadFromHTML(Array.from(pageElements));

        pf.on('flip', (e) => setCurrentPage(e.data));
        pf.on('changeState', (e) => {
          setBookState(e.data);
          if (e.data === 'flipping' && flipSoundRef.current) {
            flipSoundRef.current.currentTime = 0;
            flipSoundRef.current.play().catch(() => { });
          }
        });

        setTotalPages(pf.getPageCount());
        flipRef.current = pf;
      }, 150);

      return timer;
    };

    let timerId = null;
    const isPdf =
      typeof firstImg === 'string' &&
      (firstImg.includes('application/pdf') || firstImg.endsWith('.pdf'));

    if (isPdf) {
      timerId = initFlip(550, 733);
    } else {
      const img = new Image();
      img.onload = () => { timerId = initFlip(img.naturalWidth || 550, img.naturalHeight || 733); };
      img.onerror = () => { timerId = initFlip(550, 733); };
      img.src = firstImg;
    }

    return () => {
      if (timerId) clearTimeout(timerId);
      if (flipRef.current) { flipRef.current.destroy(); flipRef.current = null; }
    };
  }, [images, coverImage, backImage, primaryColor]);

  // ─── Resize ───────────────────────────────────────────────────────────────
  useEffect(() => {
    let debounce = null;
    const handleResize = () => {
      setIsMobileMode(window.innerWidth < 768);
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        const el = containerRef.current;
        const pf = flipRef.current;
        if (!el || !pf) return;
        const isMobile = window.innerWidth < 768;
        let wrapperW = wrapperRef.current?.offsetWidth || window.innerWidth;
        if (wrapperW < 200 && wrapperRef.current?.parentElement) {
          wrapperW = wrapperRef.current.parentElement.offsetWidth || window.innerWidth;
        }
        if (wrapperW < 200) {
          wrapperW = window.innerWidth;
        }
        const pageW = isMobile ? wrapperW : Math.floor(wrapperW / 2);
        const totalW = isMobile ? pageW : pageW * 2;
        el.style.width = `${totalW}px`;
      }, 200);
    };
    window.addEventListener('resize', handleResize);
    return () => { window.removeEventListener('resize', handleResize); clearTimeout(debounce); };
  }, []);

  // ─── Keyboard ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (!flipRef.current) return;
      if (e.key === 'ArrowRight') flipRef.current.flipNext();
      if (e.key === 'ArrowLeft') flipRef.current.flipPrev();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const goNext = useCallback(() => flipRef.current?.flipNext(), []);
  const goPrev = useCallback(() => flipRef.current?.flipPrev(), []);
  const goFirst = useCallback(() => flipRef.current?.flip(0), []);

  const isCover = currentPage === 0;
  const isBack = totalPages > 0 && currentPage >= totalPages - 1;
  const isInteracting = bookState === 'flipping';

  let shadowWidth = '100%', shadowLeft = '50%';
  if (!isMobileMode) {
    if (isInteracting) { shadowWidth = '100%'; shadowLeft = '50%'; }
    else if (isCover) { shadowWidth = '50%'; shadowLeft = '75%'; }
    else if (isBack) { shadowWidth = '50%'; shadowLeft = '25%'; }
  }

  return (
    /*
     * w-screen ensures the component spans the full viewport width regardless
     * of any parent padding/max-width. The negative margin trick pulls it out
     * of any residual centering constraints.
     */
    <div className={`${isEmbedded ? 'w-full max-w-full' : 'w-screen relative left-1/2 -translate-x-1/2'} flex flex-col items-center select-none`}>

      {/* Book wrapper — true full width */}
      <div ref={wrapperRef} className="relative w-full flex justify-center">

        {/* Drop shadow */}
        <div
          className="absolute bottom-0 h-0 pointer-events-none z-0"
          style={{
            width: shadowWidth, left: shadowLeft,
            transform: 'translateX(-50%)',
            transition: 'width 0.6s cubic-bezier(0.4,0,0.2,1), left 0.6s cubic-bezier(0.4,0,0.2,1)',
          }}
        >
          <div className="absolute -bottom-16 left-1/2 -translate-x-1/2 w-[110%] h-32 blur-[44px] rounded-[100%] pointer-events-none opacity-50 mix-blend-screen"
            style={{ background: `radial-gradient(ellipse at center, ${primaryColor} 0%, rgba(255,220,120,0.4) 45%, transparent 75%)` }} />
          <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-[90%] h-12 blur-[20px] rounded-[100%] pointer-events-none opacity-70 mix-blend-screen"
            style={{ background: `radial-gradient(ellipse at center, ${primaryColor} 20%, transparent 80%)` }} />
          <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 w-[88%] h-8 blur-[16px] rounded-[100%] pointer-events-none"
            style={{ background: 'rgba(0,0,0,0.95)' }} />
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-[85%] h-3 blur-[6px] rounded-[100%] pointer-events-none opacity-80"
            style={{ background: 'rgba(0,0,0,0.9)' }} />
        </div>

        {/* page-flip owns this element; sized explicitly in JS */}
        <div ref={containerRef} className="relative z-10" />
      </div>

      {/* Navigation */}
      <div className="relative mt-20 mb-6 z-50 flex gap-3 md:gap-4 items-center bg-zinc-900/80 border border-white/10 py-2.5 px-5 rounded-full shadow-2xl backdrop-blur-md">
        <button onClick={goPrev} disabled={currentPage === 0}
          className="p-2 rounded-full bg-zinc-800/80 border border-zinc-700/50 text-white disabled:opacity-30 hover:bg-zinc-700 transition-all active:scale-90 shadow-md"
          aria-label="Previous Page">
          <ChevronLeft className="w-5 h-5" />
        </button>

        <span className="text-xs font-bold text-zinc-300 w-20 text-center tabular-nums tracking-wide drop-shadow-md">
          {currentPage + 1} / {totalPages}
        </span>

        <button onClick={goNext} disabled={currentPage >= totalPages - 1}
          className="p-2 rounded-full bg-zinc-800/80 border border-zinc-700/50 text-white disabled:opacity-30 hover:bg-zinc-700 transition-all active:scale-90 shadow-md"
          aria-label="Next Page">
          <ChevronRight className="w-5 h-5" />
        </button>

        <div className="w-px h-6 bg-zinc-700/60" />

        <button onClick={goFirst}
          className="p-2 rounded-full bg-zinc-800/80 border border-zinc-700/50 text-zinc-400 hover:text-white hover:bg-zinc-700 transition-all active:scale-90 shadow-md"
          aria-label="Back to cover" title="Back to cover">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}