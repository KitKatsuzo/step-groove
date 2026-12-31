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

// --- 曲を自分で組み込む: 画面共有でダンサー骨格を取り込み、保存して判定に使う ---
(function(){
"use strict";
function $(id){return document.getElementById(id);}
var MAP=[0,2,5,7,8,11,12,13,14,15,16,23,24,25,26,27,28];
function loadScript(src){return new Promise(function(res,rej){var s=document.createElement("script");s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s);});}
function detector(){
  if(window.__sgMoveNetP)return window.__sgMoveNetP;
  var base="https://cdn.jsdelivr.net/npm/";
  window.__sgMoveNetP=loadScript(base+"@tensorflow/tfjs-core@4.22.0/dist/tf-core.min.js")
   .then(function(){return loadScript(base+"@tensorflow/tfjs-converter@4.22.0/dist/tf-converter.min.js");})
   .then(function(){return loadScript(base+"@tensorflow/tfjs-backend-wasm@4.22.0/dist/tf-backend-wasm.min.js");})
   .then(function(){tf.wasm.setWasmPaths(base+"@tensorflow/tfjs-backend-wasm@4.22.0/dist/");return tf.setBackend("wasm");})
   .then(function(){return tf.ready();})
   .then(function(){return loadScript(base+"@tensorflow-models/pose-detection@2.1.3/dist/pose-detection.min.js");})
   .then(function(){return poseDetection.createDetector(poseDetection.SupportedModels.MoveNet,{modelType:poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING});});
  return window.__sgMoveNetP;
}
function pts(poses,w,h){
  if(!poses||!poses[0])return null;
  return poses[0].keypoints.map(function(k){return [Math.round(k.x/w*1000)/1000,Math.round(k.y/h*1000)/1000,Math.round((k.score||0)*100)/100];});
}
function norm(p){
  if(!p)return null;
  var cx=(p[5][0]+p[6][0]+p[11][0]+p[12][0])/4, cy=(p[5][1]+p[6][1]+p[11][1]+p[12][1])/4;
  var sc=Math.hypot(p[5][0]-p[6][0],p[5][1]-p[6][1])||0.1;
  return p.map(function(q){return [(q[0]-cx)/sc,(q[1]-cy)/sc,q[2]];});
}
function sim(a,b){
  a=norm(a);b=norm(b);if(!a||!b)return 0;
  var idx=[5,6,7,8,9,10,11,12,13,14,15,16],sum=0,n=0;
  idx.forEach(function(i){if(a[i][2]>0.3&&b[i][2]>0.3){sum+=Math.hypot(a[i][0]-b[i][0],a[i][1]-b[i][1]);n++;}});
  if(!n)return 0;
  return Math.max(0,Math.min(1,1-(sum/n)/1.2));
}
function ytId(u){var m=/(?:v=|youtu\.be\/|shorts\/)([A-Za-z0-9_-]{11})/.exec(u||"");return m?m[1]:(/^[A-Za-z0-9_-]{11}$/.test(u||"")?u:"");}
function panel(){
  if($("sg2import"))return;
  var box=document.createElement("div");box.id="sg2import";
  box.style.cssText="margin:10px auto;max-width:720px;padding:14px;border-radius:14px;background:rgba(255,64,129,.10);border:1.5px solid rgba(255,64,129,.55);font-size:15px;line-height:1.7;text-align:left;";
  box.innerHTML='<b>🎬 好きな曲を自分で組み込む</b><br>'+
   '1. YouTubeでダンス動画を開いて再生する<br>'+
   '2. ここに戻って「画面共有で取り込む」を押し、そのタブを選ぶ<br>'+
   '3. 曲の最初から最後まで流したら「取り込み終了」<br>'+
   '取り込んだ骨格はこの端末に保存され、その曲は骨格判定で遊べる。<br>'+
   '<input id="sg2url" placeholder="YouTube URL" style="width:100%;padding:10px;border-radius:10px;margin:8px 0;">'+
   '<button type="button" class="btn" id="sg2rec" style="width:100%;">画面共有で取り込む</button>'+
   '<button type="button" class="btn" id="sg2sb" style="width:100%;margin-top:8px;">🔗 リンクだけで取り込む（ストーリーボード試作）</button>'+'<label class="btn" style="display:block;width:100%;margin-top:8px;text-align:center;cursor:pointer;">📱 画面録画ファイルから取り込む<input type="file" id="sg2file" accept="video/*" style="display:none;"></label>'+'<button type="button" class="btn" id="sg2play" style="width:100%;margin-top:8px;">取り込んだ曲で遊ぶ</button>'+
   '<div id="sg2msg" style="margin-top:8px;"></div><div id="sg2stage"></div>';
  var bar=$("sg2bar");
  if(bar&&bar.parentNode)bar.parentNode.insertBefore(box,bar.nextSibling);else document.body.insertBefore(box,document.body.firstChild);
  var recording=null;
  $("sg2rec").addEventListener("click",function(){
    var id=ytId($("sg2url").value.trim());
    if(!id){$("sg2msg").textContent="YouTube URLを入れて。";return;}
    if(recording){recording.stop();return;}
    navigator.mediaDevices.getDisplayMedia({video:true,audio:false}).then(function(stream){
      return detector().then(function(det){
        var v=document.createElement("video");v.muted=true;v.playsInline=true;v.srcObject=stream;
        v.style.cssText="width:100%;border-radius:12px;margin-top:8px;";
        $("sg2stage").innerHTML="";$("sg2stage").appendChild(v);
        return v.play().then(function(){
          var frames=[],t0=performance.now(),busy=false,alive=true;
          $("sg2rec").textContent="取り込み終了（"+id+"）";
          $("sg2msg").textContent="取り込み中…動画を最初から流して。終わったら終了を押す。";
          var timer=setInterval(function(){
            if(busy||!alive)return;busy=true;
            det.estimatePoses(v).then(function(poses){
              var p=pts(poses,v.videoWidth||1,v.videoHeight||1);
              if(p)frames.push([Math.round((performance.now()-t0)/100)/10,p]);
              busy=false;
            }).catch(function(){busy=false;});
          },120);
          recording={stop:function(){
            alive=false;clearInterval(timer);stream.getTracks().forEach(function(t){t.stop();});
            recording=null;$("sg2rec").textContent="画面共有で取り込む";
            try{localStorage.setItem("sg2_song_"+id,JSON.stringify(frames));}catch(e){$("sg2msg").textContent="保存に失敗（容量不足かも）。短い曲で試して。";return;}
            $("sg2msg").textContent="✅ 取り込み完了："+frames.length+"フレーム保存した。「取り込んだ曲で遊ぶ」を押して。";
          }};
        });
      });
    }).catch(function(e){$("sg2msg").textContent="画面共有ができなかった（"+e.message+"）。PCのChromeで試して。";});
  });


  $("sg2sb").addEventListener("click",function(){
    var id=ytId($("sg2url").value.trim());
    if(!id){$("sg2msg").textContent="YouTube URLを入れて。";return;}
    $("sg2msg").textContent="ストーリーボードを取得中…";
    fetch("/api/storyboard?id="+id).then(function(r){return r.json();}).then(function(j){
      if(j.error)throw new Error(j.error);
      var levels=j.spec.split("|");
      var base=levels[0];
      // pick highest level: last groups of 8 fields after base url template
      var best=null;
      for(var i=1;i+7<levels.length;i+=8){
        best={w:+levels[i],h:+levels[i+1],count:+levels[i+2],cols:+levels[i+3],rows:+levels[i+4],interval:+levels[i+5],name:levels[i+6],sigh:levels[i+7],level:(i-1)/8};
      }
      if(!best)throw new Error("spec parse failed");
      var perSheet=best.cols*best.rows;
      var sheets=Math.ceil(best.count/perSheet);
      $("sg2msg").textContent="コマ取得中… 全"+best.count+"コマ（"+best.w+"x"+best.h+"、約"+(best.interval/1000)+"秒間隔）";
      return detector().then(function(det){
        var frames=[],chain=Promise.resolve();
        for(var sh=0;sh<sheets;sh++)(function(sh){
          chain=chain.then(function(){
            return new Promise(function(resolve){
              var img=new Image();img.crossOrigin="anonymous";
              img.onload=function(){
                var c=document.createElement("canvas");c.width=best.w;c.height=best.h;
                var ctx=c.getContext("2d"),jobs=[];
                for(var t=0;t<perSheet;t++){
                  var idx=sh*perSheet+t;if(idx>=best.count)break;
                  ctx.drawImage(img,(t%best.cols)*best.w,Math.floor(t/best.cols)*best.h,best.w,best.h,0,0,best.w,best.h);
                  (function(idx){
                    var snap=document.createElement("canvas");snap.width=best.w;snap.height=best.h;
                    snap.getContext("2d").drawImage(c,0,0);
                    jobs.push(det.estimatePoses(snap).then(function(poses){
                      var p=pts(poses,best.w,best.h);
                      if(p)frames.push([Math.round(idx*best.interval/100)/10,p]);
                    }).catch(function(){}));
                  })(idx);
                }
                Promise.all(jobs).then(resolve);
              };
              img.onerror=function(){resolve();};
              img.src=base.replace("$L",best.level).replace("$N",best.name).replace("$M",sh)+"?sigh="+best.sigh;
            });
          });
        })(sh);
        return chain.then(function(){
          frames.sort(function(a,b){return a[0]-b[0];});
          try{localStorage.setItem("sg2_song_"+id,JSON.stringify(frames));}catch(e){$("sg2msg").textContent="保存に失敗（容量不足かも）。";return;}
          $("sg2msg").textContent="✅ リンク取り込み完了："+frames.length+"/"+best.count+"コマで骨格が取れた。「取り込んだ曲で遊ぶ」を押して。";
        });
      });
    }).catch(function(e){$("sg2msg").textContent="リンク取り込みに失敗（"+e.message+"）。Vercel版で開いてるか確認して。";});
  });
  $("sg2file").addEventListener("change",function(ev){
    var f=ev.target.files&&ev.target.files[0];if(!f)return;
    var id=ytId($("sg2url").value.trim())||("file_"+f.name.replace(/[^A-Za-z0-9_-]/g,"_").slice(0,40));
    detector().then(function(det){
      var v=document.createElement("video");v.muted=true;v.playsInline=true;v.src=URL.createObjectURL(f);
      v.style.cssText="width:100%;border-radius:12px;margin-top:8px;";
      $("sg2stage").innerHTML="";$("sg2stage").appendChild(v);
      var frames=[],busy=false;
      $("sg2msg").textContent="録画から骨格を取り込み中…最後まで流れるのを待って。";
      v.addEventListener("timeupdate",function(){
        if(busy)return;busy=true;
        det.estimatePoses(v).then(function(poses){
          var p=pts(poses,v.videoWidth||1,v.videoHeight||1);
          if(p)frames.push([Math.round(v.currentTime*10)/10,p]);
          busy=false;
        }).catch(function(){busy=false;});
      });
      v.addEventListener("ended",function(){
        try{localStorage.setItem("sg2_song_"+id,JSON.stringify(frames));}catch(e){$("sg2msg").textContent="保存に失敗（容量不足かも）。短い録画で試して。";return;}
        $("sg2msg").textContent="✅ 取り込み完了："+frames.length+"フレーム保存した（ID: "+id+"）。URL欄に同じIDかURLを入れて「取り込んだ曲で遊ぶ」を押して。";
        if(!$("sg2url").value.trim())$("sg2url").value=id;
      });
      v.play().catch(function(e){$("sg2msg").textContent="動画を再生できなかった（"+e.message+"）。";});
    }).catch(function(e){$("sg2msg").textContent="骨格検知を読み込めなかった（"+e.message+"）。";});
  });
  $("sg2play").addEventListener("click",function(){
    var id=ytId($("sg2url").value.trim())||$("sg2url").value.trim();
    var raw=id&&localStorage.getItem("sg2_song_"+id);
    if(!raw){$("sg2msg").textContent="先に取り込んで。保存済みの曲がない。";return;}
    var frames=JSON.parse(raw);
    navigator.mediaDevices.getUserMedia({video:true,audio:false}).then(function(stream){
      return detector().then(function(det){
        var stage=$("sg2stage");stage.innerHTML="";
        var ifr=document.createElement("iframe");
        ifr.src="https://www.youtube.com/embed/"+id+"?autoplay=1&rel=0";
        ifr.style.cssText="width:100%;aspect-ratio:16/9;border:0;border-radius:12px;";
        ifr.allow="autoplay; encrypted-media";stage.appendChild(ifr);
        var cam=document.createElement("video");cam.muted=true;cam.playsInline=true;cam.srcObject=stream;
        cam.style.cssText="width:100%;border-radius:12px;margin-top:8px;transform:scaleX(-1);";
        stage.appendChild(cam);
        var score=document.createElement("div");
        score.style.cssText="font-size:28px;font-weight:800;text-align:center;margin-top:8px;";
        stage.appendChild(score);
        cam.play();
        var t0=performance.now(),total=0,n=0,busy=false;
        var timer=setInterval(function(){
          var t=(performance.now()-t0)/1000;
          if(t>frames[frames.length-1][0]+2){clearInterval(timer);stream.getTracks().forEach(function(x){x.stop();});
            score.textContent="結果：一致度 "+Math.round(total/Math.max(1,n)*100)+"%（"+n+"回判定）";return;}
          if(busy)return;busy=true;
          var target=frames[0][1];
          for(var i=0;i<frames.length;i++){if(frames[i][0]<=t)target=frames[i][1];else break;}
          det.estimatePoses(cam).then(function(poses){
            var p=pts(poses,cam.videoWidth||1,cam.videoHeight||1);
            if(p){var s=sim(p,target);total+=s;n++;
              score.textContent=(s>0.75?"PERFECT":s>0.55?"GREAT":s>0.35?"GOOD":"MISS")+" 一致度"+Math.round(s*100)+"%";}
            busy=false;
          }).catch(function(){busy=false;});
        },200);
      });
    }).catch(function(e){$("sg2msg").textContent="カメラが使えなかった（"+e.message+"）。";});
  });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",panel);else panel();
})();

// --- スマホで楽しめる表示: 縦画面でダンサー大きく、判定大きく、余計なものを畳む ---
(function(){
"use strict";
var css=document.createElement("style");
css.textContent=
"@media (max-width:760px){"+
" body{font-size:17px;}"+
" #sg2bar,#sg2import{margin:6px;padding:10px;font-size:14px;}"+
" #stage,#refWrap{width:100%!important;max-width:100%!important;}"+
" #refVideo,#bodyYt iframe{width:100%!important;height:auto!important;aspect-ratio:16/9;}"+
" #camPane{position:fixed!important;right:8px;bottom:8px;width:32vw!important;max-width:160px;z-index:60;border-radius:14px;overflow:hidden;box-shadow:0 4px 18px rgba(0,0,0,.5);}"+
" #judgePop{font-size:15vw!important;font-weight:900;text-shadow:0 3px 14px rgba(0,0,0,.7);}"+
" #comboBig,#comboNum{font-size:11vw!important;}"+
" #scoreVal,#sideScoreVal{font-size:8vw!important;}"+
" .btn{min-height:52px;font-size:17px;}"+
" #setupPanel .btn{width:100%;margin:4px 0;}"+
" #moveQueue{transform:scale(1.15);transform-origin:left center;}"+
"}";
document.head.appendChild(css);
function addBtn(){
  var bar=document.getElementById("sg2bar");if(!bar||document.getElementById("sg2fs"))return;
  var b=document.createElement("button");b.type="button";b.className="btn";b.id="sg2fs";
  b.style.cssText="width:100%;margin-top:8px;min-height:52px;";
  b.textContent="📱 全画面で遊ぶ（画面が消えないようにする）";
  b.addEventListener("click",function(){
    var el=document.documentElement;
    if(el.requestFullscreen)el.requestFullscreen().catch(function(){});
    if(navigator.wakeLock)navigator.wakeLock.request("screen").catch(function(){});
    if(screen.orientation&&screen.orientation.lock)screen.orientation.lock("portrait").catch(function(){});
  });
  bar.appendChild(b);
}
setInterval(addBtn,1000);
})();

// --- スマホ本命表示: YouTube大表示、棒人間と操作系は隠す、横画面は余らせない ---
(function(){
"use strict";
var css=document.createElement("style");
css.textContent=
"@media (max-width:900px){"+
" #dancerCanvas,#dollWrap,#dancerState,#dZoomBtn{display:none!important;}"+
" #playTools{display:none!important;}"+
" #refWrap{position:relative;width:100%!important;max-width:100%!important;}"+
" #bodyYt,#bodyYt iframe,#refVideo{width:100%!important;height:56.25vw!important;max-height:100dvh;}"+
" #camPane{width:26vw!important;opacity:.85;}"+
"}"+
"@media (orientation:landscape) and (max-height:600px){"+
" #sg2bar,#sg2import{display:none!important;}"+
" #stage,#refWrap{width:100vw!important;height:100dvh!important;max-width:100vw!important;margin:0!important;}"+
" #bodyYt,#bodyYt iframe,#refVideo{width:100vw!important;height:100dvh!important;}"+
" #camPane{width:18vw!important;}"+
" #lane{height:14dvh!important;}"+
"}";
document.head.appendChild(css);
})();

// --- スマホ表示 v2: 既存CSSの42%小窓を上書きしてYouTubeを主役に ---
(function(){
"use strict";
var css=document.createElement("style");
css.textContent=
"@media (max-width:900px){"+
" body .stage #ytWrap,body .stage.playing #ytWrap{display:block!important;width:100%!important;max-width:100%!important;margin:0!important;}"+
" body .stage #ytWrap .ratio{width:100%!important;height:auto!important;padding-top:56.25%!important;}"+
" body .stage #ytPlayer,body .stage #ytWrap iframe{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;}"+
" body .stage #refWrap{width:100%!important;}"+
" body .stage #camPane{position:fixed!important;right:8px!important;bottom:110px!important;width:24vw!important;height:auto!important;z-index:55!important;}"+
" #ytSwapBtn,#refSwapBtn,#camSwapBtn{display:none!important;}"+
"}"+
"@media (orientation:landscape) and (max-height:600px){"+
" body .stage #ytWrap .ratio{height:100dvh!important;padding-top:0!important;}"+
" body .stage #camPane{width:16vw!important;bottom:8px!important;}"+
"}";
document.head.appendChild(css);
})();
