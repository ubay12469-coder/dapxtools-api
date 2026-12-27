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

  const username = String(req.body?.input || "")
    .trim()
    .replace(/^@/, "");

  if (!username) {
    return res.status(400).json({ ok: false, message: "Username TikTok wajib diisi." });
  }

  try {
    // Isi bagian ini dengan logika scraper / sumber data TikTok Story milikmu
    // Contoh format tiap item di media: { index: 1, type: "image" | "video", url: "https://...", cover: "https://..." }
    const media = [];

    return res.status(200).json({
      ok: true,
      tool: "ttstory",
      username,
      total: media.length,
      media
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      message: "Gagal mengambil TikTok Story.",
      detail: err.message
    });
  }
}