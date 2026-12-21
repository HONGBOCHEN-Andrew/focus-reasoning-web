const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tr = (en,zh) => root.lang==='zh'?zh:en;
const isDark = () => root.dataset.theme==='dark';
const save = (key,value)=>{try{localStorage.setItem('focus-'+key,value)}catch{}};
const colors = () => {
  const css = getComputedStyle(root);
  return Object.fromEntries(['bg','ink','text','sky','blue','wrong','correct','coral','green'].map(k=>[k,css.getPropertyValue('--'+k).trim()]));
};
function buttonIcon(button, symbol, label){
  button.innerHTML=icon(symbol);
  button.setAttribute('aria-label',label);
  button.title=label;
}
$$('[data-icon]').forEach(i=>i.outerHTML=icon(i.dataset.icon));
const textNodes=$$('[data-zh]');
textNodes.forEach(n=>n.dataset.en=n.innerHTML);

let task='maze', bench='sudoku';
let current=0,playing=false,clock=null;
const viewer=$('#viewer');
const steps={sudoku:[0,1,15,27,34],maze:[0,1,8,13,16]};
const taskName=kind=>kind==='maze'?'Maze-Hard':'Sudoku-Extreme';
const lastStep=()=>trajectories[task].length-1;
const stepName=n=>n?tr('Step '+n,'第 '+n+' 步'):tr('Input','题目');
const isClue=(kind,i)=>kind==='sudoku'?trajectories.sudoku[0][i]!=='0':'#SG'.includes(trajectories.maze[0][i]);
const matchesSolution=(kind,t,i)=>kind==='sudoku'?
  trajectories.sudoku[t][i]===trajectories.sudoku.at(-1)[i]:!'-x'.includes(trajectories.maze[t][i]);

// Comparison is post hoc. A wrong digit replaced by another wrong digit is not a new error.
function changes(kind,t){
  const s={errors:0,fix:[],loss:[],other:[]};
  if(!t)return s;
  const frames=trajectories[kind];
  for(let i=0;i<frames[t].length;i++){
    if(isClue(kind,i))continue;
    const ok=matchesSolution(kind,t,i);
    if(!ok)s.errors++;
    if(t===1||frames[t][i]===frames[t-1][i])continue;
    const key=ok?'fix':matchesSolution(kind,t-1,i)?'loss':'other';
    s[key].push(i);
  }
  return s;
}
const traceStats=Object.fromEntries(Object.entries(trajectories).map(([kind,frames])=>[kind,frames.map((_,t)=>changes(kind,t))]));
const fixText=n=>tr(n+' fixed','改对 '+n+' 格');
const lossText=n=>tr(n+(n===1?' new error':' new errors'),'被改错 '+n+' 格');
function scoreAt(n,kind=task) {
  if(!n)return kind==='sudoku'?tr('24 clues','24 个已知数'):tr('30 × 30 grid','30 × 30 迷宫');
  const count=kind==='sudoku'?81:605;
  const accuracy=(count-traceStats[kind][n].errors)/count*100;
  return accuracy.toFixed(2)+'%';
}
// Draws a board at full resolution, or, given a target canvas and a view, redraws only that window
// at the target's own resolution so the reel's magnifier renders text and lines without resampling.
function boardBuffer(n,graded=true,kind=task,target=null,view=null) {
  const t=trajectories[kind][n], palette=colors();
  const dim=kind==='sudoku'?9:30;
  const length=dim===9?1080:1200;
  const buffer=target||document.createElement('canvas');
  if(!target)buffer.width=buffer.height=length;
  const g=buffer.getContext('2d');
  const unit=length/dim;
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,buffer.width,buffer.height);
  if(view){const s=buffer.width/(view.crop*unit);g.setTransform(s,0,0,s,-view.x*unit*s,-view.y*unit*s)}
  g.textAlign='center';g.textBaseline='middle';
  if(kind==='sudoku'){
    const init=trajectories.sudoku[0],end=trajectories.sudoku.at(-1);
    const dark=isDark();
    for(let i=0;i<81;i++){
      const x=i%9*unit,y=Math.floor(i/9)*unit;
      const given=init[i]!=='0', ok=t[i]===end[i];
      g.fillStyle=given?palette.sky:t[i]==='0'||!graded?palette.bg:ok?palette.correct:palette.wrong;
      g.fillRect(x,y,unit,unit);
      if(t[i]!=='0'){
        g.font=(given?'670':'530')+' 78px Inter, sans-serif';
        g.fillStyle=given?palette.blue:!graded?palette.ink:ok?(dark?'#98f0d4':'#116951'):palette.coral;
        g.fillText(t[i],x+unit/2,y+unit/2+4);
      }
    }
    for(let j=0;j<=dim;j++){
      const thick=j%3===0;
      g.strokeStyle=thick?(dark?'#9aaeca':'#3b526b'):(dark?'#607588':'#a6b9cd');
      g.lineWidth=(j===dim||j===0)?17:(thick?8:3.1);
      g.beginPath();g.moveTo(j*unit,0);g.lineTo(j*unit,length);g.moveTo(0,j*unit);g.lineTo(length,j*unit);g.stroke();
    }
  }else{
    const map={'#':isDark()?'#7386a1':'#283e58','.':isDark()?'#172337':'#edf3fb','+':isDark()?'#41e3aa':'#18ae80',x:'#fc785a','-':'#ffca5c',S:'#3777ff',G:'#984ef4'};
    if(!graded){map.x=map['+']=palette.blue;map['-']=map['.']}
    for(let i=0;i<t.length;i++){
      const x=i%30*unit,y=Math.floor(i/30)*unit;
      g.fillStyle=map[t[i]];g.fillRect(x,y,unit,unit);
    }
    for(const l of ['S','G']){
      const idx=t.indexOf(l),x=(idx%30+.5)*unit,y=(Math.floor(idx/30)+.5)*unit;
      g.beginPath();g.arc(x,y,unit*.94,0,Math.PI*2);g.fillStyle=map[l];g.fill();
      g.lineWidth=6;g.strokeStyle='white';g.stroke();g.fillStyle='white';g.font='700 46px Inter,sans-serif';g.fillText(l,x,y+3);
    }
  }
  g.setTransform(1,0,0,1,0,0);
  return buffer;
}
function board(canvas,n,graded=true,kind=task) {
  const buffer=boardBuffer(n,graded,kind), length=buffer.width;
  const size=canvas.clientWidth||435;
  const px=Math.min(length,Math.round(size*(size<100?4:devicePixelRatio)));
  if(canvas.width!==px)canvas.width=canvas.height=px;
  const out=canvas.getContext('2d');
  out.imageSmoothingQuality='high';
  out.drawImage(buffer,0,0,px,px);
  canvas.setAttribute('aria-label',taskName(kind)+', '+stepName(n)+', '+scoreAt(n,kind));
}
function gallery(){
  const sudoku=task==='sudoku';
  $('#demo').dataset.kind=viewer.dataset.kind=task;
  $$('[data-task]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.task===task));
  const legend=sudoku?[['given','Given','已知'],['correct','Correct','正确'],['wrong','Incorrect','错误']]:
    [['wall','Wall','墙'],['correct','Correct','正确'],['wrong','Extra','多余'],['missed','Missed','遗漏']];
  $('#legend').innerHTML=$('#modal-legend').innerHTML=legend.map(([c,e,z])=>'<span><i class="'+c+'"></i>'+tr(e,z)+'</span>').join('');
  $('#frames').replaceChildren();
  steps[task].forEach((n,i)=>{
    if(i){
      const join=document.createElement('div');join.className='connector';
      join.innerHTML='<small>+'+(n-steps[task][i-1])+'</small>'+icon('ArrowRight');
      join.title=tr(n-steps[task][i-1]+' updates','经过 '+(n-steps[task][i-1])+' 次更新');
      $('#frames').append(join);
    }
    const el=document.createElement('button');
    el.className='frame'+(n===lastStep()?' final':'');
    const title=tr('View ','查看')+stepName(n);
    el.title=title;
    el.setAttribute('aria-label',title+' · '+scoreAt(n));
    el.innerHTML='<canvas></canvas><span class="zoom">'+icon('Maximize2')+'</span><span class="state">'+stepName(n)+(n===lastStep()?icon('Check'):'')+'</span><span class="percentage">'+scoreAt(n)+'</span>';
    el.onclick=()=>replay(n,false);
    $('#frames').append(el);
    board(el.querySelector('canvas'),n);
  });
  $('#caption').textContent=sudoku?
   tr('Qwen3-1.7B FOCUS first matches the reference grid at step 34. Percentages give cell accuracy at each step.',
   'Qwen3-1.7B FOCUS 在第 34 步首次与参考解完全一致。百分比为每一步的格子准确率。'):
   tr('Qwen3-1.7B FOCUS first matches the reference path at step 16. Cell accuracy excludes walls; this checkpoint differs from the one in the main results.',
   'Qwen3-1.7B FOCUS 在第 16 步首次与参考路径完全一致。格子准确率不计墙格；该检查点与主结果所用的不同。');
  document.dispatchEvent(new Event('gallerychange'));
}
$$('[data-task]').forEach(b=>b.onclick=()=>{ task=b.dataset.task;gallery() });
const zoomCanvas=document.createElement('canvas');
$('#large-board').append(zoomCanvas);
const zoomFX=cellFX($('#large-board'));
function pulseViewer(){
  if(current<2)return;
  const {fix,loss}=traceStats[task][current];
  zoomFX.play(task==='sudoku'?9:30,[...fix.map(i=>({i,color:FX_FIX})),...loss.map(i=>({i,color:FX_LOSS}))],{duration:520});
}
function updateViewer(){
  board(zoomCanvas,current);
  $('#viewer-title').textContent=taskName(task);
  $('#step').textContent=current?stepName(current)+' / '+lastStep():stepName(0);
  $('#score').textContent=(current?tr('Cell accuracy: ','格子准确率：'):'')+scoreAt(current);
  const {fix,loss,errors}=traceStats[task][current];
  $('#modal-changes').innerHTML=!current?tr('The backbone encodes this puzzle once.','骨干模型只对题目编码一次。'):
    current===1?tr('First prediction: '+errors+' errors','首次预测：错 '+errors+' 格'):
    '<span>'+fixText(fix.length)+'</span><span>'+lossText(loss.length)+'</span><strong>'+
      (errors?tr(errors+' left','还错 '+errors+' 格'):tr('Solved','解出'))+'</strong>';
  $('#seek').value=current;
  $('#seek').setAttribute('aria-valuetext',$('#step').textContent);
  $('#prev').disabled=current===0;
  $('#next').disabled=current===lastStep();
  const end=current===lastStep();
  buttonIcon($('#run'),playing?'Pause':end?'RotateCcw':'Play',playing?tr('Pause','暂停'):end?tr('Replay','重播'):tr('Play','播放'));
}
function stop(){
  clearTimeout(clock);playing=false;
}
function tick(){
  if(!playing)return;
  current++;
  if(current===lastStep())stop();
  else clock=setTimeout(tick,task==='sudoku'?520:640);
  updateViewer();pulseViewer();
}
function togglePlay(){
  if(playing)stop();
  else{
    if(current===lastStep())current=0;
    playing=true;clock=setTimeout(tick,550);
  }
  updateViewer();
}
function replay(n,autoplay){
  stop();current=n;
  $('#seek').max=lastStep();
  viewer.showModal();updateViewer();
  if(autoplay)togglePlay();
}
function jump(n){
  const next=Math.max(0,Math.min(lastStep(),n)),forward=next===current+1;
  stop();current=next;updateViewer();if(forward)pulseViewer();
}
$('#seek').oninput=e=>jump(Number(e.target.value));
$('#prev').onclick=()=>jump(current-1);
$('#next').onclick=()=>jump(current+1);
$('#run').onclick=togglePlay;
$('#playback').onclick=()=>replay(0,true);
$('#close').onclick=()=>viewer.close();
viewer.onclose=stop;
viewer.onclick=e=>{
  const r=viewer.getBoundingClientRect();
  if(e.target===viewer&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))viewer.close();
};
viewer.onkeydown=e=>{
  if(e.target.id!=='seek'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
    e.preventDefault();jump(current+(e.key==='ArrowRight'?1:-1));
  }
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){stop();updateViewer()}});

// Table 1. Direct, one-step, recurrent final-only and FOCUS, in that order.
const scores=[
 ['Qwen3-1.7B',[.5,.5,7.2,64.4],[0,0,86,91.1]],
 ['Qwen3-4B',[.5,.3,16.2,66],[.1,0,86.9,91.5]],
 ['Qwen3-8B',[.6,.7,14.8,64.7],[0,0,87.2,88.3]],
 ['Llama-3.2-3B-Instruct',[0,.4,12.3,61.9],[0,0,86.8,90.1]],
 ['Llama-3.1-8B-Instruct',[.3,.8,8,65.8],[0,0,79.8,87.7]]
];
// Each card counts from the recurrent final-only score up to the FOCUS score.
let scoresSeen=false;
function results(animate=false){
  const sud=bench==='sudoku', taskId=sud?1:2, still=reduced.matches||!animate;
  const waiting=!scoresSeen&&!reduced.matches;
  $$('[data-bench]').forEach(btn=>btn.setAttribute('aria-pressed',bench===btn.dataset.bench));
  const deck=$('#scoreboard');
  if(!deck.children.length)deck.innerHTML=scores.map(row=>'<article class="score-card"><i class="score-sheen" aria-hidden="true"></i><span class="model">'+row[0]+'</span><div class="score-main"><b class="score-num"></b><span class="unit">%</span></div><div class="score-from"><span></span><s></s></div><span class="score-gain"></span></article>').join('');
  Array.from(deck.children).forEach((card,i)=>{
    const base=scores[i][taskId][2], ours=scores[i][taskId][3];
    card.querySelector('.score-from span').textContent=tr('Final-only','只监督最终答案');
    card.querySelector('.score-from s').textContent=base.toFixed(1)+'%';
    const gain=card.querySelector('.score-gain');
    gain.textContent='+'+(ours-base).toFixed(1)+tr(' pp',' 个百分点');
    card.setAttribute('aria-label',scores[i][0]+': '+tr('recurrent final-only ','只监督最终答案 ')+base.toFixed(1)+'% → FOCUS '+ours.toFixed(1)+'%');
    countTo(card.querySelector('.score-num'),waiting&&still?base:ours,{from:base,duration:still?0:1500,decimals:1,delay:still?0:120+i*110});
    card.classList.toggle('waiting',waiting&&still);
    if(!still){
      card.animate([{transform:'translateY(10px) scale(.98)',opacity:.4},{transform:'none',opacity:1}],{duration:560,delay:i*110,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
      card.querySelector('.score-sheen').animate([{translate:'-120% 0'},{translate:'120% 0'}],{duration:1300,delay:200+i*110,easing:'cubic-bezier(.4,0,.2,1)'});
      gain.animate([{opacity:0,transform:'scale(.6)'},{opacity:1,transform:'scale(1.12)',offset:.6},{opacity:1,transform:'none'}],{duration:520,delay:1450+i*110,easing:'ease-out',fill:'backwards'});
    }
  });
  $('#chart-note').textContent=tr('Exact-solve accuracy on 1,000 held-out test instances with K = '+(sud?128:16)+' recurrent updates.','1,000 道留出测试题上的完整解题率，循环更新 K = '+(sud?128:16)+' 次。');
  $('#matrix').innerHTML=[1,2].map(k=>'<table><caption>'+taskName(k===1?'sudoku':'maze')+'</caption><thead><tr><th>'+tr('Backbone','骨干模型')+'</th><th>Direct LoRA SFT</th><th>One-step State-SFT</th><th>Recurrent final-only</th><th>FOCUS</th></tr></thead><tbody>'+scores.map(row=>'<tr><td>'+row[0]+'</td>'+row[k].map((v,j)=>'<td class="'+(j===3?'accent-value':'')+'">'+v.toFixed(1)+'%</td>').join('')+'</tr>').join('')+'</tbody></table>').join('');
}
$$('[data-bench]').forEach(b=>b.onclick=()=>{bench=b.dataset.bench;results(true)});
new IntersectionObserver((entries,watch)=>{
  if(entries.some(e=>e.isIntersecting)){watch.disconnect();scoresSeen=true;results(true)}
},{threshold:0,rootMargin:'0px 0px -10% 0px'}).observe($('#scoreboard'));
let copied;
$('#copy').onclick=async()=>{
  let ok=false;
  try{await navigator.clipboard.writeText($('#citation').textContent);ok=true}
  catch{
    const range=document.createRange();range.selectNodeContents($('#citation'));
    const sel=window.getSelection();sel.removeAllRanges();sel.addRange(range);
    try{ok=document.execCommand('copy')}catch{}
  }
  $('#copy').innerHTML=icon(ok?'Check':'Copy')+(ok?tr('Copied','已复制'):tr('Selected','已选中'));
  clearTimeout(copied);
  copied=setTimeout(()=>$('#copy').innerHTML=icon('Copy')+tr('Copy','复制'),2100);
};

function theme(){
  const label=isDark()?tr('Light mode','切换为浅色'):tr('Dark mode','切换为深色');
  buttonIcon($('#theme'),isDark()?'Sun':'Moon',label);
  $('meta[name=theme-color]').content=colors().bg;
  gallery();
}
// The new theme spreads from the toggle in a circle where view transitions are supported.
$('#theme').onclick=()=>{
  const flip=()=>{root.dataset.theme=isDark()?'light':'dark';save('theme',root.dataset.theme);theme()};
  if(!document.startViewTransition||reduced.matches){flip();return}
  const r=$('#theme').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const radius=Math.hypot(Math.max(x,innerWidth-x),Math.max(y,innerHeight-y));
  const change=document.startViewTransition(flip);
  change.ready.then(()=>root.animate({clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+radius+'px at '+x+'px '+y+'px)']},
    {duration:680,easing:'cubic-bezier(.4,0,.2,1)',pseudoElement:'::view-transition-new(root)'})).catch(()=>{});
};
function nav(open){
  $('#navigation').classList.toggle('open',open);
  $('#menu').setAttribute('aria-expanded',open);
  buttonIcon($('#menu'),open?'X':'Menu',tr('Menu','菜单'));
}
$('#menu').onclick=()=>nav(!$('#navigation').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.composedPath().includes($('#menu'))&&$('#navigation').classList.contains('open'))nav(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#navigation').classList.contains('open')){nav(false);$('#menu').focus()}});
function active(){
  const links=$$('nav a');
  let current=links[0];
  for(const link of links) if($(link.hash).getBoundingClientRect().top<=130)current=link;
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-10)current=links.at(-1);
  links.forEach(a=>{if(a===current)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
}
window.addEventListener('scroll',active,{passive:true});
function language(lang){
  root.lang=lang;
  textNodes.forEach(el=>el.innerHTML=el.dataset[lang]);
  for(const l of ['zh','en'])$('#'+l).setAttribute('aria-pressed',lang===l);
  buttonIcon($('#close'),'X',tr('Close','关闭'));
  buttonIcon($('#prev'),'SkipBack',tr('Previous step','上一步'));
  buttonIcon($('#next'),'SkipForward',tr('Next step','下一步'));
  $('#seek').setAttribute('aria-label',tr('Update step','更新步数'));
  $('#playback').setAttribute('aria-label',tr('Play trajectory','播放轨迹'));
  $('#playback').title=tr('Play trajectory','播放轨迹');
  theme();results();nav(false);active();
}
for(const l of ['zh','en'])$('#'+l).onclick=()=>{save('lang',l);language(l)};
let initial='en';
try{if(localStorage.getItem('focus-lang')==='zh')initial='zh'}catch{}
language(initial);
document.fonts.ready.then(gallery);
let resizeTimer;
window.addEventListener('resize',()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(()=>{gallery();if(viewer.open)updateViewer()},140);
});
