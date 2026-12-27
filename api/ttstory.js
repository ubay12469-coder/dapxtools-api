function setCors(res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function normalizeMedia(rawItems = []) {
  return rawItems
    .map((item, idx) => ({
      index: idx + 1,
      type: item?.type === "video" || item?.isVideo ? "video" : "image",
      url: item?.url || item?.videoUrl || item?.imageUrl || "",
      cover: item?.cover || item?.thumbnail || item?.url || ""
    }))
    .filter((m) => Boolean(m.url));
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

  const endpoint = process.env.TTSTORY_API_URL;
  if (!endpoint) {
    return res.status(501).json({
      ok: false,
      message: "TTSTORY_API_URL belum diatur di Vercel."
    });
  }

  try {
    const sep = endpoint.includes("?") ? "&" : "?";
    const apiRes = await fetch(`${endpoint}${sep}username=${encodeURIComponent(username)}`);
    const data = await apiRes.json();

    const rawList = Array.isArray(data?.media)
      ? data.media
      : Array.isArray(data?.data)
      ? data.data
      : [];

    const media = normalizeMedia(rawList);

    if (!media.length) {
      return res.status(404).json({
        ok: false,
        message: "Tidak ada TikTok Story aktif atau akun bersifat privat."
      });
    }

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
