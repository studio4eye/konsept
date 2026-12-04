import type { Metadata } from "next";
import { SiteShell, CONTACT } from "../components/Site";

export const metadata: Metadata = { title: "Terms and conditions", description: "The terms for using Konsept.", alternates: { canonical: "/terms" } };

// Template only. Have it reviewed for your country, and set the governing law line before launch.
export default function Terms() {
  return (
    <SiteShell>
      <div className="sw page">
        <h1>Terms and conditions</h1>
        <p className="meta">Last updated: December 4, 2026</p>
        <div className="prose">
          <h2>Using Konsept</h2>
          <p>By using this website you agree to these terms. Konsept is a free online drawing tool. Use it lawfully and do not try to disrupt the site, scrape it at scale or interfere with how it works for others.</p>
          <h2>Your content</h2>
          <p>You own the drawings you make. They are stored in your browser and we do not receive or claim any rights to them. You are responsible for keeping your own backups by exporting your work.</p>
          <h2>Our content</h2>
          <p>The text, guides, design and code of this website belong to us or our licensors. You may link to them, and you may quote short extracts with credit. Please do not copy whole guides without permission.</p>
          <h2>Not professional advice</h2>
          <p>Konsept and its guides are for general information and creative use. Drawings made with Konsept are not engineering, architectural or construction documents, and must not be used for construction or safety decisions without review by a qualified professional. Check measurements and scales before printing or building from any drawing.</p>
          <h2>Advertising and third-party links</h2>
          <p>We show ads from Google AdSense. We are not responsible for the content of advertisers or other sites we link to.</p>
          <h2>No warranty</h2>
          <p>The site is provided “as is” and “as available”, without warranties of any kind. We do not promise it will always be available or free of errors, and we are not liable for lost drawings or any indirect loss from using it, to the extent the law allows.</p>
          <h2>Changes</h2>
          <p>We may change the site or these terms at any time. Continuing to use Konsept after a change means you accept the new terms.</p>
          <h2>Governing law and contact</h2>
          <p>These terms are governed by the laws of the Republic of the Philippines. Questions: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
        </div>
      </div>
    </SiteShell>
  );
}
