import { useMemo } from 'react';
import { DetailPage } from '../../components/DetailPage';
import { loadAllBib } from '../../data/bibSources';
import { CategorizedList, type CatItem } from '../../components/CategorizedList';
import { CATEGORY, CATEGORY_ORDER, getPublicationsItems } from './publicationsData';
import { withTimelineCrosslinks } from '../timeline/timelineSources';

async function downloadAllBib() {
   const url = URL.createObjectURL(new Blob([await loadAllBib()], { type: 'application/x-bibtex' }));
   const a = document.createElement('a');
   a.href = url;
   a.download = 'sihler-publications.bib';
   a.click();
   URL.revokeObjectURL(url);
}

export function PublicationsPage() {
   const items = useMemo<CatItem[]>(() => getPublicationsItems(), []);

   return <DetailPage title="Publications" back="publications" compact>
      <p className="pub-lead">
         A detailed, color-coded listing of my publications, talks, and posters. You can
         {' '}<button type="button" className="pub-inline-link" onClick={() => void downloadAllBib()}>download the <span className="code">.bib</span> files</button>{' '}
         or see the compact overview on the <a className="pub-inline-link" href="#/publications">main page</a>.
      </p>

      <CategorizedList {...withTimelineCrosslinks({ categories: CATEGORY, order: CATEGORY_ORDER, items }, 'publication')} />
   </DetailPage>;
}
