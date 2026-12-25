/* Shared behaviour: publication filter, copy citation, forest explainer, dose chart. */
const Meta=(()=>{
 // REML + Knapp-Hartung, matches metafor::rma(yi, vi, test="knha")
 const T=[0,0,4.302653,3.182446,2.776445,2.570582,2.446912,2.364624,2.306004,2.262157];
 const sum=a=>a.reduce((x,y)=>x+y,0);
 function fit(s){
  const y=s.map(d=>Math.atanh(d.r)),v=s.map(d=>1/(d.n-3)),k=y.length;let t=0.1,mu=0,w;
  for(let j=0;j<5000;j++){
   w=v.map(x=>1/(x+t));mu=sum(w.map((a,i)=>a*y[i]))/sum(w);
   const nt=Math.max(0,sum(w.map((a,i)=>a*a*((y[i]-mu)**2-v[i])))/sum(w.map(a=>a*a))+1/sum(w));
   const d=Math.abs(nt-t);t=nt;if(d<1e-12)break}
  w=v.map(x=>1/(x+t));mu=sum(w.map((a,i)=>a*y[i]))/sum(w);
  const se=Math.sqrt(sum(w.map((a,i)=>a*(y[i]-mu)**2))/((k-1)*sum(w))),q=T[k-1],p=Math.sqrt(t+se*se),h=Math.tanh;
  return{k,tau2:t,r:h(mu),ci:[h(mu-q*se),h(mu+q*se)],pi:[h(mu-q*p),h(mu+q*p)]}}
 return{fit}})();
if(typeof module!=='undefined')module.exports=Meta;

function initPage(root){
 const zh=(root.getAttribute('lang')||'').startsWith('zh');
 const announce=message=>{root.querySelector('[data-status]').textContent=message};
 const f=x=>{const s=Math.abs(x).toFixed(2);return(x<0&&+s!==0?'\u2212':'')+s};
 root.querySelectorAll('[data-quiz]').forEach(q=>q.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{
  q.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o===b));q.querySelector('.ans').hidden=false;const k=q.querySelector('[data-ok]');if(k){k.classList.add('ok');const a=q.querySelector('.ans');let label=a.querySelector('[data-feedback]');if(!label){label=document.createElement('strong');label.dataset.feedback='';a.prepend(label)}label.textContent=b===k?(zh?'答對了。':'Correct. '):(zh?'答錯了。':'Incorrect. ');announce(a.textContent)}})));
 // question bank: a different first question each day, then one by one
 root.querySelectorAll('[data-bank]').forEach(k=>{const q=[...k.querySelectorAll('.qz')],pos=k.querySelector('[data-pos]');let i=Math.floor(Date.now()/864e5)%q.length;
  const go=()=>{q.forEach((x,n)=>x.hidden=n!==i);pos.textContent=(i+1)+' / '+q.length};go();k.querySelector('[data-next]').addEventListener('click',()=>{i=(i+1)%q.length;go()})});
 // stats gym: task labels dim the stations that do not help
 root.querySelectorAll('[data-task]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.task;root.querySelectorAll('[data-task]').forEach(o=>o.setAttribute('aria-pressed',o===b));
  root.querySelectorAll('[data-tasks]').forEach(l=>l.classList.toggle('dim',k!=='all'&&!l.dataset.tasks.split(' ').includes(k)));const n=root.querySelectorAll('[data-tasks]:not(.dim)').length;announce(zh?'符合主題 '+n+' 項':n+' matching topics')}));
 // choose first, then see where the choice leads
 root.querySelectorAll('[data-pick]').forEach(p=>p.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{p.querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o===b));b.classList.toggle('ok',b.hasAttribute('data-ok'));
  p.querySelectorAll('.ans').forEach(a=>a.hidden=a.dataset.n!==b.dataset.n);announce(p.querySelector('.ans:not([hidden])').textContent)})));
 // R in the page: nothing is downloaded until the button is pressed
 root.querySelectorAll('.rbox[data-r]').forEach(x=>{const say=x.querySelector('[data-say]'),out=x.querySelector('[data-out]'),example=out.textContent,b=x.querySelector('[data-go-r]');
  b.addEventListener('click',async()=>{b.disabled=true;say.textContent=zh?'正在載入 R，第一次需要幾秒鐘。':'Loading R. The first run takes a few seconds.';
   try{if(!window.__webr)window.__webr=(async()=>{const {WebR}=await import('https://webr.r-wasm.org/v0.6.1/webr.mjs');const w=new WebR({channelType:3});await w.init();return w})();
    const w=await window.__webr,s=await new w.Shelter(),r=await s.captureR(x.querySelector('textarea').value,{withAutoprint:true,captureGraphics:false,throwJsException:false});
    out.textContent=r.output.filter(o=>o.type==='stdout'||o.type==='stderr').map(o=>o.data).join('\n')||(zh?'（沒有輸出）':'(no output)');await s.purge();say.textContent=zh?'以上結果由瀏覽器即時計算。':'Computed just now, in your browser.'}
   catch(e){window.__webr=null;out.textContent=example;say.textContent=zh?'這裡無法載入 R。下面是事先算好的結果，也可以下載程式在自己的電腦上跑。':'R could not load here. The result below was computed beforehand. You can also download the code and run it on your own computer.'}
   b.disabled=false})});
 root.querySelectorAll('[data-cf]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.cf;
  root.querySelectorAll('[data-cf]').forEach(o=>o.setAttribute('aria-pressed',o===b));
  root.querySelectorAll('.card[data-g]').forEach(c=>c.style.display=k==='all'||c.dataset.g===k||c.dataset.e===k?'':'none');const n=[...root.querySelectorAll('.card[data-g]')].filter(c=>!c.style.display).length;announce(zh?'顯示 '+n+' 篇':n+' articles shown')}));
 // lesson 1: change between two tests when nothing has changed
 root.querySelectorAll('[data-sim]').forEach(el=>{
  const val={te:1.4,ch:2},host=el.querySelector('.simp'),say=el.querySelector('.say'),u=zh?' 公分':' cm';let pts=[];
  const tail=z=>{const t=1/(1+.2316419*z),d=.3989422804*Math.exp(-z*z/2);return d*t*(.31938153+t*(-.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))))};
  function draw(){
   const s=Math.SQRT2*val.te,W=640,H=250,B=170,X=v=>W/2+v*(W/2-20)/10,Y=v=>B-(B-14)*Math.exp(-v*v/(2*s*s));
   let c='',f=`M${X(val.ch)} ${B}`;for(let v=-10;v<=10.001;v+=.1){c+=(c?'L':'M')+X(v).toFixed(1)+' '+Y(v).toFixed(1);if(v>=val.ch)f+=`L${X(v).toFixed(1)} ${Y(v).toFixed(1)}`}
   f+=`L${X(10)} ${B}Z`;const p=tail(val.ch/s),bins={};
   pts.forEach(z=>{const v=Math.max(-9.8,Math.min(9.8,z*s)),b=Math.floor(v*2)/2;bins[b]=(bins[b]||0)+1});
   let hist='';Object.entries(bins).forEach(([b,n])=>{const h=n*4.2;hist+=`<rect x="${(X(+b)+1).toFixed(1)}" y="${B+34}" width="13.5" height="${h}" fill="${+b>=val.ch-.001?'var(--accent)':'var(--f-steel,#777)'}" stroke="var(--ink)" stroke-width=".8"/>`});
   const extra=pts.length?Math.max(...Object.values(bins))*4.2+44:34;
   host.innerHTML=`<svg viewBox="0 0 ${W} ${B+extra}" role="img" aria-label="${zh?'沒有實際改變時，兩次測驗差異的分布':'Distribution of the change between two tests with no real improvement'}"><path d="${f}" fill="var(--accent)"/><path d="${c}" fill="none" stroke="var(--ink)" stroke-width="2.5"/><path d="M20 ${B}H620" stroke="var(--ink)" stroke-width="1.5"/><path d="M${X(val.ch)} ${B}V10" stroke="var(--ink)" stroke-width="1.5" stroke-dasharray="4 5"/>${[-8,-4,0,4,8].map(t=>`<text x="${X(t)}" y="${B+20}" text-anchor="middle" font-size="14" fill="var(--mute)">${t>0?'+':''}${String(t).replace('-','\u2212')}</text>`).join('')}${hist}</svg>`;
   el.querySelectorAll('input').forEach(i=>i.parentNode.querySelector('output').textContent=(i.dataset.k==='ch'?'+':'')+val[i.dataset.k].toFixed(1)+u);
   const pc=p<.001?'<0.1%':(p*100).toFixed(p<.01?1:0)+'%',n=Math.round(1/p),hit=pts.filter(z=>z*s>=val.ch).length;
   say.innerHTML=(zh?`沒有實際改變時，重測仍有 <b>${pc}</b> 的機會多出 ${val.ch.toFixed(1)} 公分以上${n<=200?`，大約每 ${n} 次有 1 次`:''}。`:`With no real change, a retest would still show a gain of ${val.ch.toFixed(1)} cm or more <b>${pc}</b> of the time${n<=200?`, about 1 in ${n}`:''}.`)+(pts.length?(zh?` 這次模擬的 100 人裡，有 <b>${hit}</b> 人。`:` In this run it happened to <b>${hit}</b> of 100 athletes.`):'')}
  el.querySelectorAll('input').forEach(i=>i.addEventListener('input',()=>{val[i.dataset.k]=+i.value;draw()}));
  el.querySelector('[data-run]').addEventListener('click',()=>{pts=Array.from({length:100},()=>Math.sqrt(-2*Math.log(1-Math.random()))*Math.cos(2*Math.PI*Math.random()));draw()});
  draw()});
 // publications filter
 root.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{
  root.querySelectorAll('[data-filter]').forEach(o=>o.setAttribute('aria-pressed',o===b));
  root.querySelectorAll('.pub[data-topic]').forEach(p=>p.hidden=b.dataset.filter!=='all'&&p.dataset.topic!==b.dataset.filter);
  root.querySelectorAll('.yr').forEach(y=>y.hidden=![...y.querySelectorAll('.pub')].some(p=>!p.hidden));
  const n=root.querySelector('[data-count]');if(n){const c=root.querySelectorAll('.pub[data-topic]:not([hidden])').length;n.textContent=zh?`顯示 ${c} 篇`:`${c} shown`}}));
 root.querySelectorAll('[data-copy]').forEach(b=>b.addEventListener('click',async()=>{
  const old=b.textContent;let ok=true;
  try{await navigator.clipboard.writeText(b.dataset.copy)}catch(e){
   const t=document.createElement('textarea');t.value=b.dataset.copy;document.body.append(t);t.select();ok=document.execCommand('copy');t.remove()}
  b.textContent=ok?(zh?'已複製':'Copied'):(zh?'無法複製':'Copy failed');announce(b.textContent);setTimeout(()=>b.textContent=old,1600)}));
 // forest explainer
 root.querySelectorAll('[data-forest]').forEach(el=>{
  const D=JSON.parse(el.querySelector('script').textContent),box=el.querySelector('.forest'),say=el.querySelector('.say');
  let key=Object.keys(D)[0],off=new Set();
  const pos=x=>(x+1)*50+'%',wid=(a,b)=>(b-a)*50+'%';
  const nm={acog:['cognitive anxiety','認知焦慮'],asom:['somatic anxiety','身體焦慮'],conf:['self-confidence','自信心']};
  function build(){
   box.innerHTML=D[key].map(s=>`<div class="fr" data-s="${s.s}"><label><input type="checkbox" checked><span>${zh?'研究':'Study'} ${s.s} <small>n=${s.n}</small></span></label><div class="trk"><i class="ci"></i><i class="dot" style="left:${pos(s.r)}"></i></div><span class="v">${f(s.r)}</span></div>`).join('')+
   `<div class="fr sum"><span>${zh?'平均效果<br>95% 信賴區間':'Average<br>95% CI'}</span><div class="trk"><i class="avg"></i><i class="mid"></i></div><span class="v" data-r></span></div>
    <div class="fr sum"><span>${zh?'新研究<br>95% 預測區間':'New study<br>95% PI'}</span><div class="trk"><i class="pi"></i></div><span class="v"></span></div>
    <div class="fr"><span></span><div class="ax">${[-1,-.5,0,.5,1].map(t=>`<span style="left:${pos(t)}">${String(t).replace('-','\u2212')}</span>`).join('')}</div><span></span></div>`;
   box.querySelectorAll('[data-s]').forEach((row,i)=>{const s=D[key][i],z=Math.atanh(s.r),e=1.959964/Math.sqrt(s.n-3),a=Math.tanh(z-e),b=Math.tanh(z+e);
    const c=row.querySelector('.ci');c.style.left=pos(a);c.style.width=wid(a,b);
    row.title=`r = ${f(s.r)} [${f(a)}, ${f(b)}]`;
    row.querySelector('input').addEventListener('change',ev=>{
     ev.target.checked?off.delete(s.s):off.add(s.s);
     if(D[key].length-off.size<3){off.delete(s.s);ev.target.checked=true;say.textContent=zh?'至少要留三個研究。':'Keep at least three studies.';return}
     row.classList.toggle('off',!ev.target.checked);upd()})});
   upd()}
  function upd(){
   const m=Meta.fit(D[key].filter(s=>!off.has(s.s))),q=c=>box.querySelector(c);
   q('.avg').style.left=pos(m.ci[0]);q('.avg').style.width=wid(...m.ci);q('.mid').style.left=pos(m.r);
   q('.pi').style.left=pos(m.pi[0]);q('.pi').style.width=wid(...m.pi);q('[data-r]').textContent=f(m.r);
   const N=nm[key][zh?1:0],I=a=>zh?`${f(a[0])} 至 ${f(a[1])}`:`${f(a[0])} to ${f(a[1])}`;
   say.innerHTML=zh?`${m.k} 個研究平均起來，${N}和運動表現的相關是 <b>${f(m.r)}</b>（95% 信賴區間 ${I(m.ci)}）。類似情境真實相關的 95% 預測區間為 <b>${I(m.pi)}</b>。樣本相關另有抽樣誤差。`
    :`Across ${m.k} studies, the average correlation between ${N} and performance is <b>${f(m.r)}</b> (95% CI ${I(m.ci)}). The 95% prediction interval for a new setting’s true correlation is <b>${I(m.pi)}</b>. Sample correlations carry additional sampling error.`}
  el.querySelectorAll('[data-key]').forEach(b=>b.addEventListener('click',()=>{key=b.dataset.key;off.clear();
   el.querySelectorAll('[data-key]').forEach(o=>o.setAttribute('aria-pressed',o===b));build()}));
  el.querySelector('[data-reset]').addEventListener('click',()=>{off.clear();build()});
  build()});
 // mean and SD chart, one measure at a time
 root.querySelectorAll('[data-dose]').forEach(el=>{
  const D=JSON.parse(el.querySelector('script').textContent),host=el.querySelector('.dose');let cur=0;
  function draw(){
   const W=Math.max(260,host.clientWidth),H=290,L=54,R=16,Tp=34,B=46,m=D.m[cur],lo=Math.min(...m.v.map(a=>a[0]-a[1])),hi=Math.max(...m.v.map(a=>a[0]+a[1]));
   const raw=(hi-lo)/4,mag=10**Math.floor(Math.log10(raw)),st=[1,2,2.5,5,10].map(a=>a*mag).find(a=>a>=raw),y0=Math.max(0,Math.floor(lo/st)*st),y1=Math.ceil(hi/st)*st;
   const n=D.x.length,X=i=>L+(W-L-R)*(i+.5)/n,Y=v=>Tp+(H-Tp-B)*(1-(v-y0)/(y1-y0)),dec=st<.1?2:st<1?(st*10%1?2:1):0;
   let g='';for(let t=y0;t<=y1+st/1e6;t+=st)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(t)}" y2="${Y(t)}" stroke="#e4e9ee"/><text x="${L-8}" y="${Y(t)+4}" text-anchor="end">${t.toLocaleString('en',{minimumFractionDigits:dec,maximumFractionDigits:dec})}</text>`;
   const pts=m.v.map((a,i)=>`<line x1="${X(i)}" x2="${X(i)}" y1="${Y(a[0]-a[1])}" y2="${Y(a[0]+a[1])}" stroke="var(--ci)" stroke-width="2"/><circle cx="${X(i)}" cy="${Y(a[0])}" r="5.5" fill="var(--mark)" stroke="#fff" stroke-width="2"/><text x="${X(i)}" y="${H-B+20}" text-anchor="middle">${D.x[i]}</text><rect data-i="${i}" tabindex="0" role="img" aria-label="${D.x[i]}: ${a[0]} ± ${a[1]} ${m.u}" x="${X(i)-(W-L-R)/n/2}" y="${Tp}" width="${(W-L-R)/n}" height="${H-Tp-B}" fill="transparent"/>`).join('');
   host.innerHTML=`<svg viewBox="0 0 ${W} ${H}" font-size="12.5" fill="#52606d" font-family="inherit"><text x="0" y="14">${m.l} (${m.u})</text>${g}${D.line?`<polyline fill="none" stroke="var(--mark)" stroke-width="2" points="${m.v.map((a,i)=>X(i)+','+Y(a[0])).join(' ')}"/>`:''}${pts}<text x="${L+(W-L-R)/2}" y="${H-4}" text-anchor="middle">${D.xl}</text></svg><div class="tip"></div>`;
   const tip=host.querySelector('.tip');host.querySelectorAll('rect').forEach(r=>{const i=+r.dataset.i,a=m.v[i];
    const on=()=>{tip.textContent=`${D.x[i]}: ${a[0].toLocaleString('en')} ± ${a[1].toLocaleString('en')} ${m.u}`;const h=tip.offsetWidth/2;tip.style.left=Math.min(W-h,Math.max(h,X(i)))+'px';tip.style.top=Math.max(26,Y(a[0]+a[1])-8)+'px';tip.classList.add('on')},no=()=>tip.classList.remove('on');
    r.addEventListener('pointerenter',on);r.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')no()});r.addEventListener('click',on);r.addEventListener('focus',on);r.addEventListener('blur',no)})}
  el.querySelectorAll('[data-m]').forEach(b=>b.addEventListener('click',()=>{cur=+b.dataset.m;el.querySelectorAll('[data-m]').forEach(o=>o.setAttribute('aria-pressed',o===b));draw()}));
  let w=0;new ResizeObserver(()=>{if(host.clientWidth!==w){w=host.clientWidth;draw()}}).observe(host);draw()});
}

if(typeof document!=='undefined') initPage(document.querySelector('.site'));
