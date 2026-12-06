import { put } from "@vercel/blob";

async function raw(req) {
  if (Buffer.isBuffer(req.body)) return req.body;
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks);
}

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).end();
  if (!process.env.ADMIN_PASSWORD || req.headers["x-password"] !== process.env.ADMIN_PASSWORD)
    return res.status(401).json({ error: "Wrong password" });

  const { type, title = "", album = "1" } = req.query;
  const dir = type === "pics" ? "pics/a" + Math.min(6, Math.max(1, parseInt(album) || 1)) : type;
  const slug = title.replace(/[^a-zA-Z0-9 ]/g, "").trim().replace(/ +/g, "-") || "Untitled";
  try {
    let blob;
    if (type === "journal") {
      const data = (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body))
        ? req.body : JSON.parse((await raw(req)).toString());
      blob = await put(`journal/${Date.now()}.json`, JSON.stringify(data),
        { access: "public", contentType: "application/json", addRandomSuffix: true });
    } else if (type === "certs" || type === "pics" || type === "me") {
      blob = await put(`${dir}/${Date.now()}__${slug}.jpg`, await raw(req),
        { access: "public", contentType: "image/jpeg" });
    } else {
      return res.status(400).json({ error: "Bad type" });
    }
    res.status(200).json({ url: blob.url });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
}