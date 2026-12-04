"use client";
import { useEffect, useRef, useState } from "react";

const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "";
const SLOT = process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? "";

// In-article ad for content pages. Never place it next to buttons or links, and never refresh it.
export default function AdBlock() {
  const [consent, setConsent] = useState<string | null>(null);
  const pushed = useRef(false);
  useEffect(() => {
    const read = () => { try { setConsent(localStorage.getItem("konsept-consent")); } catch {} };
    read();
    window.addEventListener("konsept-consent", read);
    return () => window.removeEventListener("konsept-consent", read);
  }, []);
  useEffect(() => {
    if (consent !== "granted" || !CLIENT || !SLOT || pushed.current) return;
    if (!document.querySelector("script[data-adsbygoogle-loader]")) {
      const s = document.createElement("script");
      s.async = true; s.crossOrigin = "anonymous";
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${CLIENT}`;
      s.setAttribute("data-adsbygoogle-loader", "1");
      document.head.appendChild(s);
    }
    pushed.current = true;
    try { ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({}); } catch {}
  }, [consent]);
  if (!CLIENT || !SLOT || consent !== "granted") return null;
  return (
    <div className="adwrap-s">
      <small>Advertisement</small>
      <ins className="adsbygoogle" style={{ display: "block", minHeight: 250 }} data-ad-client={CLIENT}
        data-ad-slot={SLOT} data-ad-format="auto" data-full-width-responsive="true" />
    </div>
  );
}
