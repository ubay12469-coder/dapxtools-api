function sanitizeFilename(name = "video.mp4", fallbackExt = ".mp4") {
  const cleaned = String(name)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "");

  if (!cleaned) return `video${fallbackExt}`;
  if (!/\.[a-zA-Z0-9]{2,5}$/.test(cleaned)) {
    return `${cleaned}${fallbackExt}`;
  }
  return cleaned;
}

export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Range");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "GET") {
    return res.status(405).json({ ok: false, message: "Method harus GET." });
  }

  const targetUrl = String(req.query?.url || "").trim();
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return res.status(400).send("URL video tidak valid.");
  }

  const isDownload = req.query?.download === "1" || req.query?.download === "true";
  const rawFilename = String(req.query?.filename || "video.mp4");

  try {
    const upstreamHeaders = {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      Accept: "*/*"
    };

    if (req.headers.range) {
      upstreamHeaders.Range = req.headers.range;
    }

    const upstream = await fetch(targetUrl, {
      headers: upstreamHeaders
    });

    if (!upstream.ok && upstream.status !== 206) {
      return res
        .status(upstream.status)
        .send(`Gagal mengambil video dari sumber (HTTP ${upstream.status}).`);
    }

    const contentType = upstream.headers.get("content-type") || "video/mp4";
    const ext = /webm/i.test(contentType) ? ".webm" : ".mp4";
    const safeName = sanitizeFilename(rawFilename, ext);

    res.setHeader("Content-Type", contentType);
    res.setHeader("Accept-Ranges", upstream.headers.get("accept-ranges") || "bytes");

    const contentLength = upstream.headers.get("content-length");
    if (contentLength) {
      res.setHeader("Content-Length", contentLength);
    }

    const contentRange = upstream.headers.get("content-range");
    if (contentRange) {
      res.setHeader("Content-Range", contentRange);
    }

    if (isDownload) {
      res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
      res.setHeader("Cache-Control", "no-store");
    } else {
      res.setHeader("Cache-Control", "public, max-age=1800");
    }

    res.status(upstream.status);

    if (!upstream.body) {
      const buffer = Buffer.from(await upstream.arrayBuffer());
      return res.end(buffer);
    }

    const reader = upstream.body.getReader();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        res.write(Buffer.from(value));
      }
    }
    return res.end();
  } catch (err) {
    return res.status(500).send(`Error proxy video: ${err.message}`);
  }
}