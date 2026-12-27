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

  const url = String(req.body?.input || "").trim();
  if (!url || !/^https?:\/\//i.test(url)) {
    return res.status(400).json({ ok: false, message: "URL / Link video TikTok tidak valid." });
  }

  try {
    // Isi bagian ini dengan logika scraper / sumber data TikTok downloader milikmu
    return res.status(200).json({
      ok: true,
      tool: "ttdl",
      title: "",
      author: "",
      cover: "",
      videoUrl: "",
      hdVideoUrl: "",
      musicUrl: ""
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      message: "Gagal memproses link TikTok.",
      detail: err.message
    });
  }
}