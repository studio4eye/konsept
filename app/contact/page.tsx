import type { Metadata } from "next";
import { SiteShell, CONTACT } from "../components/Site";

export const metadata: Metadata = { title: "Contact", description: "Contact Konsept to report a problem or send feedback.", alternates: { canonical: "/contact" } };

export default function Contact() {
  return (
    <SiteShell>
      <div className="sw page">
        <h1>Contact</h1>
        <p className="meta">Questions, bug reports and feature ideas are welcome.</p>
        <div className="prose">
          <p>Email us at <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. We read every message and aim to reply within a few days.</p>
          <h2>Reporting a problem</h2>
          <p>To help us fix a bug quickly, include:</p>
          <ul>
            <li>What you were trying to do and what happened instead.</li>
            <li>Your browser and device, for example Chrome on Windows or Safari on iPhone.</li>
            <li>The tool and the paper size you were using.</li>
          </ul>
          <p><a className="btn-s" href={`mailto:${CONTACT}?subject=Konsept%20problem`}>Report a problem</a></p>
          <h2>Advertising and business enquiries</h2>
          <p>For advertising, partnerships and press, use the same address and put the topic in the subject line.</p>
        </div>
      </div>
    </SiteShell>
  );
}
