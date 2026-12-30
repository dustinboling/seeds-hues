import { useEffect, useRef, useState } from "react";
import { usePageContext } from "vike-react/usePageContext";

/**
 * App-local equivalent of the @hues/ui route-transition mechanics (see SWAP.md):
 * on every client-side navigation to another page, move focus to the main
 * content and announce the new page in a polite live region. The initial load
 * is skipped — the screen reader already reads the freshly loaded page. So is a
 * change of query alone (a filter, a sort, a page turn): that is the same page,
 * its own count line announces the change, and focus belongs on the control.
 */
export function RouteAnnouncer() {
  const { urlOriginal, data } = usePageContext();
  const title = (data as { documentTitle?: string } | undefined)?.documentTitle;
  const [message, setMessage] = useState("");
  const pathname = urlOriginal.split(/[?#]/)[0]!;
  const lastPath = useRef("");

  useEffect(() => {
    const previous = lastPath.current;
    lastPath.current = pathname;
    if (!previous || previous === pathname) return;
    // Vike renders +Head on the server only: a route whose title depends on
    // its data sends the title along, or the tab would keep the last page's.
    if (title) document.title = title;
    document.getElementById("main")?.focus();
    setMessage(document.title);
  }, [pathname, title]);

  return (
    <div aria-live="polite" role="status" className="sr-only">
      {message}
    </div>
  );
}
