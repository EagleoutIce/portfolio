import { Content } from "../components/Content";
import { usePage } from "../util/a11y";

interface SiteNoticePageProps {
   readonly legalName: string,
   readonly legalEmail?: string,
   readonly legalAddress: JSX.Element;
}

export function SiteNoticePage({ legalName, legalEmail, legalAddress }: SiteNoticePageProps) {
   usePage('Site Notice');
   return <Content>
      <h1>Site Notice</h1>
      <address>
         <i>{legalName}</i>
         {legalEmail && <><br />
            <a href={`mailto:${legalEmail}`}>{legalEmail}</a>
         </>}
         <br /><br />{legalAddress}
      </address>
      <br />
      <button type="button" onClick={() => window.history.back()}>Back</button>
   </Content>;
}
