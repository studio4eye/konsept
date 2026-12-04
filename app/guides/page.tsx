import Link from "next/link";
import type { Metadata } from "next";
import { SiteShell } from "../components/Site";
import { CATEGORIES, GUIDES } from "./data";

export const metadata: Metadata = {
  title: "Drafting guides",
  description: "Practical guides on paper sizes, title blocks, drawing scale, line types, screentone and exporting your work.",
  alternates: { canonical: "/guides" },
};

export default function Guides() {
  return (
    <SiteShell>
      <div className="sw page">
        <h1>Drafting guides</h1>
        <p className="meta">Short, practical explanations for people making technical drawings.</p>
        {CATEGORIES.map((c) => {
          const list = GUIDES.filter((g) => g.category === c.id);
          if (!list.length) return null;
          return (
            <section key={c.id} id={c.id} style={{ marginTop: 32 }}>
              <h2 style={{ fontSize: 22, margin: "0 0 12px" }}>{c.name}</h2>
              <div className="grid">
                {list.map((g) => (
                  <article className="card-s" key={g.slug}>
                    <Link href={`/guides/${g.slug}`}><h3>{g.title}</h3><p>{g.summary}</p></Link>
                  </article>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </SiteShell>
  );
}
