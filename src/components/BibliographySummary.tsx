import { useMemo } from "react";
import bibliography from "../data/bibliography.json";
import { caps } from "../util/text";
import { YearSummary, type YearBlock } from "./YearSummary";

export interface BibliographySummaryProps {
   /** the pre-rendered bibliography sources to summarize, labelled by kind */
   readonly sources: { [label: string]: keyof typeof bibliography };
}

export function BibliographySummary({ sources }: BibliographySummaryProps) {
   const years = useMemo((): YearBlock[] => {
      // assume that conference names follow the scheme `<name> '<year>`
      const yearMatch = /([^']*) '(\d{2,4})$/;
      // year -> conference -> publication type -> count
      const byYear: Map<number, Map<string, Map<string, number>>> = new Map();
      for(const [type, source] of Object.entries(sources)) {
         for(const entry of bibliography[source].data as Record<string, unknown>[]) {
            const match = String(entry['event'] ?? entry['event-title'] ?? '').match(yearMatch);
            if(!match) {
               continue;
            }
            const year = 2000 + parseInt(match[2].slice(-2));
            const conf = match[1].trim();
            if(!byYear.has(year)) {
               byYear.set(year, new Map());
            }
            const confs = byYear.get(year)!;
            if(!confs.has(conf)) {
               confs.set(conf, new Map());
            }
            const types = confs.get(conf)!;
            types.set(type, (types.get(type) ?? 0) + 1);
         }
      }
      return Array.from(byYear.entries())
         .sort(([a], [b]) => b - a)
         .map(([year, confs]) => ({
            year,
            chips: Array.from(confs.entries())
               .sort(([a], [b]) => a.localeCompare(b))
               .map(([conf, types]) => ({
                  key: conf,
                  count: Array.from(types.values()).reduce((a, b) => a + b, 0),
                  label: caps(conf, conf),
                  detail: Array.from(types.entries())
                     .map(([type, count]) => `${count}×${type}${count === 1 ? '' : 's'}`).join(', ')
               }))
         }));
   }, [sources]);

   return <YearSummary years={years} />;
}
