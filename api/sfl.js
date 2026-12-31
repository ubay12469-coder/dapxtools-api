function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

export default async function handler(req, res) {
  setCors(res);
  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, message: "Method harus POST." });
  }

  const targetUrl = String(req.body?.input || "").trim();
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    return res.status(400).json({ ok: false, message: "URL sfl.gl tidak valid." });
  }

  try {
    const response = await fetch(targetUrl, {
      method: "GET",
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
      }
    });

    const finalUrl = response.url || "";
    if (!finalUrl || /sfl\.gl/i.test(new URL(finalUrl).hostname)) {
      return res.status(404).json({
        ok: false,
        message: "URL tujuan akhir tidak langsung terbuka lewat request server."
      });
    }

    return res.status(200).json({
      ok: true,
      tool: "sfl",
      destinationUrl: finalUrl
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      message: "Gagal memproses link sfl.gl.",
      detail: err.message
    });
  }
}
