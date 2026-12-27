import { MaybeLink } from "../../components/MaybeLink";
import { faGithub } from "@fortawesome/free-brands-svg-icons";
import { faFilePdf, faInfoCircle } from "@fortawesome/free-solid-svg-icons";
import { SocialMediaIcon } from "../../components/SocialMediaIcon";
import ShortLong from "../../components/Acronym";
import { escapeId } from "../../util/id";
import type { CatDef, CatItem } from "../../components/CategorizedList";
import { monthToString } from "./Honors";
import teachingData from "../../data/teaching.json";
import slidesData from "../../data/slides.json";
import documentsData from "../../data/documents.json";
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { StaticQuickLinks } from '../../components/QuickLinks';
import { SectionHeading } from '../../components/SectionHeading';
import { FilterButton } from '../../components/FilterButton';
import { LiveStatus } from '../../components/LiveStatus';
import { Pagination } from '../../components/Pagination';
import { Collapsible } from '../../components/Collapsible';
import { SlideDecks } from '../../components/SlideDecks';
import './Teaching.css';
import { getTheses, getThesisTypes, type ThesisType } from './Theses';

interface Term {
   year: number;
   term: 'WT' | 'ST';
   /** short topic supervised that term, shown next to the term */
   topic?: string;
   /** full title behind the topic, shown as its tooltip */
   desc?: string;
   href?: string;
   github?: string;
   /** the slides as a PDF, shown as an icon next to the term */
   pdf?: string;
   /** links for this term only, added to the course's on the detail page */
   material?: { label: string; href: string }[];
   /** free-form addition, e.g. "[some lecturing]" */
   suffix?: string;
}

interface Teaching {
   name: string;
   /** language of the name, if it is not English */
   lang?: string;
   role: 'teaching-assistant' | 'tutor' | 'lecturer' | 'guest-lecturer';
   /** category on the detail page, defaults to the role */
   category?: string;
   note?: string;
   link?: string;
   material?: { label: string; href: string }[];
   terms: Term[];
}

interface Ressource {
   title: string;
   href: string;
   cover: string;
}

/** a deck shows several pages, which cycle in its card */
interface SlideRessource extends Omit<Ressource, 'cover'> {
   cover: string[];
}

const teaching = teachingData as Teaching[];
const slides = slidesData as SlideRessource[];
const documents = documentsData as Ressource[];

export type TeachingRole = Teaching['role'];

const RoleMap: Record<TeachingRole, { short: string; long: string }> = {
   'teaching-assistant': { short: 'ta', long: 'Teaching Assistant (Exercise Instructor)' },
   'tutor': { short: 't', long: 'Tutor' },
   'lecturer': { short: 'l', long: 'Lecturer' },
   'guest-lecturer': { short: 'gl', long: 'Guest Lecturer' }
};

const LECTURE_CATEGORIES: Record<string, CatDef> = {
   'lecturer': { label: 'Lecturer', short: 'LEC', color: '#3b7bb8' },
   'project': { label: 'Project', short: 'PRJ', color: '#c0524b' },
   'guest-lecturer': { label: 'Guest Lecturer', short: 'GL', color: '#7a6fb0' },
   'teaching-assistant': { label: 'Teaching Assistant', short: 'TA', color: '#4f8a5b' },
   'tutor': { label: 'Tutor', short: 'TUT', color: '#b8873b' },
};

function termLabel({ year, term }: Term) {
   const short = <span className='small-caps'>{term.toLowerCase()}</span>;
   return term === 'WT'
      ? <><ShortLong short={short} long="Winter Term" />&nbsp;{year}/{String((year + 1) % 100).padStart(2, '0')}</>
      : <><ShortLong short={short} long="Summer Term" />&nbsp;{year}</>;
}

function termNode(name: string, t: Term) {
   const label = <span style={{ whiteSpace: 'nowrap' }}>{termLabel(t)}</span>;
   const icons = <>
      {t.pdf && <>&nbsp;<SocialMediaIcon icon={faFilePdf} className="small" href={t.pdf} label={`${name} slides as PDF`} /></>}
      {t.github && <>&nbsp;<SocialMediaIcon icon={faGithub} className="small" href={t.github} label={`${name} material on GitHub`} /></>}
   </>;
   if(t.topic) {
      return <>{label}&nbsp;<ShortLong long={t.desc ?? t.topic} spoken={t.href ? 'none' : 'append'}
         short={<>({t.topic})&nbsp;<SocialMediaIcon icon={faInfoCircle} className="small" href={t.href} label={`details on ${t.desc ?? t.topic}`} /></>} />{icons}</>;
   }
   if(t.github || t.pdf) {
      return <>{label}{icons}</>;
   }
   return t.suffix ? <>{label}&nbsp;{t.suffix}</> : label;
}

export function getLecturesList(): { categories: Record<string, CatDef>; order: string[]; items: CatItem[] } {
   const items: CatItem[] = [];
   for(const { name, lang, role, category, link, note, material, terms } of teaching) {
      const links = [
         ...(link ? [{ label: 'course', href: link }] : []),
         ...(material ?? []),
      ];
      for(const [i, t] of terms.entries()) {
         /* a course can run several times in one term, number the repetitions */
         const repetition = terms.slice(0, i).filter(o => o.year === t.year && o.term === t.term).length;
         const termLinks = [...links, ...(t.material ?? [])];
         const month = t.term === 'WT' ? 10 : 4;
         items.push({
            key: `${escapeId(name)}-${t.year}-${t.term}${repetition > 0 ? `-${repetition + 1}` : ''}`,
            category: category ?? role,
            year: t.year,
            month,
            title: <><span lang={lang}>{name}</span>{t.topic && <>&nbsp;&mdash;&nbsp;{t.topic}</>}</>,
            people: note,
            date: monthToString[month - 1],
            venue: t.term === 'WT' ? 'Winter Term' : 'Summer Term',
            links: t.href ? [...termLinks, { label: 'details', href: t.href }] : termLinks,
            extra: t.desc,
         });
      }
   }
   return {
      categories: LECTURE_CATEGORIES,
      order: ['lecturer', 'project', 'guest-lecturer', 'teaching-assistant', 'tutor'],
      items,
   };
}

export function getTeachings(types?: ReadonlySet<TeachingRole>): { def: JSX.Element[], roles: Map<TeachingRole, number> } {
   const roles = new Map<TeachingRole, number>();
   for(const { role, terms } of teaching) {
      roles.set(role, (roles.get(role) ?? 0) + terms.length);
   }
   const def = teaching
      .filter(({ role }) => !types || types.size === 0 || types.has(role))
      .toSorted((a, b) => a.name.localeCompare(b.name))
      .map(({ name, lang, terms, link, role, note }) => {
         const { short, long } = RoleMap[role];
         const style = { '--role-color': LECTURE_CATEGORIES[role].color } as CSSProperties;
         return <li key={name} className='teaching-entry' style={style}>
            <ShortLong short={<span className='teaching-role-tag'>{short}</span>} long={long} />
            <MaybeLink href={link} lang={lang} tooltip={note}><strong>{name}</strong></MaybeLink><span className='teaching-count'>{terms.length}&times;</span><br />
            <span className='teaching-terms'>
               {terms.map((t, i) => <span key={i} className='teaching-term'>{termNode(name, t)}</span>)}
            </span>
         </li>;
      });
   return { def, roles };
}

/** teaching duties (everything but tutoring), split into lecturing and assisting */
export function getTeachingDutySplitInfo(): {
   lecturer: { count: number; duties: string[] };
   teachingAssistant: { count: number; duties: string[] };
} {
   const split = {
      lecturer: { count: 0, duties: [] as string[] },
      teachingAssistant: { count: 0, duties: [] as string[] }
   };
   for(const { name, role, terms } of teaching) {
      if(role === 'tutor') {
         continue;
      }
      const to = role === 'teaching-assistant' ? split.teachingAssistant : split.lecturer;
      to.count += terms.length;
      to.duties.push(`${name} (${terms.length}×)`);
   }
   split.lecturer.duties.sort((a, b) => a.localeCompare(b));
   split.teachingAssistant.duties.sort((a, b) => a.localeCompare(b));
   return split;
}

export function getSlides() {
   return <SlideDecks decks={slides.map(({ title, href, cover }) => ({ title, href, pages: cover }))} />;
}

export function getDocuments() {
   return documents.map(({ title, href, cover }) =>
      <li className="document-container" key={title}><a href={href} target="_blank" rel="noreferrer">
         <div className="document-caption" title={title}>{title}</div>
         <img src={cover} alt="" className="document-cover" loading="lazy" decoding="async" />
      </a></li>);
}

const THESES_PAGE_SIZE = 5;

/* doubles as the legend for the role abbreviations used in the list */
const roleLegend = [
   ['tutor', 't', 'Tutor'],
   ['teaching-assistant', 'ta', 'Teaching Assistant'],
   ['lecturer', 'l', 'Lecturer'],
   ['guest-lecturer', 'gl', 'Guest Lecturer']
] as const;

export function SupervisedTheses() {
   const [selectedType, setSelectedType] = useState<ThesisType | undefined>(undefined);
   const [page, setPage] = useState(0);
   const allTheses = useMemo(() => getTheses(), []);

   /* the news deep-link to single theses (#/link-<title>), make sure the
      target is on the visible page before the router scrolls to it */
   useEffect(() => {
      const jumpToTarget = () => {
         const hash = decodeURIComponent(window.location.hash);
         if(!hash.startsWith('#/link-')) {
            return;
         }
         const target = hash.slice('#/link-'.length);
         const index = allTheses.findIndex(t => t.id === target);
         if(index >= 0) {
            setSelectedType(undefined);
            setPage(Math.floor(index / THESES_PAGE_SIZE));
         }
      };
      jumpToTarget();
      window.addEventListener('hashchange', jumpToTarget);
      return () => window.removeEventListener('hashchange', jumpToTarget);
   }, [allTheses]);

   const toggle = (type: ThesisType) => {
      setSelectedType(prev => prev === type ? undefined : type);
      setPage(0);
   };

   const visible = selectedType === undefined ? allTheses : allTheses.filter(t => t.type === selectedType);
   const totalPages = Math.ceil(visible.length / THESES_PAGE_SIZE);
   const currentPage = Math.min(page, Math.max(0, totalPages - 1));

   return <>
      <div className='filter-row' role='group' aria-label='Filter theses by type'>
         {getThesisTypes().map(({ key, abbr, label, count }) =>
            <FilterButton key={key} active={selectedType === key} count={count}
               title="shows entries of the selected type (exclusive)" onToggle={() => toggle(key)}>
               <span className='small-caps'>{abbr}</span> = {label}
            </FilterButton>
         )}
         <span className='filter-mode'>(exclusive)</span>
      </div>
      <LiveStatus>{`${visible.length} ${visible.length === 1 ? 'thesis' : 'theses'}, page ${currentPage + 1} of ${Math.max(1, totalPages)}`}</LiveStatus>
      {/* reversed enumeration so the newest entry shows the total count */}
      <ol className='teachings-list theses-list' reversed start={visible.length - currentPage * THESES_PAGE_SIZE}>
         {visible.slice(currentPage * THESES_PAGE_SIZE, (currentPage + 1) * THESES_PAGE_SIZE).map(t => t.li)}
      </ol>
      <Pagination current={currentPage} total={totalPages} onChange={setPage} label="Supervised theses" />
   </>;
}

export function MyTeaching() {
   const [roles, setRoles] = useState<ReadonlySet<TeachingRole>>(new Set());
   const toggle = (role: TeachingRole) => setRoles(prev => {
      const next = new Set(prev);
      if(next.has(role)) {
         next.delete(role);
      } else {
         next.add(role);
      }
      return next;
   });
   const { def: teachings, roles: teachingCounts } = getTeachings(roles);
   const slides = getSlides();
   const documents = getDocuments();
   return <>
      <StaticQuickLinks label="Teaching" sections={{
         lectures: { page: 'lectures' },
         theses: { page: 'theses' },
         slides: { page: 'slides' },
         documents: { page: 'documents' }
      }} />

      <SectionHeading id="lectures" as="h3" href="#/all-lectures" linkHint="detailed list">Lectures, Seminars, and Projects</SectionHeading>
      <p className='plain'>As part of my work at Ulm University, I am involved in teaching:</p>

      <div className='filter-row' role='group' aria-label='Filter teaching by role'>
         {roleLegend.map(([type, abbr, label]) =>
            <FilterButton key={type} active={roles.has(type)} count={teachingCounts.get(type)}
               title="shows entries matching any selected role" onToggle={() => toggle(type)}>
               <span className='small-caps'>{abbr}</span> = {label}
            </FilterButton>
         )}
         <span className='filter-mode'>(matches any)</span>
      </div>
      <LiveStatus>{`${teachings.length} ${teachings.length === 1 ? 'course' : 'courses'} shown`}</LiveStatus>

      <ul className='teachings-list lectures-columns lectures-list' role='list'>
         {teachings}
      </ul>

      <p className="plain">I have also created various teaching materials, including partial and complete lectures (e.g., with "<a className="link" target="_blank" rel="noreferrer" lang="de" href="https://www.uni-ulm.de/in/sp/teaching/grundlagen-der-praktischen-informatik/">Grundlagen der praktischen Informatik</a>", "<a className="link" target="_blank" rel="noreferrer" href="https://www.uni-ulm.de/in/sp/teaching/software-quality-assurance/">Software Quality Assurance</a>", and "<a className="link" target="_blank" rel="noreferrer" href="https://www.uni-ulm.de/in/sp/teaching/functional-programming-2/">Functional Programming 2</a>").</p>

      <SectionHeading id="theses" as="h3" href="#/all-theses" linkHint="detailed list">Supervised Theses</SectionHeading>

      <p className='plain'>So far, I had the pleasure of supervising the following theses:</p>
      <p className='plain' style={{ fontSize: 'smaller', color: 'var(--soft-text)' }}>
         Please note that this list only contains theses whose authors agreed to be listed and named publicly.
      </p>

      <SupervisedTheses />

      <SectionHeading id="slides" as="h3">Slides</SectionHeading>
      {slides}
      <div className='no-outer main'>
         For more, check out my <a target="_blank" rel="noreferrer" href="https://github.com/EagleoutIce" >GitHub Page</a>.
      </div>

      <Collapsible title={<SectionHeading id="documents" as="h3">Documents</SectionHeading>}
         count={`${documents.length} ${documents.length === 1 ? 'document' : 'documents'}`}>
         <ul className='documents-list' role='list'>
            {documents}
         </ul>
         <div className='no-outer main'>
            For more, check out my <a target="_blank" rel="noreferrer" href="https://github.com/EagleoutIce" >GitHub Page</a>.
         </div>
      </Collapsible>
   </>;
}
