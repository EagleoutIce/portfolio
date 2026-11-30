import type { CSSProperties } from 'react';
import './SlideCarousel.css';

interface SlideCarouselProps {
   pages: string[];
   href: string;
   /** names the dots for screen readers, e.g. the deck's title */
   label: string;
   /** class of each page image, so the carousel shares the gallery's cover look */
   imgClass: string;
   /** the page shown; wraps around for decks with fewer pages */
   shown: number;
   /** a dot was picked */
   onPick: (page: number) => void;
}

/** a few pages of one deck, like the claims on the SaTeX landing page: the
    pages crossfade in one grid cell, the dots below pick one directly,
    a pill gliding over them marks the page shown.
    the page shown comes from outside (SlideDecks), so the decks in view turn
    together */
export function SlideCarousel({ pages, href, label, imgClass, shown, onPick }: SlideCarouselProps) {
   const current = shown % pages.length;
   return <div className="slide-carousel">
      <a href={href} target="_blank" rel="noreferrer" className="slide-carousel-pages">
         {pages.map((src, i) =>
            <img key={src} src={src} alt="" className={`${imgClass}${i === current ? ' on' : ''}`}
               aria-hidden={i !== current} loading="lazy" decoding="async" />)}
      </a>
      <div className="slide-carousel-dots" role="tablist" aria-label={`pages of ${label}`}
         style={{ '--page': current } as CSSProperties}>
         <span className="slide-carousel-pill" aria-hidden="true" />
         {pages.map((_, i) =>
            <button key={i} type="button" role="tab" aria-selected={i === current}
               style={{ '--side': Math.sign(i - current) } as CSSProperties}
               aria-label={`page ${i + 1} of ${pages.length}`} onClick={() => onPick(i)} />)}
      </div>
   </div>;
}
