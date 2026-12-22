"use strict";
module.exports = (req, res) => res.status(200).json({
  ok: true,
  model: process.env.GEMINI_MODEL || "gemini-3.8-flash",
  apiKeySet: !!(process.env.GEMINI_API_KEY || "").trim(),
});
