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
    const apiRes = await fetch("https://www.tikwm.com/api/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ url, hd: "1" }).toString()
    });
    const json = await apiRes.json();
    const d = json?.data;

    if (!d || (!d.play && !d.hdplay)) {
      return res.status(404).json({ ok: false, message: json?.msg || "Video tidak ditemukan." });
    }

    return res.status(200).json({
      ok: true,
      tool: "ttdl",
      title: d.title || "",
      author: d.author?.unique_id || d.author?.nickname || "",
      cover: d.cover || "",
      videoUrl: d.play || d.hdplay || "",
      hdVideoUrl: d.hdplay || d.play || "",
      musicUrl: d.music || ""
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      message: "Gagal memproses link TikTok.",
      detail: err.message
    });
  }
}
