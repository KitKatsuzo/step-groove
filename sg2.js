// STEP GROOVE2 additions: async battle links, streak/daily, weak-move accumulation.
(function(){
"use strict";
function $(id){return document.getElementById(id);}
var KEY="sg2_history_v1";
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{days:{},weak:{},plays:0};}catch(e){return{days:{},weak:{},plays:0};}}
function save(h){try{localStorage.setItem(KEY,JSON.stringify(h));}catch(e){}}
function today(){var d=new Date();return d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();}
function streak(h){var n=0,d=new Date();for(;;){var k=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();if(h.days[k]){n++;d.setDate(d.getDate()-1);}else if(n===0){d.setDate(d.getDate()-1);var k2=d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();if(!h.days[k2])break;}else break;}return n;}
var params=new URLSearchParams(location.search);
var battleScore=parseInt(params.get("battle")||"",10), battleTitle=params.get("song")||"";
function banner(){
  if($("sg2bar"))return;
  var bar=document.createElement("div");bar.id="sg2bar";
  bar.style.cssText="margin:10px auto;max-width:720px;padding:12px 14px;border-radius:14px;background:rgba(0,229,255,.12);border:1.5px solid rgba(0,229,255,.5);font-size:15px;line-height:1.7;text-align:left;";
  var h=load();
  var songs=["恋ダンス","女々しくて","好きすぎて滅","江南スタイル","恋するフォーチュンクッキー"];
  var daily=songs[(new Date().getDate())%songs.length];
  var txt="🔥 連続 "+streak(h)+"日 ／ 累計 "+h.plays+"回 ／ 今日の曲："+daily;
  if(battleScore)txt+="\n⚔️ バトル挑戦状：「"+battleTitle+"」で "+battleScore.toLocaleString()+"点。超えたら勝ち。";
  bar.textContent=txt;
  var anchor=$("resultPanel")||document.body.firstChild;
  document.body.insertBefore(bar,document.body.firstChild);
}
var lastKey="";
function onResult(){
  var r=window.__sgLastResult;if(!r)return;
  var key=JSON.stringify(r);if(key===lastKey)return;lastKey=key;
  var h=load();h.plays++;h.days[today()]=(h.days[today()]||0)+1;
  if(r.moves)Object.keys(r.moves).forEach(function(m){var v=r.moves[m]||{};if(!h.weak[m])h.weak[m]={miss:0,total:0};h.weak[m].miss+=v.miss||0;h.weak[m].total+=v.total||0;});
  save(h);
  var panel=$("resultPanel");if(!panel)return;
  var box=$("sg2result");if(box)box.remove();
  box=document.createElement("div");box.id="sg2result";
  box.style.cssText="margin:10px 0;padding:12px 14px;border-radius:12px;background:rgba(0,229,255,.12);border:1.5px solid rgba(0,229,255,.5);font-size:15px;line-height:1.7;text-align:left;";
  var lines=["🔥 連続 "+streak(h)+"日 ／ 累計 "+h.plays+"回"];
  if(battleScore)lines.push(r.score>battleScore?"⚔️ バトル勝利！ "+r.score.toLocaleString()+" > "+battleScore.toLocaleString():"⚔️ バトル敗北… "+r.score.toLocaleString()+" < "+battleScore.toLocaleString()+"。もう1回。");
  var weak=Object.keys(h.weak).filter(function(m){return h.weak[m].total>=5;}).sort(function(a,b){return h.weak[b].miss/Math.max(1,h.weak[b].total)-h.weak[a].miss/Math.max(1,h.weak[a].total);})[0];
  if(weak)lines.push("📈 蓄積データで一番苦手な動き：「"+weak+"」（ミス率"+Math.round(h.weak[weak].miss/h.weak[weak].total*100)+"%）");
  box.textContent=lines.join("\n");
  var btn=document.createElement("button");btn.type="button";btn.className="btn";btn.style.cssText="width:100%;margin-top:8px;";
  btn.textContent="⚔️ このスコアで友達に挑戦状を送る";
  btn.addEventListener("click",function(){
    var url=location.origin+location.pathname+"?battle="+r.score+"&song="+encodeURIComponent(r.title||"");
    var text="STEP GROOVE2「"+(r.title||"")+"」で"+r.score.toLocaleString()+"点。超えられる？ "+url;
    if(navigator.share)navigator.share({text:text,url:url}).catch(function(){});
    else if(navigator.clipboard)navigator.clipboard.writeText(text).then(function(){btn.textContent="✅ 挑戦状をコピーした";});
  });
  box.appendChild(btn);panel.appendChild(box);
  var bar=$("sg2bar");if(bar)bar.remove();banner();
}
function init(){banner();setInterval(onResult,800);}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})();
