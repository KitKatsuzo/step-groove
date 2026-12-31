// Returns YouTube storyboard spec + duration for a video id (metadata only).
module.exports = async (req, res) => {
  const id = (req.query && req.query.id) || "";
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) return res.status(400).json({ error: "bad id" });
  try {
    const r = await fetch("https://www.youtube.com/watch?v=" + id, {
      headers: { "User-Agent": "Mozilla/5.0", "Accept-Language": "ja" },
    });
    const html = await r.text();
    const spec = /"playerStoryboardSpecRenderer":\{"spec":"([^"]+)"/.exec(html);
    const dur = /"lengthSeconds":"(\d+)"/.exec(html);
    if (!spec) return res.status(404).json({ error: "no storyboard" });
    res.status(200).json({ spec: spec[1].replace(/\\u0026/g, "&"), duration: dur ? +dur[1] : 0 });
  } catch (e) {
    res.status(500).json({ error: String(e && e.message || e) });
  }
};
