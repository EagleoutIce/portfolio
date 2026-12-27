import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { faPause, faPlay } from '@fortawesome/free-solid-svg-icons';
import { Icon } from './Icon';
import { SlideCarousel } from './SlideCarousel';
import './SlideDecks.css';

export interface SlideDeck {
   title: string;
   href: string;
   /** the first page is the cover, the rest cycle after it */
   pages: string[];
}

/** how long each page stays before the decks in view turn together */
const HOLD_MS = 4000;
/** how long the row takes to glide to the next decks */
const GLIDE_MS = 750;

const easeInOut = (t: number) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

function reducedMotion() {
   return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** every deck in one horizontal row, a frame of decks at a time. the decks in
    view turn through their pages together, then the row moves on; the arrows move a whole frame and
    wrap around at either end, the dots below jump to a deck's frame, and a
    wide pill over them marks the decks in view */
export function SlideDecks({ decks }: { decks: SlideDeck[] }) {
   const track = useRef<HTMLUListElement>(null);
   const glide = useRef<number | undefined>(undefined);
   const firstRef = useRef(0);
   const [first, setFirstState] = useState(0);
   const [perView, setPerView] = useState(1);
   const [page, setPage] = useState(0);
   const [paused, setPaused] = useState(false);
   /* switched off for good, unlike the momentary pause on hover/focus */
   const [stopped, setStopped] = useState(false);
   const [visible, setVisible] = useState(false);

   /* decks that come into view start on their covers */
   const setFirst = useCallback((i: number) => {
      if(i !== firstRef.current) {
         firstRef.current = i;
         setFirstState(i);
         setPage(0);
      }
   }, []);

   /* the deck nearest the left edge starts the frame; ignored mid-glide,
      where the glide already set where it is going */
   const update = useCallback(() => {
      const el = track.current;
      if(!el || glide.current !== undefined) {
         return;
      }
      const cards = [...el.children] as HTMLElement[];
      const left = el.scrollLeft;
      let best = 0;
      cards.forEach((c, i) => {
         if(Math.abs(c.offsetLeft - el.offsetLeft - left) < Math.abs(cards[best].offsetLeft - el.offsetLeft - left)) {
            best = i;
         }
      });
      setFirst(best);
      setPerView(Math.max(1, Math.round(el.clientWidth / (cards[0]?.offsetWidth || el.clientWidth))));
   }, [setFirst]);

   useEffect(() => {
      update();
      window.addEventListener('resize', update);
      return () => window.removeEventListener('resize', update);
   }, [update]);

   /* turn only while the row is on screen */
   useEffect(() => {
      const el = track.current;
      if(!el || typeof IntersectionObserver === 'undefined') {
         setVisible(true);
         return;
      }
      const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: .4 });
      observer.observe(el);
      return () => observer.disconnect();
   }, []);

   /* a new frame restarts the hold too, so its covers get the full time */
   /* once the decks in view have shown all their pages, the row moves on to
      the next frame (wrapping around), which starts on its covers again. the
      timer reads the latest `next` through a ref, it changes every render */
   const nextRef = useRef<() => void>(() => {});
   useEffect(() => {
      if(paused || stopped || !visible || reducedMotion()) {
         return;
      }
      const round = Math.max(...decks.slice(first, first + perView).map(d => d.pages.length), 1);
      const timer = setTimeout(() => {
         if(page + 1 >= round && decks.length > perView) {
            nextRef.current();
         } else {
            setPage(page + 1);
         }
      }, HOLD_MS);
      return () => clearTimeout(timer);
   }, [page, paused, stopped, visible, first, perView, decks]);

   useEffect(() => () => {
      if(glide.current !== undefined) {
         cancelAnimationFrame(glide.current);
      }
   }, []);

   /* an eased glide of our own: the browser's smooth scroll fights the snap
      and differs between browsers. the snap is off while gliding */
   const scrollToDeck = (i: number) => {
      const el = track.current;
      const card = el?.children[i] as HTMLElement | undefined;
      if(!el || !card) {
         return;
      }
      const to = Math.min(card.offsetLeft - el.offsetLeft, el.scrollWidth - el.clientWidth);
      if(glide.current !== undefined) {
         cancelAnimationFrame(glide.current);
         glide.current = undefined;
      }
      setFirst(i);
      if(reducedMotion()) {
         el.scrollLeft = to;
         return;
      }
      const from = el.scrollLeft;
      const start = performance.now();
      el.style.scrollSnapType = 'none';
      const step = (now: number) => {
         const t = Math.min(1, (now - start) / GLIDE_MS);
         el.scrollLeft = from + (to - from) * easeInOut(t);
         if(t < 1) {
            glide.current = requestAnimationFrame(step);
         } else {
            glide.current = undefined;
            el.style.scrollSnapType = '';
            update();
         }
      };
      glide.current = requestAnimationFrame(step);
   };

   /* frames start every perView decks, the last one is pulled back so it is full */
   const lastStart = Math.max(0, decks.length - perView);
   const frameOf = (i: number) => Math.min(Math.floor(i / perView) * perView, lastStart);
   const next = () => scrollToDeck(first >= lastStart ? 0 : Math.min(first + perView, lastStart));
   nextRef.current = next;
   const prev = () => scrollToDeck(first <= 0 ? lastStart : Math.max(first - perView, 0));

   /* hovering pauses, and so does keyboard focus; a mouse click on an arrow
      focuses it too, but should not stop the turning once the mouse has left */
   return <section className="slide-decks" aria-roledescription="carousel" aria-label="Slide decks"
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}
      onFocus={e => e.target.matches(':focus-visible') && setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="slide-decks-row">
         <button type="button" className="slide-decks-arrow prev" aria-label="previous slides" onClick={prev}>‹</button>
         <ul className="slide-decks-track" role="list" ref={track} onScroll={update}>
            {decks.map(({ title, href, pages }) =>
               <li className="slide-container slide-deck" key={title}>
                  <a href={href} target="_blank" rel="noreferrer"><div className="slide-caption" title={title}>{title}</div></a>
                  <SlideCarousel pages={pages} href={href} label={title} imgClass="slide-cover" shown={page} onPick={setPage} />
               </li>)}
         </ul>
         <button type="button" className="slide-decks-arrow next" aria-label="next slides" onClick={next}>›</button>
      </div>
      <div className="slide-decks-controls">
         <div className="slide-decks-dots" role="group" aria-label="jump to a slide deck"
            style={{ '--first': first, '--count': Math.min(perView, decks.length - first) } as CSSProperties}>
            <span className="slide-decks-pill" aria-hidden="true" />
            {decks.map(({ title }, i) =>
               <button key={title} type="button" aria-current={i >= first && i < first + perView}
                  style={{ '--side': i < first ? -1 : i >= first + perView ? 1 : 0 } as CSSProperties}
                  aria-label={title} title={title} onClick={() => scrollToDeck(frameOf(i))} />)}
         </div>
         {!reducedMotion() &&
            <button type="button" className="slide-decks-pause" onClick={() => setStopped(s => !s)}
               aria-label={`${stopped ? 'start' : 'stop'} turning the slides automatically`}>
               <Icon icon={stopped ? faPlay : faPause} />
            </button>}
      </div>
   </section>;
}
