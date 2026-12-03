/* 5案共通の動き。見た目は各案のCSSとTPLが持つ。
   data-* フックだけ置けば動く: data-list data-f data-titles data-qc data-checks data-tx
   data-play data-bar data-time data-speed data-skip data-wave data-badge data-popi-count
   data-tabs = 番組タブ。タブを替えると一覧・編集画面がその番組の中身に丸ごと替わる */
(function(){
const $=(s,r=document)=>[...r.querySelectorAll(s)], E=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=t=>{t=Math.max(0,Math.floor(t));const h=Math.floor(t/3600),m=Math.floor(t/60)%60,s=t%60;return(h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s).padStart(2,'0')};
const WD='日月火水木金土';
const when=d=>{const x=new Date(d);return`${x.getMonth()+1}/${x.getDate()}(${WD[x.getDay()]}) ${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`};
const QC=[['lufs','ラウドネス','LUFS',v=>Math.abs(v+16)<=1,'-16±1'],['tp','トゥルーピーク','dBTP',v=>v<=-1,'≤ -1.0'],['sil','無音率','%',v=>v<=3,'≤ 3%'],['noise','ノイズ床','dB',v=>v<=-60,'≤ -60']];
const CK=['最後まで聴いた','タイトル確定','概要文OK','ポピ位置OK'];
const SH=window.SHOWS||[...new Set(EPS.map(e=>e.show))];
const S={show:0,cur:0,t:0,play:false,speed:1,pick:{},checks:{mr151:[1,1,1,1],an212:[1,1,1,1]},popi:{},moved:{}};
EPS.forEach(e=>{S.popi[e.id]=[...e.popi];S.pick[e.id]=0;S.checks[e.id]=S.checks[e.id]||[0,0,0,0];S.moved[e.id]=0;
  e.sent=e.tx.map(p=>p[2].match(/[^。？！]+[。？！]?/g));});
const ep=()=>EPS[S.cur];
const inShow=s=>EPS.map((e,i)=>[e,i]).filter(([e])=>e.show===SH[s]);
const qcOk=e=>QC.every(q=>q[3](e.qc[q[0]]));
const ready=e=>qcOk(e)&&S.checks[e.id].every(Boolean);
const heads=e=>e.sent.flatMap((ss,p)=>ss.map((_,s)=>p+'.'+s));
const T=window.TPL=Object.assign({
 badge:e=>ready(e)?'<span class="bd ok">準備完了</span>':'<span class="bd ng">要確認</span>',
 tab:(s,i,on,n,todo)=>`<button class="tab${on?' on':''}" role="tab" aria-selected="${on}" data-show="${i}"${n?'':' disabled'}><span class="tab-n">${E(s)}</span><span class="tab-c">${n}</span>${todo?`<span class="tab-w">要確認${todo}</span>`:n?'<span class="tab-ok">完了</span>':''}</button>`,
 item:(e,i,on)=>`<button class="ep${on?' on':''}" data-ep="${i}"><span class="ep-no">${e.no}</span><span class="ep-show">${E(e.show)}</span><span class="ep-t">${E(e.titles[S.pick[e.id]])}</span><span class="ep-d">${when(e.date)}</span>${T.badge(e)}</button>`,
 qc:(e,q,ok)=>`<div class="qc${ok?' ok':' ng'}"><span class="qc-k">${q[1]}</span><b class="qc-v">${e.qc[q[0]]}<small>${q[2]}</small></b><span class="qc-r">${q[4]}</span></div>`,
 title:(e,t,i,on)=>`<label class="tt${on?' on':''}"><input type="radio" name="tt" value="${i}"${on?' checked':''}><span class="tt-k">${i?'別案'+i:'本命'}</span><span class="tt-v">${E(t)}</span></label>`,
 check:(c,i,on)=>`<label class="ck${on?' on':''}"><input type="checkbox" data-ck="${i}"${on?' checked':''}><span class="ck-box"></span><span class="ck-l">${c}</span></label>`,
},window.TPL||{});
function draw(){const e=ep(),L=inShow(S.show).map(p=>p[0]);
 $('[data-tabs]').forEach(el=>{el.setAttribute('role','tablist');el.innerHTML=SH.map((s,i)=>{const l=inShow(i).map(p=>p[0]);return T.tab(s,i,i===S.show,l.length,l.filter(x=>!ready(x)).length)}).join('')});
 $('[data-list]').forEach(el=>el.innerHTML=inShow(S.show).map(([x,i],k)=>T.item(x,i,i===S.cur,k)).join(''));
 $('[data-f]').forEach(el=>{const k=el.dataset.f;el.innerHTML=k==='title'?E(e.titles[S.pick[e.id]]):k==='date'?when(e.date):k==='dur'?fmt(e.dur):k==='count'?L.length:k==='todo'?L.filter(x=>!ready(x)).length:k==='readyn'?L.filter(ready).length:k==='alltodo'?EPS.filter(x=>!ready(x)).length:k==='shows'?SH.length:E(e[k])});
 $('[data-badge]').forEach(el=>el.innerHTML=T.badge(e));
 $('[data-titles]').forEach(el=>el.innerHTML=e.titles.map((t,i)=>T.title(e,t,i,i===S.pick[e.id])).join(''));
 $('[data-qc]').forEach(el=>el.innerHTML=QC.map(q=>T.qc(e,q,q[3](e.qc[q[0]]))).join(''));
 $('[data-checks]').forEach(el=>el.innerHTML=CK.map((c,i)=>T.check(c,i,S.checks[e.id][i])).join(''));
 $('[data-cknum]').forEach(el=>el.textContent=S.checks[e.id].filter(Boolean).length+'/'+CK.length);
 drawTx();wave();tick();}
function drawTx(){const e=ep(),P=S.popi[e.id];
 $('[data-tx]').forEach(el=>{el.innerHTML=e.tx.map((p,pi)=>`<div class="para" data-p="${pi}"><div class="para-h"><button class="para-t" data-seek="${p[0]}">${fmt(p[0])}</button><span class="para-sp">${E(p[1])}</span><button class="popi-add" data-add="${pi}.0" aria-label="この段落の頭にポピを追加">＋ポピ</button></div><p>${e.sent[pi].map((s,si)=>{const k=pi+'.'+si;return(P.includes(k)?`<span class="popi" data-k="${k}"><b>ポピ</b><button data-mv="-1" aria-label="前の文頭へ">↑</button><button data-mv="1" aria-label="次の文頭へ">↓</button><button data-del aria-label="削除">×</button></span>`:'')+`<span class="sn" data-s="${k}">${E(s)}</span>`}).join('')}</p></div>`).join('')});
 $('[data-popi-count]').forEach(el=>el.textContent=P.length);
 $('[data-popi-dirty]').forEach(el=>{el.textContent=S.moved[e.id]?`変更${S.moved[e.id]}件・音源へ反映待ち`:'変更なし';el.classList.toggle('dirty',!!S.moved[e.id])});}
function wave(){const e=ep();$('[data-wave]').forEach(el=>{const n=+el.dataset.wave||80;let r=e.dur;el.innerHTML=Array.from({length:n},(_,i)=>{r=(r*9301+49297)%233280;const h=18+r/233280*82;const popi=S.popi[e.id].some(k=>{const p=+k.split('.')[0];return Math.floor(e.tx[p][0]/e.dur*n)===i});return`<i style="height:${h.toFixed(0)}%"${popi?' class="pm"':''}></i>`}).join('')})}
function tick(){const e=ep(),f=S.t/e.dur;
 $('[data-time]').forEach(el=>el.textContent=fmt(S.t));
 $('[data-bar]').forEach(el=>el.style.setProperty('--p',(f*100).toFixed(2)+'%'));
 $('[data-wave]').forEach(el=>{const b=el.children,n=b.length;for(let i=0;i<n;i++)b[i].classList.toggle('on',i/n<f)});
 $('[data-play]').forEach(el=>{el.classList.toggle('is-play',S.play);el.setAttribute('aria-label',S.play?'一時停止':'再生')});
 $('[data-speed]').forEach(el=>el.textContent=S.speed+'×');
 let now=0;e.tx.forEach((p,i)=>{if(S.t>=p[0])now=i});
 $('.para').forEach(el=>el.classList.toggle('now',+el.dataset.p===now&&S.t>0));}
setInterval(()=>{if(!S.play)return;S.t=Math.min(ep().dur,S.t+S.speed*6);tick()},250); // ponytail: 擬似再生(1秒=6秒進む)。本実装で<audio>に置換
document.addEventListener('click',ev=>{const b=ev.target.closest('button,[data-bar],input');if(!b)return;const e=ep(),P=S.popi[e.id];
 if(b.dataset.show!==undefined){S.show=+b.dataset.show;S.cur=inShow(S.show)[0][1];S.t=0;S.play=false;draw();document.body.dataset.view='list';return}
 if(b.dataset.ep!==undefined){S.cur=+b.dataset.ep;S.t=0;S.play=false;draw();document.body.dataset.view='detail';return}
 if(b.hasAttribute('data-back')){document.body.dataset.view='list';return}
 if(b.hasAttribute('data-play')){S.play=!S.play;tick();return}
 if(b.dataset.skip){S.t=Math.max(0,Math.min(e.dur,S.t+ +b.dataset.skip));tick();return}
 if(b.hasAttribute('data-speed')){const v=[1,1.25,1.5,2];S.speed=v[(v.indexOf(S.speed)+1)%v.length];tick();return}
 if(b.dataset.seek){S.t=+b.dataset.seek;tick();return}
 if(b.hasAttribute('data-bar')){const r=b.getBoundingClientRect();S.t=e.dur*Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width));tick();return}
 if(b.dataset.add){if(!P.includes(b.dataset.add)){P.push(b.dataset.add);S.moved[e.id]++;}drawTx();wave();return}
 const pk=b.closest('.popi');if(pk){const k=pk.dataset.k,i=P.indexOf(k);
  if(b.hasAttribute('data-del')){P.splice(i,1)}else{const H=heads(e),j=H.indexOf(k)+ +b.dataset.mv;if(j<0||j>=H.length||P.includes(H[j]))return;P[i]=H[j]}
  S.moved[e.id]++;drawTx();wave();const n=document.querySelector(`.popi[data-k="${P[i]}"] button`);n&&n.focus();return}
});
document.addEventListener('change',ev=>{const t=ev.target,e=ep();
 if(t.name==='tt'){S.pick[e.id]=+t.value;draw()}
 if(t.dataset.ck!==undefined){S.checks[e.id][+t.dataset.ck]=t.checked?1:0;draw()}});
window.addEventListener('DOMContentLoaded',()=>{const q=new URLSearchParams(location.search);S.cur=+(q.get('ep')||0);S.show=SH.indexOf(EPS[S.cur].show);if(q.get('show')){S.show=+q.get('show');S.cur=inShow(S.show)[0][1]}if(q.get('t'))S.t=+q.get('t');document.body.dataset.view=q.get('view')||'list';draw()});
window.CORE={S,SH,fmt,when,draw,ready};
})();
