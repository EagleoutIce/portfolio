import { useEffect } from 'react';

const SITE_TITLE = 'Florian Sihler | Portfolio';

/** smooth, unless the user asked for less motion (scripted scrolling ignores
    the css scroll-behavior override) */
export function scrollBehavior(): ScrollBehavior {
   return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
}

/** move the keyboard/screen reader position to an element that is not
    focusable by itself (a heading, the main landmark), without scrolling */
export function focusElement(el: HTMLElement | null | undefined) {
   if(!el) return;
   if(el.tabIndex < 0 && !el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '-1');
   }
   el.focus({ preventScroll: true });
}

let initialPage = true;

/** names the document after the page. switching pages does not reload the
    document, so also move the focus to the new page's title; this is what makes
    screen readers announce the change */
export function usePage(title?: string) {
   useEffect(() => {
      document.title = title ? `${title} | Florian Sihler` : SITE_TITLE;
      if(!initialPage) {
         focusElement(document.querySelector('h1'));
      }
      initialPage = false;
   }, [title]);
}
