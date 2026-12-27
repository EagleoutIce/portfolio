import { useState, type ReactNode } from 'react';
import './BibliographySummary.css';
import { INLINE_TOOLTIP_ID } from '../util/text';

export interface YearChip {
   readonly key: string;
   readonly count: number;
   readonly label: ReactNode;
   /** what the count consists of, shown as a tooltip */
   readonly detail?: string;
}

export interface YearBlock {
   readonly year: number;
   readonly chips: YearChip[];
}

const RECENT_YEARS = 2;

/** counts per year (newest first) in one flowing line. the most recent years
    are open, the rest is revealed by an inline toggle at the end; once expanded,
    the earlier years read as a seamless continuation */
export function YearSummary({ years }: { readonly years: YearBlock[] }) {
   const [showOlder, setShowOlder] = useState(false);
   const olderCount = Math.max(0, years.length - RECENT_YEARS);
   const shown = showOlder ? years : years.slice(0, RECENT_YEARS);

   return <div className='bib-summary-children'>
      <dl className='year-summary'>
         {shown.flatMap(({ year, chips }, i) => {
            const older = i >= RECENT_YEARS ? ' bib-summary-older' : '';
            return [
               <dt key={`year-${year}`} className={`conf-year-banner${older}`}><span aria-hidden="true">• </span>{year}</dt>,
               ...chips.map(({ key, count, label, detail }) =>
                  <dd key={`${year}-${key}`} className={`conf-entry${older}`}
                     {...(detail ? { 'data-tooltip-id': INLINE_TOOLTIP_ID, 'data-tooltip-content': detail } : {})}>
                     <span className='conf-count'>{count}×</span>
                     {label}
                     {detail && <span className='sr-only'> ({detail})</span>}
                  </dd>)
            ];
         })}
      </dl>
      {olderCount > 0 &&
         <button type='button' className='bib-summary-toggle' aria-expanded={showOlder} onClick={() => setShowOlder(v => !v)}>
            {showOlder ? 'show fewer' : `${olderCount} earlier ${olderCount === 1 ? 'year' : 'years'}`}
            <span className='bib-summary-toggle-chevron' aria-hidden="true" />
         </button>}
   </div>;
}
