import { useRef, useState, type PointerEvent } from "react";
import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
import "./TitleName.css";
import { SocialMediaIcon } from "./SocialMediaIcon";
import { Tooltip } from "react-tooltip";
import { headerIsSticky } from "./Header";
import { scrollBehavior } from "../util/a11y";

/* faster shapes on hover; the playback rate keeps them in place, a new
   animation-duration would make them jump */
function setPace(e: PointerEvent<HTMLElement>, rate: number) {
   for(const a of e.currentTarget.getAnimations({ subtree: true })) {
      if(a instanceof CSSAnimation && a.animationName.startsWith('shape-walk')) {
         a.updatePlaybackRate(rate);
      }
   }
}

export interface TitleNameProps {
   readonly name: string;
   readonly subtitle: string;
   readonly imageSrc: string;
   readonly imageSrcDark: string;
   readonly mediaLinks: {
      [key: string]: {
         icon: IconDefinition;
         href: string;
      };
   };
   /** keeps element ids unique when the component is rendered more than once */
   readonly idPrefix?: string;
   readonly heading?: boolean;
}

// based on https://stackoverflow.com/a/1284335
function getEaster(year: number): [number, number] {
   var C = Math.floor(year/100);
   var N = year - 19*Math.floor(year/19);
   var K = Math.floor((C - 17)/25);
   var I = C - Math.floor(C/4) - Math.floor((C - K)/3) + 19*N + 15;
   I = I - 30*Math.floor((I/30));
   I = I - Math.floor(I/28)*(1 - Math.floor(I/28)*Math.floor(29/(I + 1))*Math.floor((21 - N)/11));
   var J = year + Math.floor(year/4) + I + 2 - C + Math.floor(C/4);
   J = J - 7*Math.floor(J/7);
   var L = I - J;
   var M = 3 + Math.floor((L + 40)/44);
   var D = L + 28 - 31*Math.floor(M/4);

   return [M, D];
}

function isInRangeOfDate(date: Date, base: Date, days: number): boolean {
   const start = new Date(base.getTime() - days * 24 * 60 * 60 * 1000);
   const end = new Date(base.getTime() + (days + 1) * 24 * 60 * 60 * 1000);
   return date >= start && date <= end;
}

function specials() {
   const today = new Date();
   // check easter 
   const [month, day] = getEaster(today.getFullYear());
   const easter = new Date(today.getFullYear(), month - 1, day);
   // if 2 days before or after easter
   if (isInRangeOfDate(today, easter, 1)) {
      return 'easter';
   }
   return '';
}


export default function TitleName({ name, subtitle, imageSrc, imageSrcDark, mediaLinks, idPrefix = '', heading = false }: TitleNameProps) {
   /* two classes so the shape can morph in and out: egg-active turns on the
      width/height transition (kept for the whole cycle), egg is the shape */
   const [eggActive, setEggActive] = useState(false);
   const [eggShape, setEggShape] = useState(false);
   const clicks = useRef<number[]>([]);
   const eggTimers = useRef<number[]>([]);

   const revertEgg = () => {
      eggTimers.current.forEach(clearTimeout);
      setEggShape(false);
      eggTimers.current = [window.setTimeout(() => setEggActive(false), 450)];
   };

   const hatchEgg = () => {
      eggTimers.current.forEach(clearTimeout);
      setEggActive(true);
      setEggShape(true);
      /* hatches back on its own after a while, or sooner on seven more taps */
      eggTimers.current = [window.setTimeout(() => revertEgg(), 10000)];
   };

   const onImageClick = () => {
      if(headerIsSticky()) {
         window.scrollTo({top: 0, behavior: scrollBehavior()});
         history.replaceState(null, '', window.location.pathname + window.location.search);
         return;
      }
      /* seven quick taps hatch the avatar into an easter egg; seven more (or a
         ten-second wait) hatch it back */
      const now = Date.now();
      clicks.current = clicks.current.filter(t => now - t < 1200);
      clicks.current.push(now);
      if(clicks.current.length >= 7) {
         clicks.current = [];
         if(eggShape) {
            revertEgg();
         } else {
            hatchEgg();
         }
      }
   };

   return <div className="title-name-card">
      <div className={`profile-avatar ${specials()}${eggActive ? ' egg-active' : ''}${eggShape ? ' egg' : ''}`}
         onClick={onImageClick}
         onPointerEnter={e => setPace(e, 1.7)} onPointerLeave={e => setPace(e, 1)}>
         <span className="profile-blob" aria-hidden="true" />
         <span className="profile-pane" aria-hidden="true" />
         <span className="profile-crop">
            <img src={imageSrc} alt={`Portrait of ${name}`} decoding="async" width={260} height={344}
               className="profile-image profile-image-light" />
            <img src={imageSrcDark} alt="" aria-hidden="true" decoding="async" width={260} height={344}
               className="profile-image profile-image-dark" />
         </span>
         <span className="profile-gloss" aria-hidden="true" />
      </div>
      <div>
         {heading
            ? <h1 className="profile-name">{name} <br /></h1>
            : <span className="profile-name">{name} <br /></span>}
         <span className="profile-subtitle">{subtitle}<br /></span>
         <ul className="profile-sm" role="list" aria-label="Contact and profiles">{
            Object.entries(mediaLinks).map(([key, {icon, href}]) => {
               const idKey = idPrefix + key.replace(/\s/g, '-').toLowerCase();
               return <li key={idKey}>
                  <SocialMediaIcon href={href} icon={icon} label={key} key={idKey} id={`small-media-icon-${idKey}`} />
                  <Tooltip anchorSelect={`#small-media-icon-${idKey}`} content={key} key={`tt-${idKey}`} place="bottom" noArrow style={{ padding: '5px 9px', lineHeight: 1.35}}/>
               </li>;
            })
         }</ul>
      </div>
   </div>;
}