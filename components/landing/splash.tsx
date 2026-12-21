import type { Team } from "@/lib/games";

import { SplashClient } from "./splash-client";

export const SPLASH_KEY = "buzzer:splash";

// Runs while the HTML parses, before first paint: marks the page for the intro unless it already
// played this session or motion is reduced. The 6s fallback frees the page if scripts never load.
const SCRIPT = `try{var d=document.documentElement;if(!sessionStorage.getItem("${SPLASH_KEY}")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){d.setAttribute("data-splash","");setTimeout(function(){d.removeAttribute("data-splash")},6000)}}catch(e){}`;

/** First-visit intro for the landing. Hidden by CSS unless the pre-paint script marked the page. */
export function Splash({ home, away }: { home?: Team; away?: Team }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      <SplashClient home={home} away={away} storageKey={SPLASH_KEY} />
    </>
  );
}
