import { PageFooter } from './PageFooter';
import { useLayoutEffect, type ReactNode } from 'react';
import { usePage } from '../util/a11y';
import '../pages/publications/PublicationsPage.css';
import './DetailPage.css';

interface DetailPageProps {
   readonly title: string;
   /** section id on the overview to return to */
   readonly back: string;
   /** smaller text, for long lists */
   readonly compact?: boolean;
   readonly children: ReactNode;
}

export function DetailPage({ title, back, compact, children }: DetailPageProps) {
   usePage(title);
   useLayoutEffect(() => { window.scrollTo(0, 0); }, []);
   return <div className={`pub-page${compact ? '' : ' detail-page'}`}>
      <nav className="pub-topbar" aria-label="Back">
         <a className="pub-back" href={`#/${back}`}><span aria-hidden="true">&larr; </span>back to overview</a>
      </nav>
      <main id="main-content">
         <h1 className="pub-title">{title}</h1>
         {children}
      </main>
      <PageFooter />
   </div>;
}
