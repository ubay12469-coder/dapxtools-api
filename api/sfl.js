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

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(parsedUrl.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,id;q=0.8"
      }
    });

    const html = await response.text();
    const finalUrl = response.url || parsedUrl.toString();

    // Cek meta refresh atau pola URL tujuan umum jika belum langsung redirect ke domain lain
    const metaRefreshMatch = html.match(/url=(https?:\/\/[^"'\s>]+)/i);
    const windowLocMatch = html.match(/(?:window\.location(?:\.href)?|location\.href)\s*=\s*["'](https?:\/\/[^"'\s"']+)["']/i);
    const extractedUrl =
      (finalUrl && !/(^|\.)sfl\.gl$/i.test(new URL(finalUrl).hostname) ? finalUrl : "") ||
      (metaRefreshMatch ? metaRefreshMatch[1] : "") ||
      (windowLocMatch ? windowLocMatch[1] : "");

    if (extractedUrl) {
      return res.status(200).json({
        ok: true,
        tool: "sfl",
        sourceUrl: parsedUrl.toString(),
        destinationUrl: extractedUrl
      });
    }

    return res.status(422).json({
      ok: false,
      tool: "sfl",
      message: "Link tujuan sfl.gl tidak ditemukan secara langsung (kemungkinan dilindungi captcha/timer/JS).",
      finalUrl,
      status: response.status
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
