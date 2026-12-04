// Usage: npm run build && npm start   (in one terminal)
//        npm run check-links -- http://localhost:3000   (in another; or pass your live URL)
const base = (process.argv[2] || "http://localhost:3000").replace(/\/$/, "");
const seen = new Set(), bad = [], ext = new Set(), queue = ["/"];
while (queue.length) {
  const path = queue.shift();
  if (seen.has(path)) continue;
  seen.add(path);
  let res;
  try { res = await fetch(base + path); } catch { bad.push(`unreachable ${path}`); continue; }
  if (!res.ok) { bad.push(`${res.status} ${path}`); continue; }
  if (!(res.headers.get("content-type") || "").includes("text/html")) continue;
  const html = await res.text();
  for (const m of html.matchAll(/<a [^>]*href="([^"]+)"/g)) {
    const h = m[1].split("#")[0];
    if (!h) continue;
    if (h.startsWith("/") && !h.startsWith("//") && !h.startsWith("/_next")) queue.push(h.split("?")[0]);
    else if (/^https?:/.test(h) && !h.startsWith(base)) ext.add(h);
  }
}
for (const u of ext) {
  try {
    const r = await fetch(u, { method: "HEAD", redirect: "follow" });
    if (r.status >= 400 && ![403, 405, 429, 999].includes(r.status)) bad.push(`${r.status} ${u}`);
  } catch { bad.push(`unreachable ${u}`); }
}
console.log(`Checked ${seen.size} pages and ${ext.size} external links.`);
console.log(bad.length ? "Problems:\n" + bad.join("\n") : "No broken links found.");
process.exit(bad.length ? 1 : 0);
