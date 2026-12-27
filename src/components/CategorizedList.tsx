import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { LiveStatus } from './LiveStatus';
import { focusElement, scrollBehavior } from '../util/a11y';
import '../pages/publications/PublicationsPage.css';

export interface CatDef {
   readonly label: string;
   readonly short: string;
   readonly color: string;
}

export interface CatItem {
   readonly key: string;
   readonly category: string;
   readonly year: number;
   /** used to order entries within a year (newest month first) */
   readonly month?: number;
   readonly title: ReactNode;
   readonly people?: ReactNode;
   /** a compact date label (e.g. a month name), shown next to venue when the
       source knows more about the date than just the year already used as the
       section header */
   readonly date?: ReactNode;
   readonly venue?: ReactNode;
   readonly links?: { label: string; href: string }[];
   readonly extra?: ReactNode;
   /** small diamond cross-link to the same entry elsewhere (e.g. the global
       timeline, or — from the timeline — back to the source list) */
   readonly crosslink?: { href: string; label: string; title?: string };
}

const titleId = (it: CatItem) => `title-${it.key}`;

/** labels like "DOI" repeat in every entry: append the entry's title to the
    link's accessible name, so it also makes sense in a list of links */
function namedWithTitle(it: CatItem, link: string) {
   const id = `${link}-${it.key}`;
   return { id, 'aria-labelledby': `${id} ${titleId(it)}` };
}

interface CategorizedListProps {
   readonly categories: Record<string, CatDef>;
   readonly order: string[];
   readonly items: CatItem[];
   readonly lead?: ReactNode;
   /** show a running count (newest first) in front of each entry */
   readonly numbered?: boolean;
   /** when given, the legend is split into labelled family groups whose header
       toggles the whole family at once */
   readonly groups?: { label: string; cats: string[] }[];
}

export function CategorizedList({ categories, order, items, lead, numbered, groups }: CategorizedListProps) {
   const [active, setActive] = useState<ReadonlySet<string>>(new Set());
   /* families collapsed to just their header; starts empty (all families
      expanded) so every kind is visible without digging into the legend */
   const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(new Set());
   /* years fold to just their header + count; starts empty (all expanded) so
      deep links and the default view always land fully open */
   const [collapsedYears, setCollapsedYears] = useState<ReadonlySet<number>>(new Set());

   const counts = useMemo(() => {
      const c = new Map<string, number>();
      for(const it of items) c.set(it.category, (c.get(it.category) ?? 0) + 1);
      return c;
   }, [items]);

   const shown = items.filter(it => active.size === 0 || active.has(it.category));

   const byYear = useMemo(() => {
      const m = new Map<number, CatItem[]>();
      for(const it of shown) {
         if(!m.has(it.year)) m.set(it.year, []);
         m.get(it.year)!.push(it);
      }
      for(const list of m.values()) {
         list.sort((a, b) => (b.month ?? 0) - (a.month ?? 0));
      }
      return Array.from(m.entries()).sort((a, b) => b[0] - a[0]);
   }, [shown]);

   const toggle = (c: string) => setActive(prev => {
      const next = new Set(prev);
      if(next.has(c)) next.delete(c); else next.add(c);
      return next;
   });

   /* the family dot selects the whole family, or clears it when already full */
   const toggleGroup = (cats: string[]) => setActive(prev => {
      const present = cats.filter(c => counts.has(c));
      const allOn = present.every(c => prev.has(c));
      const next = new Set(prev);
      for(const c of present) { if(allOn) next.delete(c); else next.add(c); }
      return next;
   });

   const toggleCollapse = (label: string) => setCollapsed(prev => {
      const next = new Set(prev);
      if(next.has(label)) next.delete(label); else next.add(label);
      return next;
   });

   const toggleYear = (year: number) => setCollapsedYears(prev => {
      const next = new Set(prev);
      if(next.has(year)) next.delete(year); else next.add(year);
      return next;
   });

   /* scroll by an absolute document offset rather than scrollIntoView: the year
      rail is position:sticky, and scrollIntoView on a group whose first child is
      sticky lands inconsistently in Chromium, so the jump felt unreliable */
   const jump = (year: number) => {
      const el = document.getElementById(`y-${year}`);
      if(!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY - 8;
      window.scrollTo({ top, behavior: scrollBehavior() });
      el.querySelector<HTMLElement>('.pub-year-label')?.focus({ preventScroll: true });
   };

   const entryHref = (key: string) => `${window.location.hash.split('?')[0]}?e=${encodeURIComponent(key)}`;

   /* running number per entry (newest first), only when numbered. numbered over
      the full list, not the filtered one, so applying a filter hides entries but
      never renumbers the ones still shown */
   const numbers = useMemo(() => {
      const ordered = [...items].sort((a, b) => (b.year - a.year) || ((b.month ?? 0) - (a.month ?? 0)));
      const m = new Map<string, number>();
      let n = ordered.length;
      for(const it of ordered) m.set(it.key, n--);
      return m;
   }, [items]);

   /* deep-link: #/all-…?e=<key> scrolls to that entry, unfolds its details,
      and briefly highlights it */
   useEffect(() => {
      const query = window.location.hash.split('?')[1];
      const target = query ? new URLSearchParams(query).get('e') : null;
      if(!target) return;
      const el = document.getElementById(`e-${target}`);
      if(!el) return;
      el.querySelectorAll('details').forEach(d => { d.open = true; });
      requestAnimationFrame(() => {
         el.scrollIntoView({ block: 'start' });
         el.classList.add('pub-entry-flash');
         focusElement(el);
      });
   }, []);

   const chip = (c: string) =>
      <button type="button" key={c}
         className={`pub-legend-chip${active.has(c) ? ' active' : ''}`}
         style={{ ['--cat-color']: categories[c].color } as CSSProperties}
         aria-pressed={active.has(c)}
         title={categories[c].label}
         onClick={() => toggle(c)}>
         <span className="pub-legend-dot" aria-hidden="true" />
         {categories[c].label}
         <span className="pub-legend-count">{counts.get(c)}</span>
      </button>;

   const presentGroups = groups
      ?.map(g => ({ ...g, cats: g.cats.filter(c => counts.has(c)) }))
      .filter(g => g.cats.length > 0);

   /* one switch for the whole legend: fold every family down to its header, or
      open them all again */
   const allCollapsed = (presentGroups ?? []).every(g => collapsed.has(g.label));

   return <>
      {lead && <p className="pub-lead">{lead}</p>}
      {presentGroups
         ? <div className="pub-legend-grouped" role="group" aria-label="Filter by category">
            {presentGroups.map(g => {
               const isCollapsed = collapsed.has(g.label);
               const allOn = g.cats.every(c => active.has(c));
               const activeN = g.cats.filter(c => active.has(c)).length;
               /* the badge counts entries, not kinds: the whole family, or just
                  the selected kinds while the family is filtering */
               const sum = (cats: string[]) => cats.reduce((n, c) => n + (counts.get(c) ?? 0), 0);
               const shownN = activeN ? sum(g.cats.filter(c => active.has(c))) : sum(g.cats);
               return <div className={`pub-legend-group${isCollapsed ? ' collapsed' : ''}${activeN ? ' filtering' : ''}`}
                  role="group" aria-label={g.label}
                  key={g.label} style={{ ['--g']: categories[g.cats[0]].color } as CSSProperties}>
                  <div className="pub-legend-grouphead">
                     <button type="button" className={`pub-legend-groupdot${allOn ? ' all' : ''}`} aria-pressed={allOn}
                        aria-label={`Filter all ${g.label}`} title={`Filter all ${g.label}`} onClick={() => toggleGroup(g.cats)} />
                     <button type="button" className="pub-legend-groupname" aria-expanded={!isCollapsed}
                        onClick={() => toggleCollapse(g.label)}>
                        <span className="pub-legend-grouplabel">{g.label}</span>
                        <span className="pub-legend-groupcount">{shownN}</span>
                        <span className="pub-legend-chevron" aria-hidden />
                     </button>
                  </div>
                  {!isCollapsed && <div className="pub-legend-chips">{g.cats.map(chip)}</div>}
               </div>;
            })}
            {presentGroups.length > 1 &&
               <button type="button" className="pub-legend-reset"
                  aria-expanded={!allCollapsed}
                  onClick={() => setCollapsed(allCollapsed
                     ? new Set()
                     : new Set(presentGroups.map(g => g.label)))}>
                  {allCollapsed ? 'expand all' : 'collapse all'}
               </button>}
            {active.size > 0 &&
               <button type="button" className="pub-legend-reset" onClick={() => setActive(new Set())}>clear filters</button>}
         </div>
         : <div className="pub-legend" role="group" aria-label="Filter by category">
            {order.filter(c => counts.has(c)).map(chip)}
            {order.filter(c => counts.has(c)).length > 1 &&
               <span className="pub-legend-mode">(matches any)</span>}
         </div>}

      <LiveStatus>{`${shown.length} of ${items.length} entries shown`}</LiveStatus>

      <div className="pub-list">
         {byYear.map(([year, entries], i) => {
            const isYearCollapsed = collapsedYears.has(year);
            return <section className={`pub-year-group${isYearCollapsed ? ' collapsed' : ''}`} id={`y-${year}`} key={year}>
               <div className="pub-year">
                  {i > 0 &&
                     <button type="button" className="pub-year-nav up" aria-label="Previous (newer) year"
                        onClick={() => jump(byYear[i - 1][0])} />}
                  <h2 className="pub-year-heading">
                     <button type="button" className="pub-year-label" aria-expanded={!isYearCollapsed}
                        title={isYearCollapsed ? `Expand ${year}` : `Collapse ${year}`}
                        onClick={() => toggleYear(year)}>
                        {year}
                        <span className="pub-year-count">{entries.length}<span className="sr-only"> {entries.length === 1 ? 'entry' : 'entries'}</span></span>
                        <span className="pub-year-chevron" aria-hidden />
                     </button>
                  </h2>
                  {i < byYear.length - 1 &&
                     <button type="button" className="pub-year-nav down" aria-label="Next (older) year"
                        onClick={() => jump(byYear[i + 1][0])} />}
               </div>
               {!isYearCollapsed &&
               <ul className="pub-year-entries" role="list">
                  {entries.map(it =>
                     <li className="pub-entry" id={`e-${it.key}`} key={it.key} style={{ ['--cat-color']: categories[it.category].color } as CSSProperties}>
                        <div className="pub-tagcol">
                           <a className="pub-tag" href={entryHref(it.key)}
                              aria-label={`${categories[it.category].short}: ${categories[it.category].label} (link to this entry)`}
                              title={`${categories[it.category].label} (link to this entry)`}>{categories[it.category].short}</a>
                           {numbered && <span className="pub-num">{numbers.get(it.key)}</span>}
                        </div>
                        <div className="pub-body">
                           <div className="pub-entry-title" id={titleId(it)}>{it.title}</div>
                           {(it.people || it.crosslink) &&
                              <div className="pub-authors">
                                 {it.people}
                                 {it.crosslink &&
                                    <a className="pub-crosslink" {...namedWithTitle(it, 'crosslink')} href={it.crosslink.href} title={it.crosslink.title ?? it.crosslink.label}>
                                       <span className="pub-crosslink-diamond" aria-hidden>◆</span>{it.crosslink.label}
                                    </a>}
                              </div>}
                           {(it.date || it.venue || (it.links && it.links.length > 0)) &&
                              <div className="pub-meta">
                                 {it.date && <span className="pub-date">{it.date}</span>}
                                 {it.venue && <span className="pub-venue">{it.venue}</span>}
                                 {it.links && it.links.length > 0 &&
                                    <span className="pub-links">
                                       {it.links.map((l, n) =>
                                          <a key={l.href} className="pub-link" {...namedWithTitle(it, `link-${n}`)} href={l.href} target="_blank" rel="noreferrer">{l.label}</a>
                                       )}
                                    </span>}
                              </div>}
                           {it.extra && <div className="pub-extra">{it.extra}</div>}
                        </div>
                     </li>
                  )}
               </ul>}
            </section>;
         })}
      </div>
   </>;
}
