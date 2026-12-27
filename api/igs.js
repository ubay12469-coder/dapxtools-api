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

  const cleanUsername = (req.body?.input || "").trim().replace(/^@/, "");
  if (!cleanUsername) {
    return res.status(400).json({ ok: false, message: "Username Instagram wajib diisi." });
  }

  const token = process.env.APIFY_TOKEN;
  const actorId = (process.env.APIFY_IG_ACTOR_ID || "shu8hvrXbJbY3Eb9W").trim();

  if (!token) {
    return res.status(500).json({
      ok: false,
      message: "APIFY_TOKEN belum diatur di Environment Variables Vercel."
    });
  }

  try {
    const endpoint = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}`;

    const apifyRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        usernames: [cleanUsername],
        directUrls: [`https://www.instagram.com/${cleanUsername}/`],
        resultsType: "details",
        resultsLimit: 1
      })
    });

    const rawText = await apifyRes.text();
    let items;
    try {
      items = JSON.parse(rawText);
    } catch {
      return res.status(502).json({
        ok: false,
        message: `Respons Apify bukan JSON valid (HTTP ${apifyRes.status}).`,
        detail: rawText.slice(0, 300)
      });
    }

    if (!apifyRes.ok) {
      return res.status(apifyRes.status).json({
        ok: false,
        message: `Gagal menjalankan Actor Apify (HTTP ${apifyRes.status}).`,
        detail: items?.error?.message || items
      });
    }

    const item = Array.isArray(items) ? items[0] : null;
    if (!item || item.error) {
      return res.status(404).json({
        ok: false,
        message: item?.errorDescription || `Data profil @${cleanUsername} tidak ditemukan di hasil Apify.`,
        detail: item || null
      });
    }

    return res.status(200).json({
      ok: true,
      tool: "igs",
      profile: {
        username: item.username || item.ownerUsername || cleanUsername,
        name: item.fullName || item.name || item.ownerFullName || cleanUsername,
        isPrivate: Boolean(item.private ?? item.isPrivate ?? false),
        isVerified: Boolean(item.verified ?? item.isVerified ?? false),
        bio: item.biography || item.bio || "-",
        website: item.externalUrl || item.website || item.url || "-",
        posts: item.postsCount ?? item.mediaCount ?? "-",
        followers: item.followersCount ?? item.followedByCount ?? "-",
        following: item.followsCount ?? item.followingCount ?? "-",
        profilePic: item.profilePicUrlHD || item.profilePicUrl || item.avatarUrl || ""
      }
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      message: "Gagal mengambil data profil IG melalui Apify.",
      detail: err.message
    });
  }
}
