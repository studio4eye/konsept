import Link from "next/link";
import { SiteShell } from "./components/Site";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <SiteShell>
      <div className="sw page">
        <h1>Page not found</h1>
        <p className="prose">That page does not exist or has moved. Try the <Link href="/guides">guides</Link> or <Link href="/draw">open the editor</Link>.</p>
      </div>
    </SiteShell>
  );
}
