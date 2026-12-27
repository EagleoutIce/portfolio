import { useLayoutEffect, useRef, useState } from "react";
import "./ThemeButton.css";

const themes = ['light-theme', 'dark-theme'];

function applyTheme(theme: string) {
   const body = document.querySelector('body');
   if(!body) {
      return;
   }
   for(const t of themes) {
      body.classList.remove(t);
   }
   body.classList.add(theme);
   sessionStorage.setItem('theme', theme);
   setTimeout(() => {
      window.getSelection()?.removeAllRanges();
   }, 50)
}

/* one composited cross-fade of the whole page instead of a 1s transition on
   every element; theme-switching suppresses those for the duration, see
   index.css */
function updateTheme(theme: string, animate = true) {
   const body = document.body;
   const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   if(!animate) {
      applyTheme(theme);
      return;
   }
   body.classList.add('theme-switching');
   if(!reduced && document.startViewTransition) {
      document.startViewTransition(() => applyTheme(theme))
         .finished.finally(() => body.classList.remove('theme-switching'));
   } else {
      applyTheme(theme);
      requestAnimationFrame(() => body.classList.remove('theme-switching'));
   }
}

/* the light/dark theme the browser/device is asking for, if it expresses one */
export function getSystemTheme(): string | undefined {
   if(typeof window === 'undefined' || !window.matchMedia) return undefined;
   if(window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark-theme';
   if(window.matchMedia('(prefers-color-scheme: light)').matches) return 'light-theme';
   return undefined;
}

export function getDefaultTheme() {
   /* follow the browser/device preference first */
   const system = getSystemTheme();
   if(system) return system;
   /* only when the OS states no preference, fall back to the local time of day */
   const hours = new Date().getHours();
   return hours < 6 || hours > 22 ? 'dark-theme' : 'light-theme';
}

/* https://codepen.io/alvarotrigo/pen/PoOXJpM */
export function ThemeButton() {
   // load theme from session storage, else follow the device preference
   const [theme, setTheme] = useState(() => sessionStorage.getItem('theme') ?? getDefaultTheme());
   const prevTheme = useRef(theme);

   /* apply before paint to avoid a wrongly-themed flash. guards on whether
      `theme` itself actually changed (not a one-shot "have we run yet" flag):
      React.StrictMode double-invokes effects on mount in dev, and a flag would
      see the first invocation flip it, then wrongly treat the second
      (same-theme) invocation as a real change — animating the whole page for
      a spurious second on every dev-mode load. */
   useLayoutEffect(() => {
      updateTheme(theme, prevTheme.current !== theme);
      prevTheme.current = theme;
   }, [theme]);

   const changeTheme = () => {
      setTheme(t => t === 'light-theme' ? 'dark-theme' : 'light-theme');
   };

   /* uncontrolled on purpose: the native checkbox drives the day/night toggle
      animation, so React must not re-assign `checked` and stutter it */
   return (<div className="wrapper">
      <input type="checkbox" role="switch" id="hide-checkbox" aria-label="Light mode"
         defaultChecked={theme === 'light-theme'} onChange={changeTheme} />
      <label htmlFor="hide-checkbox" className="toggle" aria-hidden="true">
         <span className="toggle-button" />
         <span className="star star-1"></span>
         <span className="star star-2"></span>
         <span className="star star-3"></span>
         <span className="star star-4"></span>
         <span className="star star-5"></span>
         <span className="star star-6"></span>
         <span className="star star-7"></span>
         <span className="star star-8"></span>
      </label>
   </div>);
}
