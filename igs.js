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

  const input = (req.body?.input || "").trim().replace(/^@/, "");
  if (!input) {
    return res.status(400).json({ ok: false, message: "Username Instagram wajib diisi." });
  }

  try {
    // Ganti bagian ini dengan logika scraper / sumber data IG milikmu
    return res.status(200).json({
      ok: true,
      tool: "igs",
      profile: {
        username: input,
        name: input,
        isPrivate: false,
        isVerified: false,
        bio: "Belum dihubungkan ke scraper/sumber data.",
        website: "-",
        posts: "-",
        followers: "-",
        following: "-",
        profilePic: ""
      }
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      message: "Gagal mengambil data profil IG.",
      detail: err.message
    });
  }
}