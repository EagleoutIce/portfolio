import type { ReactNode } from "react";
import { MaybeLink } from "../../components/MaybeLink";
import { Tooltip } from "react-tooltip";
import { escapeId } from "../../util/id";
import type { CatItem } from "../../components/CategorizedList";
import honorsData from "../../data/honors.json";
import { Icon } from '../../components/Icon';
import { faAward } from '@fortawesome/free-solid-svg-icons';
import { Collapsible } from '../../components/Collapsible';
import './Honors.css';

export interface Honors {
   type: 'honor' | 'award' | 'grant' | 'fellowship' | 'scholarship';
   title: string;
   year: number;
   month: number;
   /** first tooltip line: what the honor is */
   note?: string;
   /** second tooltip line: my own part in it */
   role?: string;
   link?: string;
   /** in Euro */
   amount?: number;
   /** if set, `amount` is only an upper bound and this the secured part (e.g., some funds are still blocked) */
   amountMin?: number;
   /** someone else is the principal investigator (I contributed, e.g., by writing the proposal) */
   ledByOthers?: boolean;
   /** pin to the featured grants regardless of amount */
   featured?: boolean;
}

const honors = honorsData as Honors[];

export const monthToString = [
   'January', 'February', 'March', 'April', 'May', 'June',
   'July', 'August', 'September', 'October', 'November', 'December'
];

const TypeToString: Record<Honors['type'], string> = {
   'honor': 'Honor',
   'award': 'Award',
   'grant': 'Grant',
   'scholarship': 'Scholarship',
   'fellowship': 'Fellowship'
};


export function formatEuro(amount: number): string {
   return `€${amount.toLocaleString('en-US')}`;
}

export function formatAmount({ amount, amountMin }: Pick<Honors, 'amount' | 'amountMin'>): string | undefined {
   if(amount === undefined) {
      return undefined;
   }
   return `${amountMin !== undefined ? 'up to ' : ''}${formatEuro(amount)}`;
}

/** the note and my role: a tooltip on the anchor, and as text for screen readers */
function HonorDetails({ anchor, note, role }: { anchor: string; note?: string; role?: string }) {
   if(!note && !role) {
      return null;
   }
   return <>
      <span className='sr-only'> {note} {role}</span>
      <Tooltip anchorSelect={`#${anchor}`} place="bottom" className='honor-tooltip' render={() =>
         <div className='honor-tooltip-content'>
            {note && <span className='honor-tooltip-note'>{note}</span>}
            {role && <span className='honor-tooltip-role'>{role}</span>}
         </div>
      }/>
   </>;
}

function grantsByImportance(): Honors[] {
   return honors
      .filter(h => h.type === 'grant')
      .toSorted((a, b) =>
         Number(b.featured ?? false) - Number(a.featured ?? false) ||
         (b.amount ?? -1) - (a.amount ?? -1) || b.year - a.year || b.month - a.month
      );
}

export function getGrantCount(): { count: number; ownTotal: number; totalMin: number; totalMax: number; grants: Array<{ title: string; amount?: string }> } {
   const grants = grantsByImportance();
   return {
      count: grants.length,
      /* sound: only what is secured counts toward my own funding */
      ownTotal: grants.filter(g => !g.ledByOthers).reduce((sum, g) => sum + (g.amountMin ?? g.amount ?? 0), 0),
      totalMin: grants.reduce((sum, g) => sum + (g.amountMin ?? g.amount ?? 0), 0),
      totalMax: grants.reduce((sum, g) => sum + (g.amount ?? 0), 0),
      grants: grants.map(g => ({ title: g.title, amount: formatAmount(g) }))
   };
}

export function getFeaturedGrants(n = 3): Honors[] {
   return grantsByImportance().slice(0, n);
}

export function getFeaturedAwards(n = 3): Honors[] {
   return honors
      .filter(h => h.type === 'award')
      .toSorted((a, b) => b.year - a.year || b.month - a.month)
      .slice(0, n);
}

/** honors/awards/grants as timeline entries (category is the global bucket) */
export function getHonorsTimeline(): CatItem[] {
   return honors.map(h => ({
      key: escapeId(`${h.title}-${h.year}`),
      category: h.type,
      year: h.year,
      month: h.month,
      title: h.title,
      people: <>{TypeToString[h.type]}{h.amount !== undefined && <> &middot; {formatAmount(h)}</>}</>,
      date: monthToString[h.month - 1],
      links: h.link ? [{ label: 'link', href: h.link }] : [],
      extra: [h.note, h.role].filter(Boolean).join(' ') || undefined,
   }));
}

export function getHonors(exclude?: ReadonlySet<string>): JSX.Element[] {
   return honors.toSorted(
      (a, b) => b.year - a.year || b.month - a.month || a.title.localeCompare(b.title)
   )
   .filter(({title}) => !exclude?.has(title))
   .map(({type, title, year, month, link, note, role, amount, amountMin}) => {
      const id = `honor-${escapeId(title)}`;
      return <li key={id}>
         <MaybeLink href={link} id={id}>
            <strong>{TypeToString[type]}&nbsp;({monthToString[month - 1]}, {year}):</strong>
            &nbsp;{title}{amount !== undefined && <>&ensp;<span className='honor-amount'>({formatAmount({ amount, amountMin })})</span></>}
         </MaybeLink>
         <HonorDetails anchor={id} note={note} role={role} />
      </li>;
   });
}

/** a row of cards, each led by the amount or the year */
function FeaturedHonors({ honors, lead }: { honors: Honors[]; lead: (h: Honors) => ReactNode }) {
   return <ul className='featured-grants' role='list'>
      {honors.map(h => {
         const { type, title, link, year, month, note, role } = h;
         const id = `featured-${escapeId(title)}`;
         return <li key={id}>
            <a id={id} className='featured-grant' href={link} target="_blank" rel="noreferrer" title={note || role ? undefined : title}>
               <span className='featured-grant-amount'>{lead(h)}</span>
               <span className='featured-grant-title'>{title}</span>
               <span className='featured-grant-meta'>{TypeToString[type]}, {monthToString[month - 1]} {year}</span>
            </a>
            <HonorDetails anchor={id} note={note} role={role} />
         </li>;
      })}
   </ul>;
}

export function MyHonors() {
  const grants = getFeaturedGrants();
  const awards = getFeaturedAwards();
  const others = getHonors(new Set([...grants, ...awards].map(f => f.title)));
  return <>
    <p className='plain'>So far, me and my work received the following honors, awards, and grants/stipends:</p>

    <FeaturedHonors honors={grants} lead={h => formatAmount(h) ?? h.year} />
    <FeaturedHonors honors={awards} lead={h => <><Icon icon={faAward} /> {h.year}</>} />

    <Collapsible className='honors-other' title='Other honors, grants, and scholarships' heading='h3'
      count={`${others.length} ${others.length === 1 ? 'entry' : 'entries'}`}>
      <p className='note'>A couple more selected grants, honors, and scholarships (not everything makes it onto this page):</p>
      <ul className='honors-list'>
        {others}
      </ul>
    </Collapsible>
 </>;
}
