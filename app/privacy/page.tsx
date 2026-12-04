import type { Metadata } from "next";
import { SiteShell, CONTACT } from "../components/Site";

export const metadata: Metadata = { title: "Privacy policy", description: "How Konsept handles your data, cookies, analytics and advertising.", alternates: { canonical: "/privacy" } };

// This is a plain-language template. Have it reviewed for your country before launch.
export default function Privacy() {
  return (
    <SiteShell>
      <div className="sw page">
        <h1>Privacy policy</h1>
        <p className="meta">Last updated: December 4, 2026</p>
        <div className="prose">
          <h2>Your drawings</h2>
          <p>Konsept runs in your browser. Your drawings, title block details and exports are created and stored on your own device (in your browser’s local storage) and are not uploaded to our servers. Clearing your browser’s site data deletes them.</p>
          <h2>Information we collect</h2>
          <p>If you accept cookies, we collect anonymous usage data through Google Analytics, such as pages visited, approximate location, device and browser type. We do not ask for your name or account details to use Konsept. If you email us, we keep your message and address so we can reply.</p>
          <h2>Cookies and similar technologies</h2>
          <ul>
            <li>Choice cookie: we store your accept or decline choice in your browser so we do not ask on every visit.</li>
            <li>Analytics: Google Analytics sets cookies to measure traffic. It loads only after you accept.</li>
            <li>Advertising: Google AdSense and its partners use cookies to show and measure ads, including ads based on your earlier visits to this and other sites. Ads load only after you accept.</li>
          </ul>
          <p>You can change your mind by clearing this site’s data in your browser, which brings the banner back. You can also manage personalised ads in <a href="https://adssettings.google.com">Google Ads Settings</a> and read how Google uses data from partner sites at <a href="https://policies.google.com/technologies/partner-sites">policies.google.com/technologies/partner-sites</a>.</p>
          <h2>Third parties</h2>
          <p>Google acts as a third-party vendor that serves ads and provides analytics. We do not sell your personal information.</p>
          <h2>Children</h2>
          <p>Konsept is a general-audience tool and is not directed at children under 13. We do not knowingly collect personal information from children.</p>
          <h2>Your rights</h2>
          <p>Depending on where you live, you may have the right to access, correct or delete personal data we hold about you. Write to us and we will respond within a reasonable time.</p>
          <h2>Changes</h2>
          <p>We may update this policy and will change the date above when we do.</p>
          <h2>Contact</h2>
          <p>Questions about privacy: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>
        </div>
      </div>
    </SiteShell>
  );
}
