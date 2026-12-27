import { useMemo } from 'react';
import { type MouseEvent, type ReactNode } from 'react';
import bibliography from '../../data/bibliography.json';
import { Tooltip } from 'react-tooltip';
import '../../components/BibliographySummary.css';
import { getServiceRoleInfo } from './Service';
import { getGrantCount, formatEuro } from './Honors';
import { getThesisCounts } from './Theses';
import { getTeachingDutySplitInfo } from './Teaching';
import { scrollTo } from '../../components/QuickLinks';

const ttStyle    = { padding: '5px 9px', lineHeight: 1.35 } as const;
const ttInner    = { maxWidth: '320px', wordBreak: 'break-word' } as const;
const linkStyle  = { color: 'inherit', textDecoration: 'none' } as const;
const yearSuffix = / '\d{2,4}$/;

const CSL_LABEL: Record<string, string> = {
  'paper-conference': 'Paper',
  'speech':           'Talk',
  'graphic':          'Poster',
  'book':             'Book',
  'article-journal':  'Article',
};

function parseBib(source: keyof typeof bibliography, label?: string) {
  const data    = bibliography[source].data as Record<string, unknown>[];
  const byConf  = new Map<string, number>();
  const byType  = new Map<string, number>();
  for (const entry of data) {
    const ev  = entry['event'] ?? entry['event-title'] ?? '';
    const raw = typeof ev === 'string' ? ev.trim() : '';
    if (raw) {
      const conf = raw.replace(yearSuffix, '').trim() || raw;
      byConf.set(conf, (byConf.get(conf) ?? 0) + 1);
    } else {
      byConf.set('Other', (byConf.get('Other') ?? 0) + 1);
    }
    const t = typeof entry['type'] === 'string' ? entry['type'] : '';
    if (t) byType.set(t, (byType.get(t) ?? 0) + 1);
  }
  const detail = Array.from(byConf.entries())
    .sort(([a], [b]) => a === 'Other' ? 1 : b === 'Other' ? -1 : a.localeCompare(b))
    .map(([c, n]) => n > 1 ? `${c} (${n}×)` : c)
    .join(', ');
  if (!label) {
    const topType = Array.from(byType.entries()).sort(([, a], [, b]) => b - a)[0]?.[0] ?? '';
    const base    = CSL_LABEL[topType] ?? 'Other';
    label = data.length === 1 ? base : `${base}s`;
  }
  return { total: data.length, detail, label };
}

function Badge({ id, href, count, label, full = label, tooltipContent }: {
  id: string; href: string; count: number; label: string; tooltipContent: ReactNode;
  /** the long form of an abbreviated label, for screen readers */
  full?: string;
}) {
  /* scroll explicitly: when the hash already matches (reload, or a quick link
     that pushed it via history), the browser fires no hashchange and the
     router never jumps */
  const onClick = (e: MouseEvent) => {
    if(!href.startsWith('#/') || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    scrollTo(href.slice(2));
  };
  return <li>
    <a id={id} href={href} className="conf-entry" style={linkStyle} onClick={onClick}>
      <span className="conf-count">{count}×</span>{label}
      {full !== label && <span className="sr-only"> ({full})</span>}
    </a>
    <Tooltip anchorSelect={`#${id}`} render={() => <>{tooltipContent}</>}
      place="top" style={ttStyle} positionStrategy="absolute" />
  </li>;
}

/** a slash between two kinds of badges, purely visual */
function Separator() {
  return <li className="conf-year-banner" aria-hidden="true"> / </li>;
}

export function PageSummary() {
  const pubEntries = useMemo(() => [
    { ...parseBib('paper',  'Publications'), key: 'papers',  href: '#/papers'             },
    { ...parseBib('talk',   'Talks'),        key: 'talks',   href: '#/talks'              },
    { ...parseBib('poster', 'Posters'),      key: 'posters', href: '#/posters'            },
    { ...parseBib('other'),                  key: 'other',   href: '#/other-publications' },
  ], []);

  const serviceRoles                               = getServiceRoleInfo();
  const { count: grantCount, grants: grantList, ownTotal: grantOwn, totalMin: grantMin, totalMax: grantMax } = getGrantCount();
  const { ba, ma }                                 = getThesisCounts();
  const teachingDuties                             = getTeachingDutySplitInfo();

  return <ul role="list" aria-label="At a glance" className="bib-summary-children page-summary" style={{ marginTop: '1em', marginBottom: '-.5em', textAlign: 'center' }}>
    {pubEntries.filter(e => e.total > 0).map(({ key, href, label, total, detail }) =>
      <Badge key={key} id={`page-sum-${key}`} href={href} count={total} label={label} tooltipContent={detail} />
    )}

    <Separator />

    {serviceRoles.map(({ abbr, full, count, confs }) =>
      <Badge key={abbr}
        id={`page-sum-svc-${abbr.toLowerCase().replace(/[^a-z]+/g, '-')}`}
        href="#/service" count={count} label={abbr} full={full}
        tooltipContent={`${full}: ${confs.join(', ')}`} />
    )}

    {(ba.count > 0 || ma.count > 0 || teachingDuties.lecturer.count > 0 || teachingDuties.teachingAssistant.count > 0) && <>
      <li className="page-summary-break" aria-hidden="true" />
      {teachingDuties.lecturer.count > 0 && <Badge id="page-sum-teaching-lecturer" href="#/teaching" count={teachingDuties.lecturer.count} label="Lecturer"
        tooltipContent={<div style={ttInner}>
          Lecturer duties (incl. guest lectures): {teachingDuties.lecturer.duties.join(', ')}
        </div>} />}
      {teachingDuties.teachingAssistant.count > 0 && <Badge id="page-sum-teaching-ta" href="#/teaching" count={teachingDuties.teachingAssistant.count} label="TA" full="Teaching Assistant"
        tooltipContent={<div style={ttInner}>
          Teaching Assistant duties: {teachingDuties.teachingAssistant.duties.join(', ')}
        </div>} />}
      {(ba.count > 0 || ma.count > 0) && <Badge id="page-sum-theses" href="#/theses" count={ba.count + ma.count} label="Theses"
        tooltipContent={<div style={ttInner}>
          {ba.count > 0 && <div>Bachelor's ({ba.count}): {[...ba.students].sort((a, b) => a.localeCompare(b)).join(', ')}</div>}
          {ma.count > 0 && <div>Master's ({ma.count}): {[...ma.students].sort((a, b) => a.localeCompare(b)).join(', ')}</div>}
        </div>} />}
    </>}

    {grantCount > 0 && <>
      <Separator />
      <Badge id="page-sum-grants" href="#/honors-awards-and-grants" count={grantCount} label="Grants"
        tooltipContent={<div style={ttInner}>
          {grantList.slice(0, 3).map(({ title, amount }, i) => {
            const short = title.length > 45 ? `${title.slice(0, 42)}…` : title;
            return <div key={i}>{short}{amount !== undefined && ` (${amount})`}</div>;
          })}
          {grantList.length > 3 && <div>…</div>}
          {grantMax > 0 && <div style={{ marginTop: '.4em' }}>
            As PI: <strong>{formatEuro(grantOwn)}</strong> (overall: {grantMin === grantMax
              ? <strong>{formatEuro(grantMax)}</strong>
              : <><strong>{formatEuro(grantMin)}</strong> – {formatEuro(grantMax)}</>})
          </div>}
        </div>} />
    </>}
  </ul>;
}
