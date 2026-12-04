import type { Metadata } from "next";
import Link from "next/link";
import { SiteShell, AUTHOR } from "../components/Site";

export const metadata: Metadata = { title: "About", description: "Why Konsept exists and how it is built.", alternates: { canonical: "/about" } };

export default function About() {
  return (
    <SiteShell>
      <div className="sw page">
        <h1>About Konsept</h1>
        <p className="meta">A free drafting tool that runs in your browser.</p>
        <div className="prose">
          <p>Konsept is a simple, minimalist website for quick visualization. It offers creative tools that are usually found in premium software, such as a drafting border with a title block, pencil texture and screentone shading, and makes them available to everyone.</p>
          <h2>Why flat 2D</h2>
          <p>Konsept is built for flat technical drawings. It uses the same kind of coordinate-based precision as professional CAD, but inside a fixed 2D sheet. That limit keeps the tool light on your computer, keeps sizes accurate, and keeps the interface easy to learn.</p>
          <h2>How it works</h2>
          <p>Konsept runs entirely in your browser. There is nothing to install and no account to create. Your drawing is stored on your own device and is never uploaded, so you can start a drawing in minutes and export it as PDF, PNG, JPEG or SVG when you are done.</p>
          <h2>Who makes it</h2>
          <p>Konsept is designed and built by {AUTHOR}, a student developer who wanted a lighter, friendlier way to make clean drawings. The site is supported by advertising on its guide pages, which is what lets the tool stay free.</p>
          <h2>Feedback</h2>
          <p>Konsept is still growing. If something is broken or missing, <Link href="/contact">get in touch</Link>.</p>
        </div>
      </div>
    </SiteShell>
  );
}
