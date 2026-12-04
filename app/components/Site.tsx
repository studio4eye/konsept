import Link from "next/link";
import { CATEGORIES } from "../guides/data";

export const CONTACT = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "you@example.com";
export const AUTHOR = process.env.NEXT_PUBLIC_AUTHOR ?? "the Konsept team";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export function SiteShell({ children, home }: { children: React.ReactNode; home?: boolean }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header className="sh">
        <div className="sw sh-in">
          <Link href="/" className="brand">Konsept</Link>
          <nav aria-label="Main">
            <Link href="/guides">Guides</Link>
            <Link href="/about">About</Link>
            <Link href="/contact">Contact</Link>
            {!home && <Link href="/draw" className="btn-s">Open editor</Link>}
          </nav>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer className="sf">
        <div className="sw">
          <div className="sf-grid">
            <div><h4>Konsept</h4><ul><li><Link href="/draw">Open the editor</Link></li><li><Link href="/guides">All guides</Link></li></ul></div>
            <div><h4>Guide categories</h4><ul>{CATEGORIES.map((c) => <li key={c.id}><Link href={`/guides#${c.id}`}>{c.name}</Link></li>)}</ul></div>
            <div><h4>Site</h4><ul><li><Link href="/about">About</Link></li><li><Link href="/contact">Contact</Link></li></ul></div>
            <div><h4>Legal</h4><ul><li><Link href="/privacy">Privacy policy</Link></li><li><Link href="/terms">Terms and conditions</Link></li></ul></div>
          </div>
          <small>Konsept. Free to use. Drawings stay in your browser.</small>
        </div>
      </footer>
    </>
  );
}
