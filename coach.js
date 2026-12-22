// Gemini coach button for the result panel (hackathon addition).
// Sends only result numbers to /api/coach; camera video
// never leaves the device.
(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }
  function text(id) { var el = $(id); return el ? el.textContent.trim() : ""; }
  function num(id) { return parseInt(text(id).replace(/[^0-9-]/g, ""), 10) || 0; }

  function collectResult() {
    if (window.__sgLastResult) return window.__sgLastResult;
    // Fallback: read what the result panel shows.
    var m = /クリア率\s*(\d+)%/.exec(text("clearMsg"));
    return {
      title: "曲", rank: text("rankBig"), clearRate: m ? +m[1] : 0,
      score: num("rScore"), maxCombo: num("rCombo"),
      perfect: num("rPerfect"), great: num("rGreat"),
      good: num("rGood"), miss: num("rMiss"), rate: 1, moves: {},
    };
  }

  function init() {
    var panel = $("resultPanel");
    if (!panel || $("coachBtn")) return;
    var wrap = document.createElement("div");
    wrap.style.cssText = "margin:10px 0;";
    wrap.innerHTML =
      '<button type="button" class="btn" id="coachBtn" style="width:100%;">✨ Geminiに講評してもらう</button>' +
      '<div id="coachOut" hidden style="margin-top:8px;padding:12px 14px;border-radius:12px;' +
      'background:rgba(124,77,255,.14);border:1.5px solid rgba(124,77,255,.45);' +
      'font-size:15px;line-height:1.7;text-align:left;"></div>' +
      '<div style="font-size:11px;opacity:.65;margin-top:4px;">結果の数字だけをGeminiに送ります。カメラ映像は送りません。</div>';
    var weak = $("weakMoves");
    if (weak && weak.parentNode === panel) panel.insertBefore(wrap, weak.nextSibling);
    else panel.appendChild(wrap);

    var lastAutoKey = "";
    function runCoach() {
      var btn = $("coachBtn"), out = $("coachOut");
      btn.disabled = true;
      btn.textContent = "✨ Geminiが考え中…";
      out.hidden = false;
      out.textContent = "講評を作っています…";
      fetch("/api/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(collectResult()),
      })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var label = j.source === "gemini"
            ? "🤖 Geminiコーチ（" + (j.model || "Gemini") + "）"
            : "🤖 コーチ（Geminiに接続できず、ローカル講評）";
          out.innerHTML = "";
          var head = document.createElement("div");
          head.style.cssText = "font-weight:800;font-size:12px;opacity:.8;margin-bottom:4px;";
          head.textContent = label;
          var body = document.createElement("div");
          body.textContent = j.comment || "講評を作れませんでした。";
          out.appendChild(head);
          out.appendChild(body);
        })
        .catch(function () {
          out.textContent = "講評サーバーに接続できませんでした（Vercel版で開くと使えます）。";
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = "✨ Geminiに講評してもらう";
        });
    }
    $("coachBtn").addEventListener("click", runCoach);
    // Auto-generate the comment when a fresh result is shown.
    new MutationObserver(function () {
      if (panel.hidden || !window.__sgLastResult) return;
      var key = JSON.stringify(window.__sgLastResult);
      if (key === lastAutoKey) return;
      lastAutoKey = key;
      runCoach();
    }).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
