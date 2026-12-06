import { list } from "@vercel/blob";

const byDate = (a, b) => new Date(a.uploadedAt) - new Date(b.uploadedAt);

export default async function handler(req, res) {
  try {
    const out = { certs: [], pics: [], journal: [], me: null };
    for (const k of ["certs", "pics"]) {
      const { blobs } = await list({ prefix: k + "/" });
      out[k] = blobs.sort(byDate).map(b => ({
        src: b.url,
        path: b.url,
        album: parseInt((b.pathname.match(/^pics\/a(\d)\//) || [])[1] || "1"),
        title: (b.pathname.split("__")[1] || "Untitled").replace(/\.[^.]+$/, "").replace(/-/g, " ")
      }));
    }
    const { blobs } = await list({ prefix: "journal/" });
    out.journal = await Promise.all(blobs.sort(byDate).map(async b => ({
      ...(await (await fetch(b.url)).json()),
      path: b.url
    })));
    const m = await list({ prefix: "me/" });
    out.me = m.blobs.sort(byDate).pop()?.url || null;
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json(out);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}