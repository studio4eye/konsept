import Link from "next/link";
import type { Metadata } from "next";
import { SiteShell } from "./components/Site";
import { GUIDES } from "./guides/data";

export const metadata: Metadata = { alternates: { canonical: "/" } };

function Preview() {
  const ink = "#17181a";
  return (
    <svg className="sheet-prev" viewBox="0 0 420 297" role="img" aria-label="Example drawing sheet with a floor plan and a title block">
      <defs>
        <pattern id="pv" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="1.6" cy="1.6" r="0.75" fill={ink} />
        </pattern>
      </defs>
      <rect x="10" y="10" width="400" height="277" fill="none" stroke={ink} strokeWidth="0.8" />
      <g fill="none" stroke={ink} strokeWidth="1.4">
        <rect x="50" y="46" width="230" height="140" />
        <path d="M170 46v78M170 124h110" />
      </g>
      <rect x="171" y="125" width="108" height="60" fill="url(#pv)" />
      <path d="M72 70h70M72 90h50" stroke={ink} strokeWidth="0.5" strokeDasharray="6 4" />
      <g stroke={ink} strokeWidth="0.5" fill="none">
        <path d="M50 206h230M50 200v12M280 200v12" />
      </g>
      <text x="165" y="201" fontSize="7" fontFamily="Arial, Helvetica, sans-serif" textAnchor="middle" fill={ink} stroke="#fff" strokeWidth="3" paintOrder="stroke">9 200</text>
      <g stroke={ink} strokeWidth="0.6" fill="#fff">
        <rect x="230" y="247" width="170" height="40" />
        <path d="M230 261h170M230 274h170M315 261v26" fill="none" />
      </g>
      <g fontFamily="Arial, Helvetica, sans-serif" fill={ink}>
        <text x="233" y="252" fontSize="2.6" fill="#6b7586">PROJECT</text>
        <text x="233" y="259.5" fontSize="6" fontWeight="700">Garden house</text>
        <text x="233" y="266" fontSize="2.6" fill="#6b7586">DRAWING</text>
        <text x="233" y="272.5" fontSize="5">Floor plan</text>
        <text x="233" y="279" fontSize="2.6" fill="#6b7586">SCALE</text>
        <text x="233" y="285" fontSize="4.5">1:50</text>
        <text x="318" y="279" fontSize="2.6" fill="#6b7586">SHEET</text>
        <text x="318" y="285" fontSize="4.5" fontWeight="700">A-101</text>
      </g>
    </svg>
  );
}

export default function Home() {
  return (
    <SiteShell home>
      <div className="sw hero2">
        <div>
          <h1>Technical drawings, in your browser.</h1>
          <p>Pick a sheet, fill in the title block, draw, and export. Free, with nothing to install.</p>
          <div className="row-btn">
            <Link href="/draw?new=1" className="btn-s">Open the editor</Link>
            <Link href="/guides" className="btn-s ghost">Read the guides</Link>
          </div>
        </div>
        <div className="prev-wrap"><Preview /></div>
      </div>

      <section className="sw" style={{ padding: "8px 20px 72px" }}>
        <h2 className="h2s">Guides</h2>
        <div className="rows" style={{ borderBottom: "1px solid var(--line)" }}>
          {GUIDES.slice(0, 4).map((g) => (
            <Link key={g.slug} href={`/guides/${g.slug}`}><span className="rt">{g.title}</span><span className="rs">{g.summary}</span></Link>
          ))}
        </div>
        <p style={{ marginTop: 16 }}><Link href="/guides">All guides</Link></p>
      </section>
    </SiteShell>
  );
}
