import { useEffect, useState } from "react";
import "./QuickLinks.css";
import { focusElement, scrollBehavior } from "../util/a11y";
import { headerIsSticky } from "./Header";

export interface QuickLinkProps {
   readonly sections: {
      [label: string]: {
         page: string;
      };
   };
   /** names the navigation landmark, as there are several on the page */
   readonly label: string;
}


function scrollHelper(id: string, offset = 200) {
   if(id === 'top') {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      return;
   }
   const element = document.getElementById(id);
   if (element) {
      /* expand any collapsed section the target sits in before scrolling */
      let details = element.closest('details');
      while(details) {
         details.open = true;
         details = details.parentElement?.closest('details') ?? null;
      }
      const elementTop = element.getBoundingClientRect().top + window.pageYOffset;
      const offsetTop = elementTop - offset;
      window.scrollTo({ top: offsetTop, behavior: scrollBehavior() });
   }
}

export function scrollTo(id: string, addToHistory = true) {
   if(addToHistory) {
      // update the url without reloading the page
      window.history.pushState({}, '', id !== 'top' ? `#/${id}` : '/');
   }
   scrollHelper(id);
   setTimeout(() => {
      scrollHelper(id);
   }, 100);
   setTimeout(() => {
      scrollHelper(id);
      /* continue reading and tabbing from the target, not from the link */
      focusElement(id === 'top' ? document.querySelector('h1') : document.getElementById(id));
   }, 200);
}

export function QuickLink({ label, page }: { label: string; page: string }) {
   return (
      <a className="quick-link" href={`#/${page}`}
         onClick={e => { e.preventDefault(); scrollTo(page); }}>
         <span aria-hidden="true">[</span><span className="quick-link-label">{label}</span><span aria-hidden="true">]</span>
      </a>
   )
}

export function StaticQuickLinks({ sections, label }: QuickLinkProps) {
   return <nav className="static-quick-links" aria-label={label}>
      {
         [...Object.entries(sections)].map(([k, v]) => 
            (<QuickLink label={k} page={v.page} key={k} />)
         )
      }
   </nav>;
}

export default function QuickLinks({ sections, label }: QuickLinkProps) {
   const [activeSections, setActiveSections] = useState(sections);
   function updateIfDifferent(updateWith: typeof activeSections) {
      if (JSON.stringify(activeSections) !== JSON.stringify(updateWith)) {
         setActiveSections(updateWith);
      }
   }
   function update() {
      // if less than X px, only offer the action "jump to top"
      if(window.innerWidth < 650) {
         if(headerIsSticky() && window.scrollY > 200) {
            updateIfDifferent({
               'Jump to top': { page: 'top' }
            });
         } else {
            updateIfDifferent({
            });
         }
      } else {
         updateIfDifferent(sections);
      }
   }
   useEffect(() => {
      window.addEventListener('resize', update);
      window.addEventListener('scroll', update, { passive: true });
      update();
      const lateInit = setTimeout(update, 150);
      return () => {
         window.removeEventListener('resize', update);
         window.removeEventListener('scroll', update);
         clearTimeout(lateInit);
      };
   });
   const entries = Object.entries(activeSections);
   if(entries.length === 0) {
      return null;
   }
   return <nav className="quick-links" aria-label={label}>
     {
      entries.map(([k, v]) =>
         (<QuickLink label={k} page={v.page} key={k} />)
      )
     }
   </nav>;
}