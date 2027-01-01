export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method harus POST." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }

  const rawInput = String(body?.url || body?.input || "").trim();
  if (!rawInput) {
    return res.status(400).json({ ok: false, message: "URL sfl.gl wajib diisi." });
  }

  const targetUrl = /^https?:\/\//i.test(rawInput) ? rawInput : `https://${rawInput}`;

  let parsedUrl;
  try {
    parsedUrl = new URL(targetUrl);
  } catch {
    return res.status(400).json({ ok: false, message: "Format URL tidak valid." });
  }

  if (!/(^|\.)sfl\.gl$/i.test(parsedUrl.hostname)) {
    return res.status(400).json({ ok: false, message: "URL harus berasal dari domain sfl.gl." });
  }

  const commonHeaders = {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9,id;q=0.8",
    "Upgrade-Insecure-Requests": "1",
    Referer: parsedUrl.origin + "/"
  };

  const isExternalUrl = (candidate) => {
    try {
      const u = new URL(candidate);
      if (!/^https?:$/i.test(u.protocol)) return false;
      if (/(^|\.)sfl\.gl$/i.test(u.hostname)) return false;
      if (/(^|\.)(google\.com|gstatic\.com|googletagmanager\.com|cloudflare\.com|cdnjs\.cloudflare\.com|w3\.org)$/i.test(u.hostname)) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  };

  const extractFromHtml = (html, baseUrl) => {
    if (!html || typeof html !== "string") return "";

    // 1. Meta refresh
    const metaMatch = html.match(/content=["'][^"']*url=([^"'\s;>]+)/i);
    if (metaMatch?.[1]) {
      try {
        const resolved = new URL(metaMatch[1].trim(), baseUrl).toString();
        if (isExternalUrl(resolved)) return resolved;
      } catch {}
    }

    // 2. Window / document location assignment
    const locRegex = /(?:window\.location(?:\.href)?|document\.location(?:\.href)?|location\.href|location\.replace\(|location\.assign\()\s*=?\s*["']([^"']+)["']/gi;
    let m;
    while ((m = locRegex.exec(html)) !== null) {
      try {
        const resolved = new URL(m[1].trim(), baseUrl).toString();
        if (isExternalUrl(resolved)) return resolved;
      } catch {}
    }

    // 3. Base64 atau URL langsung di dalam script / atribut
    const urlRegex = /https?:\/\/[^\s"'<>()\\]+/gi;
    const foundUrls = html.match(urlRegex) || [];
    for (const rawU of foundUrls) {
      const cleaned = rawU.replace(/[,;]+$/, "");
      if (isExternalUrl(cleaned)) return cleaned;
    }

    return "";
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    // Langkah 1: Cek redirect manual / follow
    const response = await fetch(parsedUrl.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: commonHeaders
    });

    const finalUrl = response.url || "";
    if (finalUrl && isExternalUrl(finalUrl)) {
      return res.status(200).json({
        ok: true,
        tool: "sfl",
        sourceUrl: parsedUrl.toString(),
        destinationUrl: finalUrl
      });
    }

    const html = await response.text();
    const extracted = extractFromHtml(html, finalUrl || parsedUrl.toString());

    if (extracted) {
      return res.status(200).json({
        ok: true,
        tool: "sfl",
        sourceUrl: parsedUrl.toString(),
        destinationUrl: extracted
      });
    }

    // Langkah 2: Coba sekali lagi dengan Referer berbeda jika belum ketemu
    const retryRes = await fetch(parsedUrl.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        ...commonHeaders,
        Referer: "https://t.co/"
      }
    });

    const retryFinalUrl = retryRes.url || "";
    if (retryFinalUrl && isExternalUrl(retryFinalUrl)) {
      return res.status(200).json({
        ok: true,
        tool: "sfl",
        sourceUrl: parsedUrl.toString(),
        destinationUrl: retryFinalUrl
      });
    }

    const retryHtml = await retryRes.text();
    const retryExtracted = extractFromHtml(retryHtml, retryFinalUrl || parsedUrl.toString());

    if (retryExtracted) {
      return res.status(200).json({
        ok: true,
        tool: "sfl",
        sourceUrl: parsedUrl.toString(),
        destinationUrl: retryExtracted
      });
    }

    return res.status(422).json({
      ok: false,
      tool: "sfl",
      message: "Bypass otomatis gagal: link dilindungi captcha/timer/JS yang tidak muncul di respons HTTP.",
      status: retryRes.status
    });
  } catch (err) {
    const isTimeout = err?.name === "AbortError";
    return res.status(500).json({
      ok: false,
      tool: "sfl",
      message: isTimeout ? "Waktu habis saat menghubungi sfl.gl." : "Gagal memproses link sfl.gl.",
      detail: err?.message || "Unknown error"
    });
  } finally {
    clearTimeout(timer);
  }
}
