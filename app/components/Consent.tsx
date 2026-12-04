"use client";
import { useEffect, useState } from "react";

const GA = process.env.NEXT_PUBLIC_GA_ID ?? "";
const AD = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";

// One consent banner for the whole site. Analytics and ads load only after "Accept".
// EEA/UK/Swiss visitors also need a Google-certified CMP: turn on Google's consent message in AdSense.
export default function Consent() {
  const [c, setC] = useState<string | null>("pending");
  useEffect(() => { try { setC(localStorage.getItem("konsept-consent")); } catch { setC(null); } }, []);
  useEffect(() => {
    if (c !== "granted" || !GA || document.getElementById("ga-loader")) return;
    const w = window as any;
    const s = document.createElement("script");
    s.id = "ga-loader"; s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA}`;
    document.head.appendChild(s);
    w.dataLayer = w.dataLayer || [];
    w.gtag = function () { w.dataLayer.push(arguments); };
    w.gtag("js", new Date());
    w.gtag("config", GA, { anonymize_ip: true });
  }, [c]);
  const answer = (v: string) => {
    setC(v);
    try { localStorage.setItem("konsept-consent", v); } catch {}
    window.dispatchEvent(new Event("konsept-consent"));
  };
  if ((!GA && !AD) || c !== null) return null;
  return (
    <div className="consent" role="dialog" aria-label="Cookie choices">
      <p>Konsept uses cookies for analytics and Google ads. Your drawings stay in your browser. <a href="/privacy">Privacy policy</a></p>
      <div><button onClick={() => answer("denied")}>Decline</button><button className="pri" onClick={() => answer("granted")}>Accept</button></div>
    </div>
  );
}
