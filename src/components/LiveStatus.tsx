import type { ReactNode } from 'react';

/** visually hidden, but screen readers announce its text whenever it changes,
    e.g. the number of entries left after filtering */
export function LiveStatus({ children }: { readonly children: ReactNode }) {
   return <span role="status" className="sr-only">{children}</span>;
}
