import "./LastUpdated.css"

/** updated automatically in the ci */
const LAST_UPDATED = "2024-01-01T00:00:00";

function lastUpdated(): Date {
   // we do the string cast here so TS isn't confused whenever the comparison is incompatible
   return new Date(LAST_UPDATED as string === "2024-01-01T00:00:00" ? Date.now() : LAST_UPDATED);
}

export function getLastUpdated(): string {
   return lastUpdated().toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
   })
}

export function LastUpdated() {
   return <div className="last-updated-position">
      Updated <time className="last-updated-date" dateTime={lastUpdated().toISOString()}>{
         getLastUpdated()
      }</time>
   </div>;
}