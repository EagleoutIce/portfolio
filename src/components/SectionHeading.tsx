import "./SectionHeading.css";

interface SectionHeadingProps {
   readonly id: string;
   readonly children: string;
   /** heading level to render, defaults to h2 */
   readonly as?: 'h2' | 'h3';
   /** when set, the heading text becomes a link (e.g. to a detailed subpage) */
   readonly href?: string;
   /** hint shown next to a linked heading */
   readonly linkHint?: string;
}

export function SectionHeading({ id, as: Tag = 'h2', href, linkHint, children }: SectionHeadingProps) {
   /* names the heading by its text only, without the permalink and the hint */
   const titleId = `${id}-title`;
   return <Tag id={id} className="section-heading" aria-labelledby={titleId}>
      <a className="heading-anchor" href={`#/${id}`} aria-label={`Permalink to ${children}`}>#</a>
      {href
         ? <a className="heading-link" href={href}>
              <span id={titleId}>{children}</span>
              <span className="heading-link-hint">{linkHint ?? 'details'}<span aria-hidden="true">&nbsp;&rarr;</span></span>
           </a>
         : <span id={titleId}>{children}</span>}
   </Tag>;
}
