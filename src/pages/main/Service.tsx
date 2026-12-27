import { useRef, useState, type CSSProperties } from 'react';
import type { CatDef, CatItem } from '../../components/CategorizedList';
import serviceData from '../../data/service.json';
import { Collapsible } from '../../components/Collapsible';
import { escapeId } from '../../util/id';
import './Service.css';
import ShortLong from '../../components/Acronym';
import { FilterButton } from '../../components/FilterButton';
import { LiveStatus } from '../../components/LiveStatus';
import { YearSummary } from '../../components/YearSummary';

const TypeMap = {
   'reviewing': 'Reviewer',
   'artifact-eval': 'Artifact Evaluation',
   'junior-pc': 'Junior PC',
   'local-chair': 'Local Chair',
   'web-chair': 'Web Chair'
} as const;

interface Entry {
   readonly type: keyof typeof TypeMap;
   readonly conference: string;
   readonly shortTitle: string;
   readonly year: number;
   readonly link: string;
   readonly order?: number;
   readonly note?: string;
   /** overrides the role label (e.g. a combined "Reviewer / MHFA") */
   readonly role?: string;
   /** extra line shown in the reveal once the card opens */
   readonly detail?: string;
}

const entries = serviceData as Entry[];


/* the top-of-page summary groups service by the same high-level categories as
   the section filters, so Junior PC folds into Reviewer and the chair roles
   (Local/Web) collapse into a single "Chair" badge instead of listing apart */
export function getServiceRoleInfo(): Array<{ abbr: string; full: string; count: number; confs: string[]; }> {
   const byCat = new Map<ServiceCategory, { count: number; confs: string[]; }>();
   for(const entry of entries.toSorted((a, b) => b.year - a.year)) {
      const cat = typeToCategory[entry.type];
      if(!byCat.has(cat)) byCat.set(cat, { count: 0, confs: [] });
      const r = byCat.get(cat)!;
      r.count++;
      r.confs.push(entry.shortTitle);
   }
   return (Object.keys(CategoryMap) as ServiceCategory[])
      .filter(k => byCat.has(k))
      .map(k => ({
         abbr: CategoryMap[k].abbr,
         full: CategoryMap[k].full,
         ...byCat.get(k)!,
         confs: byCat.get(k)!.confs.toSorted((a, b) => a.localeCompare(b)),
      }));
}

const SERVICE_CATEGORIES: Record<ServiceCategory, CatDef> = {
   chair: { label: 'Chair', short: 'CHR', color: '#b8873b' },
   'artifact-eval': { label: 'Artifact Evaluation', short: 'AE', color: '#4f8a5b' },
   reviewer: { label: 'Reviewer', short: 'REV', color: '#3b7bb8' },
};

export function getServiceList(): { categories: Record<string, CatDef>; order: string[]; items: CatItem[] } {
   const items: CatItem[] = entries.map((e, i) => ({
      key: escapeId(`svc-${e.shortTitle}-${e.role ?? e.type}-${i}`),
      category: typeToCategory[e.type],
      year: e.year,
      title: e.conference,
      people: e.role ?? TypeMap[e.type],
      venue: e.shortTitle,
      links: [{ label: 'link', href: e.link }],
      extra: e.detail,
   }));
   return { categories: SERVICE_CATEGORIES, order: ['chair', 'artifact-eval', 'reviewer'], items };
}

export function ServiceSummary() {
   const byYear = new Map<number, Map<ServiceCategory, number>>();
   for(const { year, type } of entries) {
      if(!byYear.has(year)) byYear.set(year, new Map());
      const counts = byYear.get(year)!;
      const cat = typeToCategory[type];
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
   }

   return <YearSummary years={Array.from(byYear.entries())
      .sort(([a], [b]) => b - a)
      .map(([year, counts]) => ({
         year,
         chips: (Object.keys(CategoryMap) as ServiceCategory[])
            .filter(cat => counts.has(cat))
            .map(cat => {
               const { abbr, full } = CategoryMap[cat];
               return {
                  key: cat,
                  count: counts.get(cat)!,
                  label: abbr === full ? full : <ShortLong short={abbr} long={full} />
               };
            })
      }))} />;
}

export type ServiceType = keyof typeof TypeMap;

/* higher-level filter categories: several related roles collapse into one
   toggle (Junior PC counts as reviewing, all chair roles as "Chair"). the key
   order is the display order everywhere (summary, filters, list), with the most
   senior role first */
const CategoryMap = {
   'chair': { full: 'Chair', abbr: 'Chair', types: ['local-chair', 'web-chair'] },
   'artifact-eval': { full: 'Artifact Evaluation', abbr: 'AE', types: ['artifact-eval'] },
   'reviewer': { full: 'Reviewer', abbr: 'Reviewer', types: ['reviewing', 'junior-pc'] },
} as const satisfies Record<string, { full: string; abbr: string; types: readonly ServiceType[] }>;

export type ServiceCategory = keyof typeof CategoryMap;

const typeToCategory = (() => {
   const map = {} as Record<ServiceType, ServiceCategory>;
   for(const key of Object.keys(CategoryMap) as ServiceCategory[]) {
      for(const t of CategoryMap[key].types) {
         map[t] = key;
      }
   }
   return map;
})();

/** filter categories present in the data with their totals, in display order */
export function getServiceTypes(): Array<{ key: ServiceCategory; full: string; count: number }> {
   const counts = new Map<ServiceCategory, number>();
   for(const e of entries) {
      const cat = typeToCategory[e.type];
      counts.set(cat, (counts.get(cat) ?? 0) + 1);
   }
   return (Object.keys(CategoryMap) as ServiceCategory[])
      .filter(k => counts.has(k))
      .map(k => ({ key: k, full: CategoryMap[k].full, count: counts.get(k)! }));
}

/** one compact card: role + conference pill, full name revealed on hover */
function serviceCard({ type, conference, shortTitle, link, note, role, detail }: Entry, age: number) {
   // fade gently with age; upcoming (not-yet-happened) entries are dimmed too
   const opacity = age < 0 ? 0.75 : Math.max(0.55, 1 - age * 0.12);
   return <li key={`${shortTitle}-${role ?? type}`}>
      <a href={link} target="_blank" rel="noreferrer" style={{ ['--card-opacity']: opacity } as CSSProperties}>
         <span className='service-card-top'>
            <span className='service-role'>{role ?? TypeMap[type]}</span>
            <span className='service-conf'>
               {shortTitle.replace(/\s*'\d{2}$/, '')}{note && <span className='service-note'> ({note})</span>}
            </span>
         </span>
         <span className='service-reveal'>
            <span className='service-conference' title={conference}>
               {conference}{detail && <span className='service-detail'>{detail}</span>}
            </span>
         </span>
      </a>
   </li>;
}

/* the cards of one year. hovering a card reveals the full names of every card
   that shares its visual row (same offsetTop), so a wrapped grid expands one
   row at a time instead of the whole year */
function ServiceGrid({ entries, age }: { entries: Entry[]; age: number }) {
   const ref = useRef<HTMLUListElement>(null);

   const highlightRow = (target: HTMLElement | null) => {
      const ul = ref.current;
      if(!ul) return;
      const top = target ? target.offsetTop : null;
      for(const li of Array.from(ul.children) as HTMLElement[]) {
         li.classList.toggle('row-hover', top !== null && li.offsetTop === top);
      }
   };

   return <ul className='service-grid' role='list' ref={ref}
      onMouseMove={e => highlightRow((e.target as HTMLElement).closest('li'))}
      onMouseLeave={() => highlightRow(null)}>
      {entries.map(e => serviceCard(e, age))}
   </ul>;
}

/** a whole year, its label on the left rail and its cards to the right */
function serviceYearGroup(year: number, es: Entry[], age: number, Heading: 'h3' | 'h4') {
   return <section className='service-year-group' key={`yg-${year}`}>
      <Heading className='service-year-head'>{year}</Heading>
      <ServiceGrid entries={es} age={age} />
   </section>;
}

export function getService(cats?: ReadonlySet<ServiceCategory>) {
   const now = new Date();
   const nowFraction = now.getFullYear() + now.getMonth() / 12;

   const sorted = entries
      .filter(e => !cats || cats.size === 0 || cats.has(typeToCategory[e.type]))
      .toSorted((a, b) => {
         if(b.year - a.year !== 0) return b.year - a.year;
         if((a.order ?? 0) - (b.order ?? 0) !== 0) return (b.order ?? 0) - (a.order ?? 0);
         return a.conference.localeCompare(b.conference);
      });

   // group by year (desc) so the timeline reads in strict chronological order
   const byYear = new Map<number, Entry[]>();
   for(const e of sorted) {
      if(!byYear.has(e.year)) byYear.set(e.year, []);
      byYear.get(e.year)!.push(e);
   }

   // keep recent service in view, collapse whole years older than 2 years
   const current: JSX.Element[] = [];
   const older: JSX.Element[] = [];
   let olderCount = 0;
   for(const [year, es] of byYear) {
      const age = nowFraction - year;
      if(age > 2) {
         /* one level deeper, below the heading of the collapsed section */
         older.push(serviceYearGroup(year, es, age, 'h4'));
         olderCount += es.length;
      } else {
         current.push(serviceYearGroup(year, es, age, 'h3'));
      }
   }
   return { current, older, olderCount, count: sorted.length };
}

export function MyService() {
  const [types, setTypes] = useState<ReadonlySet<ServiceCategory>>(new Set());
  const toggle = (type: ServiceCategory) => setTypes(prev => {
    const next = new Set(prev);
    if(next.has(type)) {
      next.delete(type);
    } else {
      next.add(type);
    }
    return next;
  });
  const { current, older, olderCount, count } = getService(types);
  return <>
   <p className='plain'>I serve(d) as chair, reviewer, or artifact evaluator for the following conferences:</p>
   <ServiceSummary />
   <div className='filter-row' role='group' aria-label='Filter service by role'>
      {getServiceTypes().map(({ key, full, count }) =>
        <FilterButton key={key} active={types.has(key)} count={count}
          title="shows entries matching any selected role" onToggle={() => toggle(key)}>
          {full}
        </FilterButton>
      )}
      <span className='filter-mode'>(matches any)</span>
   </div>
   <LiveStatus>{`${count} service ${count === 1 ? 'entry' : 'entries'} shown`}</LiveStatus>
   <div className='service-timeline'>
      {current}
   </div>
   {older.length > 0 &&
      <Collapsible title='Earlier service' heading='h3' light
         count={`${olderCount} ${olderCount === 1 ? 'entry' : 'entries'}`}>
         <div className='service-timeline service-timeline-older'>{older}</div>
      </Collapsible>
   }
 </>;
}
