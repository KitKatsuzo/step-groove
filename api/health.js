"use strict";
module.exports = (req, res) => res.status(200).json({
  ok: true,
  model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  apiKeySet: !!(process.env.GEMINI_API_KEY || "").trim(),
});
