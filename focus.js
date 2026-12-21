// Fixed-checkpoint probes, not training runs. Only aggregate energies are bundled.
// Maze Test1000 (row 923) and Sudoku (row 14); all listed starts were eligible.
(() => {
  const traces={
    maze:{h:4,t:[0,2,4,6,8,10,12],
      before:[.8699757,.5837212,.5480143,.7025462,.7739199,.7141695,.7188772],
      after:[.5480143,.7025462,.7739199,.7141695,.7188772,.6679093,.6620269]},
    sudoku:{h:8,t:[0,2,4,8,12,16,24,32,48,64,80,96,112],
      before:[2.7873173,1.6621356,1.5597152,1.9149293,1.7381456,1.5563906,1.540215,1.4939702,1.4456029,1.4177108,1.4533771,1.4986182,1.4910678],
      after:[1.9149293,1.6664598,1.7381456,1.5563906,1.5924834,1.540215,1.4939702,1.4693468,1.4293857,1.4323955,1.48242,1.4974452,1.4779073]}
  };
  const host=$('#frontier'), strip=$('#state-strip'), svg=$('#frontier-svg');
  const head=$('#solver-head'), lens=$('#frontier-lens');
  const story=$('#selection-story'), flow=$('#training-steps'), panel=$('.training-story');
  const phases=$$('[data-phase]'), factors=$$('[data-factor]');
  const pct=v=>(v*100).toFixed(1)+'%';
  const label=t=>tr('Step '+t,'第 '+t+' 步');
  const start=[0,3700,8900], duration=15900;
  const kinds={above:['Faster than target','快于目标'],below:['Slower than target','慢于目标'],rise:['Energy rises','能量上升'],winner:['Selected','选中']};
  let kind='maze', factor=.985, chosen, goal, states, tiles=[], geo=[], active=-1, inspect=-1, taught=-1;
  let elapsed=0, lastTime=0, raf, running=!reduced.matches, visible=false, motions=[], stopAt=null;
  const trace=()=>traces[kind];

  function score(){
    const {t,h,before,after}=trace();
    goal=1-factor**h;
    states=t.map((time,i)=>{
      const ratio=(after[i]+.05)/(before[i]+.05);
      const progress=1-ratio;
      return {time,progress,defect:Math.log(ratio)-h*Math.log(factor),kind:progress<0?'rise':progress>=goal?'above':'below'};
    });
    chosen=states.reduce((best,s,i)=>Math.abs(s.defect)<Math.abs(states[best].defect)?i:best,0);
  }

  function rebuild(){
    score();
    strip.dataset.size=states.length;
    tiles=states.map((s,i)=>{
      const btn=document.createElement('button');
      btn.className='candidate';
      btn.innerHTML='<span class="orb"><i class="burst"></i><i class="halo"></i><i class="core"></i></span><span class="stage-name"></span><strong><span class="arrow"></span><span class="num"></span></strong><small class="tag"></small>';
      btn.onclick=()=>{inspect=i;go(1,false)};
      return btn;
    });
    strip.replaceChildren(...tiles);
    svg.replaceChildren();
    flow.classList.toggle('eight',trace().h===8);
    flow.innerHTML=Array.from({length:trace().h},()=>'<span>'+icon('Check')+'<b></b></span>').join('');
    refresh();
    layout();
  }

  // The track, probe arcs and lens are measured from the rendered tiles.
  function layout(){
    const box=host.getBoundingClientRect();
    if(!box.width||!tiles.length)return;
    geo=tiles.map(tile=>{
      const r=tile.querySelector('.orb').getBoundingClientRect(), c=tile.getBoundingClientRect();
      return {x:r.left+r.width/2-box.left,y:r.top+r.height/2-box.top,r:r.width/2,left:c.left-box.left,top:c.top-box.top,w:c.width,h:c.height};
    });
    const y=geo[0].y, col=geo[0].w, lift=Math.min(46,Math.max(24,col*.46));
    svg.setAttribute('viewBox','0 0 '+box.width+' '+box.height);
    const arc=g=>{
      const x2=g.x+col*.66;
      return ['M'+(g.x+g.r*.55)+' '+(g.y-g.r*.85)+' Q'+((g.x+x2)/2)+' '+(g.y-g.r-lift)+' '+x2+' '+(y-2),x2];
    };
    if(svg.querySelectorAll('.probe').length!==geo.length){
      svg.innerHTML='<path class="track"/><path class="track-lit" pathLength="1"/>'+
        geo.map((g,i)=>'<path class="probe" pathLength="1" data-i="'+i+'"/><circle class="probe-end" r="2.8" data-i="'+i+'"/>').join('');
    }
    svg.querySelector('.track').setAttribute('d','M'+(geo[0].x-col*.42)+' '+y+'H'+(geo.at(-1).x+col*.7));
    svg.querySelector('.track-lit').setAttribute('d','M'+geo[0].x+' '+y+'H'+geo.at(-1).x);
    geo.forEach((g,i)=>{
      const [d,x2]=arc(g);
      svg.querySelector('.probe[data-i="'+i+'"]').setAttribute('d',d);
      const end=svg.querySelector('.probe-end[data-i="'+i+'"]');
      end.setAttribute('cx',x2);end.setAttribute('cy',y-1.5);
    });
    paintProbes();
    placeLens();
  }
  function paintProbes(){
    $$('#frontier-svg [data-i]').forEach(el=>{
      const i=+el.dataset.i;
      el.classList.remove('above','below','rise','winner');
      el.classList.add(states[i].kind);
      el.classList.toggle('winner',active>0&&i===chosen);
    });
  }
  function placeLens(){
    const g=geo[chosen];
    if(!g)return;
    Object.assign(lens.style,{left:g.left+g.w*.06+'px',top:g.top-8+'px',width:g.w*.88+'px',height:g.h+10+'px'});
  }

  function controls(){
    buttonIcon($('#train-play'),running?'Pause':'Play',running?tr('Pause training animation','暂停训练动画'):tr('Play training animation','播放训练动画'));
    buttonIcon($('#train-reset'),'RotateCcw',tr('Restart FOCUS animation','重新播放 FOCUS 动画'));
    $$('[data-case]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.case===kind));
    factors.forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.factor)===factor));
  }
  function explain(phase){
    const {h,before,after}=trace();
    const win=states[chosen],w=win.time;
    const fastest=states.reduce((best,s)=>s.progress>best.progress?s:best);
    const other=inspect>=0&&inspect!==chosen?states[inspect]:fastest;
    $('#other-state').textContent=other===fastest?tr('Fastest','最快')+' · '+label(other.time):label(other.time);
    $('#best-state').textContent='FOCUS · '+label(w);
    $$('#match-flow strong').forEach((n,i)=>n.textContent=pct([other.progress,goal,win.progress][i]));
    let title,note;
    if(inspect>=0){
      const s=states[inspect];
      const info=before[inspect].toFixed(3)+' → '+after[inspect].toFixed(3);
      title=label(s.time)+tr(' · Energy ',' · 能量 ')+info;
      note=tr('Distance to the target |D| = ','与目标的偏差 |D| = ')+Math.abs(s.defect).toFixed(4)+
        (inspect===chosen?tr('. Closest to the target.','。最接近目标。'):
        tr('. '+label(w)+' is closer at ', '，'+label(w)+' 的偏差更小，为 ')+Math.abs(win.defect).toFixed(4)+tr('.','。'));
    }else if(phase===0){
      title=tr('Save the answer and memory','保存答案和记忆');
      note=tr('A gradient-free rollout of the current solver records '+states.length+' states. From each, the solver runs '+h+' further updates and the energy change is measured.',
        '当前模型先做一次不计梯度的试解，沿途记录 '+states.length+' 个状态；再从每个状态出发运行 '+h+' 步，测量能量变化。');
    }else if(phase===1){
      title=tr('FOCUS selects step '+w,'FOCUS 选中第 '+w+' 步');
      const change=win.progress>=0?tr('drops by ','下降 '):tr('rises by ','上升 ');
      note=tr('Step '+fastest.time+' shows the largest reduction. At step '+w+', energy '+change+pct(Math.abs(win.progress))+', the smallest log-ratio deviation from the target, so this state is selected.',
        '第 '+fastest.time+' 步降幅最大；第 '+w+' 步的能量'+change+pct(Math.abs(win.progress))+'，与目标的对数偏差最小，因此被选中。');
    }else{
      title=tr('Resume from step '+w,'从第 '+w+' 步继续训练');
      note=tr('Training resumes from the restored answer and memory, with supervision at every update from step '+(w+1)+' to '+(w+h)+'.',
        '从恢复的答案与记忆继续训练，第 '+(w+1)+' 至第 '+(w+h)+' 步的每一步都有监督。');
    }
    story.innerHTML='<strong>'+title+'</strong>'+note;
  }

  function refresh(){
    controls();
    $('#trace-task').textContent=taskName(kind);
    $('#rollout-flow div:first-child svg').outerHTML=icon(kind==='maze'?'Route':'Grid3x3');
    $('#train-target').textContent=tr('Target ρ','目标 ρ');
    $('#energy-title').textContent=tr('Energy change over the next '+trace().h+' updates, from each saved state','从每个保存状态出发，之后 '+trace().h+' 步的能量变化');
    $('#energy-goal').innerHTML='<i></i>'+tr('Target drop ','目标降幅 ')+'<b>'+pct(goal)+'</b>';
    $('#frontier-key').innerHTML=Object.entries(kinds).map(([k,[en,zh]])=>'<span><i class="'+k+'"></i>'+tr(en,zh)+'</span>').join('');
    const w=states[chosen].time;
    $('#restore-title').textContent=tr('Restore step '+w,'恢复第 '+w+' 步');
    Array.from(flow.children).forEach((el,i)=>el.querySelector('b').textContent=w+i+1);
    tiles.forEach((b,i)=>{
      const s=states[i], d=Math.abs(s.defect).toFixed(4);
      b.classList.remove('above','below','rise');
      b.classList.add(s.kind);
      b.classList.toggle('winner',active>0&&i===chosen);
      b.querySelector('.stage-name').textContent=s.time;
      b.querySelector('.arrow').textContent=s.progress<0?'↑':'↓';
      const num=b.querySelector('.num');
      num.textContent=pct(Math.abs(s.progress));num.dataset.value=Math.abs(s.progress)*100;
      b.querySelector('.tag').textContent=i===chosen?tr('Closest','最接近'):tr(...kinds[s.kind]);
      b.title=tr('Inspect step ','查看第 ')+s.time+tr(' · |D| = ',' 步 · |D| = ')+d;
      b.setAttribute('aria-label',label(s.time)+' · '+(s.progress<0?tr('energy rises ','能量上升 '):tr('energy drops ','能量下降 '))+pct(Math.abs(s.progress))+' · |D| = '+d);
      b.setAttribute('aria-pressed',inspect===i);
    });
    if(geo.length){paintProbes();placeLens()}
    explain(active);
  }

  function cancelMotions(){
    motions.forEach(a=>a.cancel());
    motions=[];
  }
  function move(el,keyframes,ms,delay=0,options={}){
    if(reduced.matches||!el)return;
    const a=el.animate(keyframes,{duration:ms,delay,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards',...options});
    motions.push(a);
    return a;
  }
  function enter(phase,animate){
    cancelMotions();
    active=phase;
    panel.dataset.phase=host.dataset.phase=phase;
    phases.forEach((b,i)=>b.setAttribute('aria-pressed',i===phase));
    tiles.forEach((b,i)=>{
      b.classList.toggle('winner',phase!==0&&i===chosen);
      b.setAttribute('aria-pressed',inspect===i);
    });
    paintProbes();
    taught=-1;
    explain(phase);
    if(!animate||inspect!==-1||reduced.matches)return;
    move(story,[{opacity:0,translate:'0 8px',filter:'blur(3px)'},{opacity:1,translate:'0',filter:'blur(0)'}],480);
    const n=tiles.length;
    if(phase===0){
      const span=2300, dt=span/n;
      Array.from($('#rollout-flow').children).forEach((node,i)=>{
        move(node,[{opacity:0,translate:'-10px 0'},{opacity:1,translate:'0'}],480,145*i);
      });
      move($('#rollout-flow div:last-child svg'),[{rotate:'0deg'},{rotate:'-360deg'}],1680,580);
      // The solver walks its trajectory and leaves a saved state at each checkpoint.
      if(geo.length){
        const path=geo.map((g,i)=>({transform:'translate('+g.x+'px,'+g.y+'px)',offset:n>1?i/(n-1):0}));
        move(head,path,span,0,{easing:'linear',fill:'none'});
        move(head,[{opacity:0},{opacity:1,offset:.05},{opacity:1,offset:.93},{opacity:0}],span+250,0,{easing:'linear',fill:'none'});
        move(svg.querySelector('.track-lit'),[{strokeDashoffset:1},{strokeDashoffset:0}],span,0,{easing:'linear'});
      }
      tiles.forEach((tile,i)=>{
        const at=i*dt;
        move(tile.querySelector('.orb'),[{scale:0,opacity:0},{scale:1.3,opacity:1,offset:.55},{scale:1,opacity:1}],560,at);
        move(tile.querySelector('.stage-name'),[{opacity:0,translate:'0 -5px'},{opacity:1,translate:'0'}],380,at+60);
        move(svg.querySelector('.probe[data-i="'+i+'"]'),[{strokeDashoffset:1},{strokeDashoffset:0}],680,at+240,{easing:'cubic-bezier(.55,0,.3,1)'});
        move(svg.querySelector('.probe-end[data-i="'+i+'"]'),[{opacity:0,scale:0},{opacity:1,scale:1.9,offset:.55},{opacity:1,scale:1}],400,at+880);
        move(tile.querySelector('strong'),[{opacity:0,translate:'0 7px'},{opacity:1,translate:'0'}],420,at+880);
        countTo(tile.querySelector('.num'),Math.abs(states[i].progress)*100,{from:0,duration:620,decimals:1,suffix:'%',delay:at+880});
      });
    }else if(phase===1){
      $$('#match-flow strong').forEach((el,i)=>{
        move(el,[{opacity:.3,translate:'0 7px'},{scale:'1.1',offset:.65},{opacity:1,scale:'1',translate:'0'}],580,[140,680,2060][i]);
      });
      move($('#match-flow>div:nth-child(2)'),[{opacity:.3},{opacity:1}],420,560);
      // Compare each candidate in trajectory order, then lock onto the minimum absolute defect.
      const sweep=2400, blue=colors().blue;
      tiles.forEach((tile,i)=>{
        const at=.8*sweep*i/Math.max(1,n-1);
        move(tile.querySelector('.orb'),[{scale:1},{scale:1.4},{scale:1}],440,at,{fill:'none'});
        move(tile.querySelector('strong'),[{scale:1},{scale:1.14,color:blue},{scale:1}],440,at,{fill:'none'});
        if(i!==chosen)move(tile,[{opacity:1},{opacity:1,offset:.84},{opacity:.52}],sweep,0,{easing:'linear'});
      });
      if(geo.length){
        const g0=geo[chosen];
        const frames=geo.map((g,i)=>({translate:(g.left-g0.left)+'px 0px',offset:.8*i/Math.max(1,n-1)}));
        frames.push({translate:'0px 0px',scale:'1.08',offset:.9},{translate:'0px 0px',scale:'1'});
        move(lens,frames,sweep,0,{easing:'linear'});
        move(lens,[{opacity:0},{opacity:1,offset:.06},{opacity:1}],sweep,0,{easing:'linear'});
      }
      const win=tiles[chosen];
      move(win.querySelector('.burst'),[{scale:.6,opacity:.9},{scale:3.4,opacity:0}],950,sweep*.88,{fill:'none',easing:'cubic-bezier(.1,.6,.3,1)'});
      move(win.querySelector('.burst'),[{scale:.6,opacity:.7},{scale:2.4,opacity:0}],800,sweep*.88+260,{fill:'none',easing:'cubic-bezier(.1,.6,.3,1)'});
      move(win.querySelector('.tag'),[{opacity:0,translate:'0 -5px'},{opacity:1,translate:'0'}],420,sweep*.9);
      move(svg.querySelector('.probe[data-i="'+chosen+'"]'),[{strokeWidth:1.7},{strokeWidth:4,offset:.4},{strokeWidth:2.4}],700,sweep*.86);
      move($('#energy-goal'),[{scale:1},{scale:1.09},{scale:1}],560,sweep*.86,{fill:'none'});
    }else{
      const orb=tiles[chosen].querySelector('.orb'), source=orb.getBoundingClientRect();
      $$('.state-origin span').forEach((el,i)=>{
        const dest=el.getBoundingClientRect();
        const dx=source.left+source.width/2-dest.left-dest.width/2;
        const dy=source.top+source.height/2-dest.top-dest.height/2;
        move(el,[{translate:dx+'px '+dy+'px',scale:'.35',opacity:0},{opacity:1,offset:.25},{translate:'0',scale:'1'}],980,i*170,{easing:'cubic-bezier(.5,0,.2,1)'});
      });
      move(orb,[{translate:'0 0'},{translate:'0 -10px',offset:.35},{translate:'0 0'}],760,0,{fill:'none',easing:'cubic-bezier(.3,1.5,.5,1)'});
      move($('#replay-flow>svg'),[{translate:'0',opacity:.25},{translate:'6px',opacity:1},{translate:'0'}],460,900);
    }
  }
  function paint(animate=true){
    const phase=elapsed<start[1]?0:elapsed<start[2]?1:2;
    if(phase!==active)enter(phase,animate);
    $('#train-meter i').style.transform='scaleX('+elapsed/duration+')';
    const h=trace().h;
    const count=phase===2?Math.max(0,Math.min(h,Math.floor((elapsed-start[2]-1300)/430)+1)):0;
    if(count!==taught){
      if(animate&&count>taught&&taught>=0&&count>0&&!reduced.matches){
        motions.push(tiles[chosen].querySelector('.burst').animate([{scale:.8,opacity:.75},{scale:2.2,opacity:0}],{duration:520,easing:'ease-out'}));
        const tick=flow.children[count-1];
        if(tick)motions.push(tick.animate([{scale:1},{scale:1.18},{scale:1}],{duration:320,easing:'cubic-bezier(.3,1.6,.5,1)'}));
      }
      taught=count;
      for(let i=0;i<flow.children.length;i++)flow.children[i].classList.toggle('taught',i<count);
      tiles[chosen].style.setProperty('--fill',count/h);
      tiles.forEach((t,i)=>{if(i!==chosen)t.style.removeProperty('--fill')});
    }
  }
  function tick(now){
    if(lastTime)elapsed+=Math.min(now-lastTime,110);
    lastTime=now;
    if(stopAt!==null&&elapsed>=stopAt){
      elapsed=stopAt-1;stopAt=null;running=false;
      paint(false);controls();sync();
      return;
    }
    elapsed%=duration;
    paint();
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);
    lastTime=0;
    const play=running&&visible&&!document.hidden;
    motions.forEach(a=>{if(a.playState!=='finished')play?a.play():a.pause()});
    host.classList.toggle('live',play);
    if(play)raf=requestAnimationFrame(tick);
  }
  function go(phase,play,solo=false){
    active=-1;
    stopAt=solo&&play?(start[phase+1]??duration):null;
    elapsed=!play&&phase===2?duration-1:start[phase];
    running=play;
    controls();
    paint(play);
    sync();
  }
  phases.forEach((b,i)=>b.onclick=()=>{inspect=-1;go(i,!reduced.matches,true)});
  $('#train-reset').onclick=()=>{inspect=-1;go(0,true)};
  $('#train-play').onclick=()=>{
    if(!running&&(inspect!==-1||elapsed>=duration-1)){
      const next=inspect!==-1?2:0;
      inspect=-1;go(next,true);return;
    }
    running=!running;controls();sync();
  };
  factors.forEach(btn=>btn.onclick=()=>{
    inspect=-1;factor=Number(btn.dataset.factor);score();refresh();go(1,!reduced.matches);
  });
  $$('[data-case]').forEach(btn=>btn.onclick=()=>{
    kind=btn.dataset.case;inspect=-1;rebuild();go(reduced.matches?2:0,!reduced.matches);
  });
  $('#watch-training').addEventListener('click',()=>{inspect=-1;go(reduced.matches?2:0,!reduced.matches)});
  rebuild();
  go(reduced.matches?2:0,!reduced.matches);
  // Start from the beginning the first time the section comes into view.
  let seen=false;
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible&&!seen&&!reduced.matches){seen=true;inspect=-1;go(0,true);return}
    sync();
  },{threshold:.25}).observe(host);
  let width=0;
  new ResizeObserver(()=>{if(host.clientWidth!==width){width=host.clientWidth;layout()}}).observe(host);
  document.fonts.ready.then(layout);
  document.addEventListener('visibilitychange',sync);
  new MutationObserver(refresh).observe(root,{attributes:true,attributeFilter:['lang','data-theme']});
  reduced.addEventListener('change',()=>{inspect=-1;go(reduced.matches?2:0,!reduced.matches)});
})();
