import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SiteShell, AUTHOR } from "../../components/Site";
import AdBlock from "../../components/AdBlock";
import { CATEGORIES, GUIDES } from "../data";

export function generateStaticParams() { return GUIDES.map((g) => ({ slug: g.slug })); }

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) return {};
  return { title: g.title, description: g.summary, alternates: { canonical: `/guides/${g.slug}` }, openGraph: { title: g.title, description: g.summary, type: "article" } };
}

const fmt = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

export default async function Guide({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const g = GUIDES.find((x) => x.slug === slug);
  if (!g) notFound();
  const cat = CATEGORIES.find((c) => c.id === g.category);
  const related = GUIDES.filter((x) => x.slug !== g.slug).slice(0, 3);
  const mid = Math.floor(g.body.length / 2);
  return (
    <SiteShell>
      <article className="sw page">
        <div className="crumbs"><Link href="/guides">Guides</Link> / <Link href={`/guides#${g.category}`}>{cat?.name}</Link></div>
        <h1 className="prose">{g.title}</h1>
        <p className="meta">By {AUTHOR}. Updated {fmt(g.updated)}.</p>
        <div className="prose">
          {g.body.map((b, i) => (
            <div key={i}>
              {b.t === "h2" && <h2>{b.v as string}</h2>}
              {b.t === "p" && <p>{b.v as string}</p>}
              {b.t === "ul" && <ul>{(b.v as string[]).map((x) => <li key={x}>{x}</li>)}</ul>}
              {i === mid && <AdBlock />}
            </div>
          ))}
          <p style={{ marginTop: 32 }}><Link href="/draw" className="btn-s">Try it in the editor</Link></p>
        </div>
        <section style={{ marginTop: 48 }}>
          <h2 style={{ fontSize: 20 }}>More guides</h2>
          <div className="grid">
            {related.map((r) => (
              <div className="card-s" key={r.slug}><Link href={`/guides/${r.slug}`}><h3>{r.title}</h3><p>{r.summary}</p></Link></div>
            ))}
          </div>
        </section>
      </article>
    </SiteShell>
  );
}
