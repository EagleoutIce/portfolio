import { Icon } from './Icon';
import { typeset } from "../util/text";
import { useMemo, useState } from "react";
import { Collapsible } from "./Collapsible";
import { LiveStatus } from "./LiveStatus";
import "./News.css"
import { getLastUpdated } from "./LastUpdated";
import { faTimes } from "@fortawesome/free-solid-svg-icons";
import { news, type NewsItem } from "../data/news";

export function News() {
   const [showLast, setShowLast] = useState(5);
   const [filter, setFilter] = useState('');

   const filteredNews = useMemo(() => {
      const filterFor = new RegExp(filter.toLowerCase().replace(/\s+/g, '.*').trim(), 'i');
      return news.filter(item =>
         filterFor.test(item.text) || filterFor.test(getDate(item))  || filterFor.test(getDate(item, false))
      );
   }, [filter])

   return <Collapsible className="news" title="News" heading="h2" extra={open =>
      !open && <span className="news-teaser">{getDate(news[0])}: {typeset(news[0].text)}</span>
   }>
      {/* shown in the line of the title, but not part of the summary: controls
          in there would belong to the toggle */}
      <div className="news-filter-box" role="search" aria-label="News">
         <input type="text" className="news-filter" placeholder="filter news" aria-label="filter news" value={filter}
            onChange={e => setFilter(e.target.value)}
         />{filter.length > 0 &&
            <button type="button" className='clear-news' aria-label='clear the news filter' onClick={() => setFilter('')}><Icon icon={faTimes} /></button>}
         <LiveStatus>{filter.length > 0 && `${filteredNews.length} matching news`}</LiveStatus>
      </div>
      <ul role="list">
         {filteredNews.slice(0, showLast).map((item, index) => (
            <li key={index} style={{
               opacity: showLast <= 5 && filteredNews.length > 5 ? 
                  1 - (index / 5) : 1
            }}>
               <time className="date" dateTime={item.when.toISOString().slice(0, 10)}>{getDate(item)}:</time> <span className="news-content">{item.link ? <a href={item.link} {...item.link.startsWith('#') ? {} : { target: '_blank', rel: 'noreferrer' }} className="link">{typeset(item.text)}</a> : <span className="link" style={{ color: 'var(--text)' }}>{typeset(item.text)}</span>}</span>
            </li>
         ))}
      </ul>
      <div className="show-more">
         {filteredNews.length > showLast &&
            <><button type="button" aria-label="show more news" onClick={() => setShowLast(showLast + 5)}>
               show more
            </button>
            &emsp;</>}
         {(showLast > 5 || filteredNews.length <= showLast) && filteredNews.length >= 5 &&
            <><button type="button" aria-label="show less news" onClick={() => setShowLast(showLast - 5)}>
               show less
            </button>
            &emsp;
            <button type="button" aria-label="reset the number of news shown" onClick={() => setShowLast(5)}>
               reset
            </button>
            &emsp;</>}
         <span className="news-asof">as of {getLastUpdated()}</span>
      </div>
   </Collapsible>;
}

function getDate(item: NewsItem, short = true) {
   return item.when.toLocaleDateString('en-US', {
      year: 'numeric',
      month: short ? 'short' : 'long',
      day: 'numeric'
   });
}
