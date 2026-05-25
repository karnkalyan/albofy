import React, { useRef, useEffect, useState } from 'react';
import { PageFlip } from 'page-flip';

export default function DemoAlbum({ images = [] }) {
  const containerRef = useRef(null);
  const flipRef = useRef(null);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || images.length === 0) return;

    let timerId = null;

    const initFlip = (imgWidth, imgHeight) => {
      timerId = setTimeout(() => {
        el.innerHTML = '';

        const createPage = (innerHtml) => {
          const div = document.createElement('div');
          div.className = 'pf-page';
          div.style.cssText = 'overflow:hidden;background:#111113;';
          div.innerHTML = innerHtml;
          el.appendChild(div);
          return div;
        };

        images.forEach((imgSrc) => {
          createPage(`
            <div style="width:100%;height:100%;background:#111113;display:flex;align-items:center;justify-content:center">
              <img src="${imgSrc}" style="max-width:100%;max-height:100%;object-fit:contain;display:block" draggable="false" />
            </div>
          `);
        });

        // Initialize PageFlip with the intrinsic aspect ratio
        const pf = new PageFlip(el, {
          width: imgWidth,
          height: imgHeight,
          size: 'stretch',
          minWidth: 150,
          maxWidth: 1600,
          minHeight: 150,
          maxHeight: 1600,
          drawShadow: true,
          flippingTime: 600,
          usePortrait: window.innerWidth < 768,
          showCover: true,
          mobileScrollSupport: false,
          maxShadowOpacity: 0.6,
          showPageCorners: false,
          useMouseEvents: false,
        });

        const pageElements = el.querySelectorAll('.pf-page');
        if (pageElements.length > 0) {
          // Force the container to match the exact aspect ratio of the book 
          // (2 pages wide if landscape, 1 page wide if portrait)
          const isPortrait = window.innerWidth < 768;
          el.style.aspectRatio = isPortrait ? `${imgWidth} / ${imgHeight}` : `${imgWidth * 2} / ${imgHeight}`;
          el.style.height = 'auto'; // allow aspect-ratio to dictate height based on width
          el.style.maxHeight = '100%';
          
          pf.loadFromHTML(Array.from(pageElements));
          setTotalPages(pf.getPageCount());
          flipRef.current = pf;
        }
      }, 150);
    };

    const firstImg = images[0];
    const img = new Image();
    img.onload = () => {
      initFlip(img.naturalWidth || 550, img.naturalHeight || 733);
    };
    img.onerror = () => {
      initFlip(550, 733);
    };
    img.src = firstImg;

    return () => {
      if (timerId) clearTimeout(timerId);
      if (flipRef.current) {
        try {
          flipRef.current.destroy();
        } catch (e) {
          // ignore destroy errors
        }
        flipRef.current = null;
      }
    };
  }, [images]);

  // Auto flip loop
  useEffect(() => {
    if (!totalPages || !flipRef.current) return;

    const interval = setInterval(() => {
      try {
        const current = flipRef.current.getCurrentPageIndex();
        if (current >= totalPages - 2) {
          // Go back to start
          flipRef.current.flip(0);
        } else {
          flipRef.current.flipNext();
        }
      } catch (e) {
        // ignore errors if flipping during transition
      }
    }, 1500);

    return () => clearInterval(interval);
  }, [totalPages]);

  return (
    <div className="flex flex-col items-center w-full select-none mx-auto pointer-events-none py-10">
      <div className="w-full max-w-[90vw] md:max-w-[800px] h-[300px] md:h-[450px] flex justify-center items-center relative z-10">
        <div
          ref={containerRef}
          className="relative shadow-2xl rounded-sm w-full h-full"
        />
      </div>
    </div>
  );
}
