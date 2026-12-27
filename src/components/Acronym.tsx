import type { ReactNode } from "react";
import { INLINE_TOOLTIP_ID } from "../util/text";

interface ShortLongProps {
   readonly short: ReactNode;
   readonly long: string;
   /** the tooltip only opens on hover, so screen readers get the long form as
       text: instead of the short one, after it (needed if the short form holds a
       link), or not at all if the short form already names it */
   readonly spoken?: 'replace' | 'append' | 'none';
}

export default function ShortLong({ short, long, spoken = 'replace' }: ShortLongProps) {
   return <>
      <span style={{ cursor: 'help' }} aria-hidden={spoken === 'replace' ? true : undefined}
         data-tooltip-id={INLINE_TOOLTIP_ID} data-tooltip-content={long}>{short}</span>
      {spoken !== 'none' && <span className="sr-only">{spoken === 'append' ? ` (${long})` : long}</span>}
   </>;
}
