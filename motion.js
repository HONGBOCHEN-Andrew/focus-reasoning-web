// Page-wide motion: the masthead field, scroll reveals, counters and small interface flourishes.
// Decorative layers pause off-screen and every effect falls back to its final state.
(() => {
  const still=()=>reduced.matches;
  const css=name=>getComputedStyle(root).getPropertyValue('--'+name).trim();
  const rgb=hex=>{const m=/^#([0-9a-f]{6})$/i.exec(hex);const n=m?parseInt(m[1],16):0x888888;return [n>>16&255,n>>8&255,n&255]};
  const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
  const hash=(a,b,s=0)=>{const x=Math.sin(a*127.1+b*311.7+s*74.7)*43758.5453;return x-Math.floor(x)};
  const fold=innerHeight;
  // Mark an element whose intro has not played yet. Elements already on screen are left alone.
  const pending=el=>!!el&&!still()&&el.getBoundingClientRect().top>fold*.92&&(el.classList.add('pending'),true);
  const onView=(el,fn,options={threshold:.3})=>{
    if(!el)return;
    new IntersectionObserver((entries,watch)=>{if(entries.some(e=>e.isIntersecting)){watch.disconnect();fn()}},options).observe(el);
  };

  /* 1. A repair field behind the masthead: wrong guesses ahead of a sweeping frontier, repairs behind it. */
  const mast=$('.masthead'), field=$('#hero-field');
  let cells=[], fw=0, fh=0, unit=28, lines=null, tint={}, frame=0, last=0, fieldOn=true;
  function shades(){
    const make=hex=>{const [r,g,b]=rgb(hex);return Array.from({length:21},(_,k)=>'rgba('+r+','+g+','+b+','+(k/20).toFixed(2)+')')};
    tint={coral:make(css('coral')),green:make(css('green')),gold:make(css('gold')),blue:make(css('blue')),ink:make(css('ink'))};
    dim=isDark()?.56:1;
  }
  let dim=1;
  const shade=(c,a)=>tint[c][Math.max(0,Math.min(20,Math.round(a*dim*20)))];
  function sizeField(){
    if(!field)return;
    fw=mast.clientWidth;fh=mast.clientHeight;
    const dpr=Math.min(2,devicePixelRatio||1);
    field.width=Math.round(fw*dpr);field.height=Math.round(fh*dpr);
    unit=fw<640?22:29;
    const cols=Math.ceil(fw/unit)+1, rows=Math.ceil(fh/unit)+1;
    const ox=(fw-cols*unit)/2, oy=(fh-rows*unit)/2;
    cells=[];
    lines=document.createElement('canvas');lines.width=field.width;lines.height=field.height;
    const lg=lines.getContext('2d');lg.scale(dpr,dpr);
    const [lr,lgc,lb]=rgb(css('ink'));
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const x=ox+c*unit,y=oy+r*unit;
      const nx=(x+unit/2-fw/2)/(fw*(fw<640?.62:.4)), ny=(y+unit/2-fh/2)/(fh*.66);
      const w=smooth(.72,1.3,Math.hypot(nx,ny))*smooth(-unit,unit*2,y)*smooth(fh+unit,fh-unit*2,y);
      if(w<.03)continue;
      const n=hash(r,c);
      cells.push({x,y,w,given:n<.15,wrong:n>.38,digit:1+Math.floor(hash(r,c,1)*9),fixd:1+Math.floor(hash(r,c,2)*9),seed:hash(r,c,3),u:x+y*.5});
      const lineA=isDark()?.05:.07;
      lg.strokeStyle='rgba('+lr+','+lgc+','+lb+','+(w*lineA).toFixed(3)+')';
      lg.lineWidth=1;lg.strokeRect(x+.5,y+.5,unit,unit);
      if(c%3===0||r%3===0){
        lg.strokeStyle='rgba('+lr+','+lgc+','+lb+','+(w*lineA).toFixed(3)+')';lg.lineWidth=1.6;
        lg.beginPath();
        if(c%3===0){lg.moveTo(x,y);lg.lineTo(x,y+unit)}
        if(r%3===0){lg.moveTo(x,y);lg.lineTo(x+unit,y)}
        lg.stroke();
      }
    }
  }
  function drawField(now){
    const g=field.getContext('2d'), dpr=field.width/(fw||1);
    g.setTransform(dpr,0,0,dpr,0,0);
    g.clearRect(0,0,fw,fh);
    if(lines)g.drawImage(lines,0,0,fw,fh);
    const L=fw*1.15+fh*.5+unit*8, f=(now*.085)%L - unit*4;
    g.textAlign='center';g.textBaseline='middle';
    g.font=Math.round(unit*.62)+'px "Instrument Serif", Georgia, serif';
    const inset=2.5;
    for(const c of cells){
      const cx=c.x+unit/2, cy=c.y+unit/2+1;
      if(c.given){
        g.fillStyle=shade('ink',.045*c.w);g.fillRect(c.x+inset,c.y+inset,unit-inset*2,unit-inset*2);
        g.fillStyle=shade('ink',.4*c.w);g.fillText(c.digit,cx,cy);
        continue;
      }
      const p=(((f-c.u)%L)+L)%L/L;
      if(p<.04){
        const k=1-p/.04;
        g.fillStyle=shade('gold',(.12+.2*k)*c.w);g.fillRect(c.x+inset,c.y+inset,unit-inset*2,unit-inset*2);
        g.fillStyle=shade('gold',.8*c.w);
        g.fillText(k>.5?1+Math.floor((now/70+c.seed*9)%9):c.fixd,cx,cy);
      }else if(p<.42){
        const k=1-(p-.04)/.38;
        g.fillStyle=shade('gold',.5*k*k*c.w);g.fillText(c.fixd,cx,cy);
      }else if(p>.7&&c.wrong){
        const k=(p-.7)/.3;
        g.fillStyle=shade('ink',.24*k*c.w);
        g.fillText(1+Math.floor((c.digit+now/(900+c.seed*700))%9),cx,cy);
      }
    }
  }
  function loop(now){
    frame=0;
    if(!fieldOn||document.hidden||still())return;
    if(now-last>32){last=now;drawField(now)}
    frame=requestAnimationFrame(loop);
  }
  function wake(){
    if(!field)return;
    if(still()){drawField(9000);return}
    if(!frame)frame=requestAnimationFrame(loop);
  }
  if(field){
    shades();sizeField();wake();
    new IntersectionObserver(([e])=>{fieldOn=e.isIntersecting;wake()}).observe(mast);
    new ResizeObserver(()=>{sizeField();drawField(still()?9000:performance.now())}).observe(mast);
    new MutationObserver(()=>{shades();sizeField();if(still())drawField(9000)}).observe(root,{attributes:true,attributeFilter:['data-theme']});
    document.addEventListener('visibilitychange',wake);
    reduced.addEventListener('change',wake);
  }

  /* 2. Autofocus: the viewfinder hunts, contracts onto the wordmark and locks on the frontier. */
  const wordmark=$('.wordmark'), finder=$('.viewfinder'), lettermark=$('.lettermark');
  if(wordmark&&!still()){
    const hunt={duration:1450,delay:150,easing:'cubic-bezier(.33,.6,.2,1)',fill:'backwards'};
    lettermark.animate([
      {filter:'blur(18px)',opacity:.15,transform:'scale(1.045)'},
      {filter:'blur(1.5px)',opacity:1,transform:'scale(.992)',offset:.42},
      {filter:'blur(6px)',transform:'scale(1.006)',offset:.6},
      {filter:'blur(0px)',opacity:1,transform:'none'}],hunt);
    finder.animate([
      {transform:'scale(1.32)',opacity:0},
      {opacity:1,offset:.2},
      {transform:'scale(.955)',offset:.48},
      {transform:'scale(1.018)',offset:.7},
      {transform:'none',opacity:1}],hunt);
    setTimeout(()=>wordmark.classList.add('locked'),1500);
  }else wordmark?.classList.add('locked');

  /* 3. Headline findings count up. */
  $$('.findings strong').forEach(strong=>{
    const node=strong.firstChild;
    if(!node||node.nodeType!==3)return;
    const raw=node.textContent, value=parseFloat(raw.replace(/[^\d.]/g,'')), plus=raw.trim().startsWith('+');
    const places=(raw.split('.')[1]||'').replace(/\D/g,'').length;
    if(pending(strong))node.textContent=(plus?'+':'')+(0).toFixed(places)+' ';
    onView(strong,()=>{
      strong.classList.remove('pending');
      if(still())return;
      const t0=performance.now();
      const run=now=>{const p=Math.min(1,(now-t0)/1300);node.textContent=(plus?'+':'')+(value*ease.out(p)).toFixed(places)+' ';if(p<1)requestAnimationFrame(run)};
      requestAnimationFrame(run);
    });
  });

  /* 4. Chapter numbers roll like an odometer. */
  $$('.chapter>span').forEach(span=>{
    const digits=span.textContent.trim();
    span.setAttribute('aria-hidden','true');
    span.classList.add('roll');
    span.innerHTML=[...digits].map(d=>'<span class="digit" style="--d:'+d+'"><i>'+'01234567890123456789'.split('').join('<br>')+'</i></span>').join('');
    onView(span,()=>span.classList.add('rolled'),{threshold:.6});
  });

  /* 5. Scroll reveals. Only elements below the fold start hidden, so nothing flashes on load. */
  const groups=['.chapter','.training-intro','.phase-line','.energy-label','#frontier','.frontier-key','.training-story','.training-source',
    '#demo .demo-tools','#demo figcaption','.rethink-head','.rethink-deck','.flow','.moments','.comparison>*','.rethink-controls',
    '.reading.intro>*','#results .reading>p','.results-tools','#chart-note','#results details','#analysis .reading>p','.vs-card',
    '#challenge .examples-head','.trial>*','.trial-foot','.findings>a','.citation-head>div:last-child'];
  const reveal=new IntersectionObserver(entries=>{
    for(const e of entries){
      if(!e.isIntersecting)continue;
      reveal.unobserve(e.target);
      const el=e.target;
      el.classList.add('in');
      const done=()=>{el.classList.remove('reveal','in');el.style.removeProperty('--delay')};
      setTimeout(done,1300+(parseFloat(el.style.getPropertyValue('--delay'))||0));
    }
  },{rootMargin:'0px 0px -8% 0px'});
  if(!still()){
    groups.forEach(sel=>$$(sel).forEach(el=>{
      if(el.getBoundingClientRect().top<fold)return;
      const siblings=Array.from(el.parentElement.children).filter(s=>s.matches(sel));
      el.style.setProperty('--delay',Math.min(5,siblings.indexOf(el))*80+'ms');
      el.classList.add('reveal');
      reveal.observe(el);
    }));
  }

  /* 6. Inference frames: accuracy counts up when the strip arrives. */
  pending($('#frames'));
  onView($('#frames'),()=>{
    $('#frames').classList.remove('pending');
    if(still())return;
    $$('#frames .frame').forEach((frame,i)=>{
      frame.animate([{opacity:0,transform:'translateY(18px) scale(.94)'},{opacity:1,transform:'none'}],{duration:620,delay:i*120,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'});
      const pct=frame.querySelector('.percentage'), m=/([\d.]+)%/.exec(pct.textContent);
      if(m)countTo(pct,parseFloat(m[1]),{from:0,duration:1100,decimals:2,suffix:'%',delay:i*120+200});
    });
    $$('#frames .connector').forEach((c,i)=>c.animate([{opacity:0,transform:'translateX(-8px)'},{opacity:1,transform:'none'}],{duration:420,delay:i*120+260,fill:'backwards'}));
  },{threshold:.05,rootMargin:'0px 0px -6% 0px'});

  /* 7. Navigation pill and reading progress. */
  const nav=$('#navigation'), pill=document.createElement('i');
  pill.className='nav-pill';pill.setAttribute('aria-hidden','true');nav.prepend(pill);
  function placePill(){
    const link=nav.querySelector('a[aria-current]');
    if(!link||nav.classList.contains('open')||!link.offsetWidth){pill.style.opacity=0;return}
    Object.assign(pill.style,{opacity:1,width:link.offsetWidth+'px',height:link.offsetHeight+'px',transform:'translate('+link.offsetLeft+'px,'+link.offsetTop+'px)'});
  }
  new MutationObserver(placePill).observe(nav,{subtree:true,attributes:true,attributeFilter:['aria-current','class']});
  addEventListener('resize',placePill);document.fonts.ready.then(placePill);placePill();
  const bar=$('#read-progress');
  let ticking=false;
  addEventListener('scroll',()=>{
    if(ticking)return;ticking=true;
    requestAnimationFrame(()=>{
      ticking=false;
      const max=document.documentElement.scrollHeight-innerHeight;
      bar.style.transform='scaleX('+(max>0?scrollY/max:0)+')';
    });
  },{passive:true});

  /* 8. Pointer spotlight on cards. */
  document.addEventListener('pointermove',e=>{
    const card=e.target.closest?.('.findings>a,.score-card,.vs-card,.practice-card');
    if(!card)return;
    const r=card.getBoundingClientRect();
    card.style.setProperty('--mx',(e.clientX-r.left)+'px');
    card.style.setProperty('--my',(e.clientY-r.top)+'px');
  },{passive:true});

  /* 9. BibTeX lines arrive in sequence. Copy still reads the plain text. */
  const cite=$('#citation');
  if(cite){
    cite.innerHTML=cite.textContent.split('\n').map((line,i,all)=>'<span class="ln" style="--i:'+i+'">'+line.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c])+(i<all.length-1?'\n':'')+'</span>').join('');
    pending(cite);
    onView(cite,()=>{cite.classList.remove('pending');if(!still())cite.classList.add('typed')},{threshold:.2});
  }

  /* 10. Random versus FOCUS: the baseline lands, an arrow draws, then FOCUS climbs past it. */
  $$('.vs-card').forEach((card,k)=>{
    const from=parseFloat(card.dataset.from), to=parseFloat(card.dataset.to);
    if(pending(card)){card.querySelector('.random b').textContent='0.0%';card.querySelector('.focus b').textContent=from.toFixed(1)+'%'}
    onView(card,()=>{
      card.classList.remove('pending');
      if(still())return;
      const d=k*180;
      countTo(card.querySelector('.random b'),from,{from:0,duration:900,decimals:1,suffix:'%',delay:d});
      card.querySelector('.vs-arrow')?.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:520,delay:d+850,easing:'ease-out',fill:'backwards'});
      countTo(card.querySelector('.focus b'),to,{from:from,duration:1000,decimals:1,suffix:'%',delay:d+1250});
      card.querySelector('.focus').animate([{opacity:.25},{opacity:1}],{duration:500,delay:d+1150,fill:'backwards'});
      card.querySelector('.vs-gain').animate([{opacity:0,transform:'scale(.5) translateY(6px)'},{opacity:1,transform:'scale(1.15)',offset:.6},{opacity:1,transform:'none'}],{duration:600,delay:d+2200,easing:'ease-out',fill:'backwards'});
    },{threshold:.45});
  });

  /* 11. Practice figure: one cell fixed at once, one fixed at the target pace, one that never settles. */
  const practice=$$('.practice .mini');
  if(practice.length){
    const plans={
      easy:   [3,7,7,7,7,7,7,7],
      frontier:[3,9,4,7,7,7,7,7],
      hard:   [3,9,1,4,2,8,6,1]
    };
    const right=7;
    practice.forEach(mini=>{
      const around=[[5,'g'],[0,'ok',2],[1,'g'],[0,'ok',6],[0,'c'],[0,'ok',4],[8,'g'],[0,'ok',9],[3,'g']];
      mini.innerHTML='<div class="mini-grid">'+around.map(([d,k,x])=>k==='c'?'<b class="target"></b>':'<i class="'+k+'">'+(d||x)+'</i>').join('')+'</div><div class="ticks">'+'<i></i>'.repeat(8)+'</div>';
    });
    let t=0, timer=0, live=false;
    function paint(animate){
      practice.forEach(mini=>{
        const plan=plans[mini.dataset.mode], v=plan[t], cell=mini.querySelector('.target');
        const changed=cell.textContent!==String(v);
        cell.textContent=v;
        cell.className='target '+(v===right?'ok':'bad');
        mini.querySelectorAll('.ticks i').forEach((tk,i)=>tk.className=i>t?'':plan[i]===right?'ok':'bad');
        if(animate&&changed&&!still())cell.animate([{transform:'rotateX(90deg)',opacity:.2},{transform:'none',opacity:1}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'});
      });
    }
    function run(){
      clearTimeout(timer);
      if(!live||document.hidden||still()){t=7;paint(false);return}
      paint(true);
      timer=setTimeout(()=>{t=(t+1)%8;run()},t===7?2200:760);
    }
    t=0;paint(false);
    new IntersectionObserver(([e])=>{live=e.isIntersecting;run()},{threshold:.4}).observe($('.practice'));
    document.addEventListener('visibilitychange',run);
  }

  /* 12. Masthead buttons: a soft ripple from the pointer. */
  document.addEventListener('pointerdown',e=>{
    const btn=e.target.closest?.('.btn,.switch button,#film-play,#play-steps,#train-play');
    if(!btn||still())return;
    const r=btn.getBoundingClientRect(), dot=document.createElement('i');
    dot.className='ripple';dot.setAttribute('aria-hidden','true');
    const size=Math.max(r.width,r.height)*2.2;
    Object.assign(dot.style,{width:size+'px',height:size+'px',left:(e.clientX-r.left-size/2)+'px',top:(e.clientY-r.top-size/2)+'px'});
    btn.append(dot);
    dot.animate([{transform:'scale(0)',opacity:.35},{transform:'scale(1)',opacity:0}],{duration:620,easing:'ease-out'}).onfinish=()=>dot.remove();
  });
})();
