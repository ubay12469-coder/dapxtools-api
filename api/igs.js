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
    // Contoh: ambil data publik IG (bisa terkena blokir/rate-limit atau butuh header/endpoint/API scraper tertentu)
    const response = await fetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(input)}`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "X-IG-App-ID": "936619743392459"
      }
    });

    if (!response.ok) {
      return res.status(response.status).json({
        ok: false,
        message: `Gagal mengambil data IG (HTTP ${response.status}). Instagram mungkin membatasi akses langsung dari server.`
      });
    }

    const json = await response.json();
    const user = json?.data?.user;

    if (!user) {
      return res.status(404).json({
        ok: false,
        message: `Profil @${input} tidak ditemukan.`
      });
    }

    return res.status(200).json({
      ok: true,
      tool: "igs",
      profile: {
        username: user.username || input,
        name: user.full_name || input,
        isPrivate: Boolean(user.is_private),
        isVerified: Boolean(user.is_verified),
        bio: user.biography || "-",
        website: user.external_url || "-",
        posts: user.edge_owner_to_timeline_media?.count ?? "-",
        followers: user.edge_followed_by?.count ?? "-",
        following: user.edge_follow?.count ?? "-",
        profilePic: user.profile_pic_url_hd || user.profile_pic_url || ""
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
```[cite: 17]

### Catatan Penting Saat Scraping di Vercel
* Akses langsung dari IP server cloud (seperti Vercel) ke Instagram/TikTok sering kali terkena blokir atau butuh *scraper* / *parser* / *proxy* pihak ketiga yang memang sudah kamu siapkan.
* Setelah kamu *commit* perubahan `package.json` dan `api/igs.js` ke GitHub (`ubay12469-coder/dapxtools-api`), Vercel akan otomatis *redeploy*—dan karena APK sudah mengarah ke `[https://dapxtools-api.vercel.app](https://dapxtools-api.vercel.app)`, kamu tidak perlu *build* ulang APK hanya untuk perubahan backend[cite: 16, 17].

Apakah kamu sudah punya kode *scraper* khusus (atau library/endpoint tertentu) untuk `igs.js` dan *endpoint* lainnya (`igstory.js`, `ttstory.js`, `ttdl.js`) yang mau kita rapikan sekalian?
