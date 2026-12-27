import { Content } from "../components/Content";
import NotFoundPenguin from "../resources/404.svg";
import { usePage } from "../util/a11y";
import "./NotFound.css"

export function NotFound() {
   usePage('Page not found');
   return <Content>
      <img src={NotFoundPenguin} alt="" className="penguin-404" />
      <h1>
         Oh no! This page is not to be found!
      </h1>
      <p className="plain">
         If you consider this to be an error, please contact me at <a href="mailto:florian.sihler@uni-ulm.de">florian.sihler@uni-ulm.de</a>.
      </p>
      <div className="main">
         <a href="#/">
            Back to the main page
         </a>
      </div>
   </Content>;
}
