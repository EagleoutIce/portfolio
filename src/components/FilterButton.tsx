import type { ReactNode } from 'react';

interface FilterButtonProps {
   readonly active: boolean;
   readonly count?: number;
   /** how the filters of the row combine */
   readonly title: string;
   readonly onToggle: () => void;
   readonly children: ReactNode;
}

/** one toggle of a filter row, led by the number of entries it matches */
export function FilterButton({ active, count, title, onToggle, children }: FilterButtonProps) {
   return <button type="button" className={active ? 'filter-active' : 'filter-inactive'}
      aria-pressed={active} title={title} onClick={onToggle}>
      <span className="filter-count">{count}&times;</span>{children}
   </button>;
}
