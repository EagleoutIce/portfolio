import type { ReactNode } from 'react';
import { INLINE_TOOLTIP_ID } from '../util/text';

interface MaybeLinkProps {
   readonly href?: string;
   readonly className?: string;
   readonly id?: string;
   /** language of the content, if it is not English */
   readonly lang?: string;
   /** extra information, shown on hover/focus and always read to screen readers */
   readonly tooltip?: string;
   readonly children: ReactNode;
}

export function MaybeLink({ href, className, id, lang, tooltip, children }: MaybeLinkProps) {
   const props = {
      className, id, lang,
      ...(tooltip ? { 'data-tooltip-id': INLINE_TOOLTIP_ID, 'data-tooltip-content': tooltip } : {})
   };
   return <>
      {href
         ? <a href={href} target="_blank" rel="noreferrer" {...props}>{children}</a>
         : <span {...props}>{children}</span>}
      {tooltip && <span className="sr-only"> ({tooltip})</span>}
   </>;
}
