// The reel and the detailed inspector share the decoded trajectories and grading code.
(() => {
  const reel=$('#reel'), large=$('#film-grid'), slider=$('#film-position');
  const fx=cellFX($('.main-scan'));
  const chapters={
    sudoku:[[1,'First pass','首次预测','Start'],[8,'Setback','倒退','Slip'],[14,'Recovery','改回','Fix'],[20,'More errors','错误变多','Slip'],[27,'Repair','修正','Fix'],[32,'Finish','完成','End']],
    maze:[[1,'First pass','首次预测','Start'],[6,'Reroute','改道','Reroute'],[9,'Plateau','停滞','Hold'],[13,'Final repairs','最后修正','Finish']]
  };
  let kind='sudoku', step=1, pinned=null, cell=30, running=!reduced.matches;
  let timer, visible=false;
  const sudo=()=>kind==='sudoku', side=()=>sudo()?9:30;
  const end=()=>trajectories[kind].length-1;
  const stats=()=>traceStats[kind][step];
  const txt=(sel,value)=>$(sel).textContent=value;
  const spot=i=>tr('R'+(1+Math.floor(i/side()))+' · C'+(1+i%side()),'第 '+(1+Math.floor(i/side()))+' 行第 '+(1+i%side())+' 列');
  function highlight(el){
    if(!reduced.matches)el.animate([{opacity:.3,transform:'translateY(5px) scale(.97)'},{opacity:1,transform:'none'}],{duration:380,easing:'cubic-bezier(.2,.7,.2,1)'});
  }

  // Route the cached features into the shared updater, between the two row labels.
  function connect(){
    const route=$('#feature-route'),box=route.getBoundingClientRect();
    if(!box.width)return;
    const from=$('#feature-glyph').parentElement.getBoundingClientRect();
    const to=$('.updating .operator').getBoundingClientRect();
    const gap=$('.updating').getBoundingClientRect().top-box.top;
    const left=$('.updating b').getBoundingClientRect().right-box.left;
    const x1=from.left+from.width/2-box.left, x2=Math.max(left+12,to.left+to.width/2-box.left);
    const y=to.top-box.top-2;
    const line='M'+x1+' '+(from.bottom-box.top+3)+' V'+gap+' H'+x2+' V'+y;
    for(const p of $$('#feature-route .wire,#feature-route .packet'))p.setAttribute('d',line);
    $('#feature-route .tip').setAttribute('d','M'+(x2-4)+' '+(y-5)+' l4 5 4 -5');
  }

  // A short log of the cells this update changed. Rows are buttons that track the cell.
  function change(i,type){
    const before=trajectories[kind][step-1][i], now=trajectories[kind][step][i];
    if(sudo())return {swap:'<b>'+(before==='0'?'·':before)+'</b>'+icon('ArrowRight')+'<b>'+now+'</b>',
      text:type==='fix'?tr('Repaired','改对'):type==='loss'?tr('New error','被改错'):tr('Still wrong','仍错误')};
    const onPath=c=>'+x'.includes(c);
    return {swap:'',text:type==='fix'?(onPath(now)?tr('Joins the path','加入路径'):tr('Detour removed','去掉绕路')):
      type==='loss'?(onPath(now)?tr('Extra step','多余路径'):tr('Path broken','路径断开')):(onPath(now)?tr('Moves on path','移入路径'):tr('Leaves path','移出路径'))};
  }
  function log(animate){
    const host=$('#change-log'), {fix,loss,other,errors}=stats();
    const rows=[];
    if(step===1){
      host.innerHTML='<li class="note"><span>'+tr('First prediction','首次预测')+'</span><em>'+tr(errors+' cells to repair','共 '+errors+' 格待修正')+'</em></li>';
    }else{
      const total=fix.length+loss.length+other.length;
      const room=total>3?2:3;
      const queue=[[cell,fix.includes(cell)?'fix':loss.includes(cell)?'loss':other.includes(cell)?'other':null]];
      const f=fix.filter(i=>i!==cell), l=loss.filter(i=>i!==cell), o=other.filter(i=>i!==cell);
      while(f.length||l.length){if(f.length)queue.push([f.shift(),'fix']);if(l.length)queue.push([l.shift(),'loss'])}
      queue.push(...o.map(i=>[i,'other']));
      for(const [i,type] of queue){if(type&&rows.length<room)rows.push([i,type])}
      host.replaceChildren(...rows.map(([i,type])=>{
        const li=document.createElement('li'), {swap,text}=change(i,type);
        li.className=type+(i===cell?' tracked':'');
        li.innerHTML='<button type="button"><i>'+icon(type==='fix'?'Check':type==='loss'?'X':'ArrowRight')+'</i><span class="where">'+spot(i)+'</span><span class="swap">'+swap+'</span><em>'+text+'</em></button>';
        li.querySelector('button').onclick=()=>{pinned=i;seek(step)};
        return li;
      }));
      if(!total)host.innerHTML='<li class="note"><span>'+tr('No cells changed','本步没有格子变化')+'</span><em>'+tr('Answer unchanged','答案不变')+'</em></li>';
      else if(total>rows.length){
        const more=document.createElement('li');more.className='more';
        more.textContent=tr('+ '+(total-rows.length)+' more '+(total-rows.length===1?'change':'changes'),'另有 '+(total-rows.length)+' 处变化');
        host.append(more);
      }
    }
    if(animate&&!reduced.matches)Array.from(host.children).forEach((li,k)=>li.animate(
      [{opacity:0,transform:'translateX(14px)',filter:'blur(2px)'},{opacity:1,transform:'none',filter:'none'}],
      {duration:420,delay:70+k*75,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'}));
  }

  // Follow the early reversal, then show a changed cell, preferring corrections when the error falls.
  function follow(){
    if(pinned!==null)return pinned;
    if(step<=(sudo()?4:3))return sudo()?30:706;
    const {fix,loss,other}=stats();
    const changes=loss.length>fix.length?loss:fix.length?fix:other;
    return changes.length?changes[Math.floor(changes.length/2)]:cell;
  }
  function magnify(){
    const n=side(),col=cell%n,row=Math.floor(cell/n), crop=sudo()?3:5;
    const x=Math.min(n-crop,Math.max(0,col-Math.floor(crop/2)));
    const y=Math.min(n-crop,Math.max(0,row-Math.floor(crop/2)));
    for(const [sel,t] of [['#before',step-1],['#after',step]]){
      // Redraw the window at the displayed resolution instead of scaling a bitmap.
      // A multiple of the crop keeps every cell an integer number of pixels.
      const canvas=$(sel),dpr=Math.min(3,devicePixelRatio||1);
      const size=Math.max(crop*24,Math.round((canvas.clientWidth||110)*dpr/crop)*crop);
      const u=size/crop,k=size/360;
      if(canvas.width!==size)canvas.width=canvas.height=size;
      boardBuffer(t,true,kind,canvas,{x,y,crop});
      const ctx=canvas.getContext('2d');
      // Viewfinder corners around the tracked cell, as in the logo.
      const bx=(col-x)*u+6*k,by=(row-y)*u+6*k,bw=u-12*k,arm=Math.max(14*k,bw*.32);
      ctx.strokeStyle='#e3ad35';ctx.lineWidth=Math.max(1.5,7*k);ctx.lineCap='square';ctx.beginPath();
      for(const [px,py,dx,dy] of [[bx,by,1,1],[bx+bw,by,-1,1],[bx+bw,by+bw,-1,-1],[bx,by+bw,1,-1]]){ctx.moveTo(px,py+dy*arm);ctx.lineTo(px,py);ctx.lineTo(px+dx*arm,py)}
      ctx.stroke();
      canvas.setAttribute('aria-label',spot(cell)+' · '+stepName(sel==='#before'?step-1:step));
    }
    const bracket=$('#cell-bracket');
    bracket.style.left=col*100/n+'%';bracket.style.top=row*100/n+'%';
    const correct=matchesSolution(kind,step,cell),prior=matchesSolution(kind,step-1,cell);
    const status=step===1?(correct?tr('Correct','预测正确'):tr('Incorrect','预测错误')):
      correct&&!prior?tr('Repaired','已改对'):!correct&&prior?tr('New error','被改错'):
      correct?tr('Still correct','仍正确'):tr('Still incorrect','仍错误');
    $('#cell-result').className=correct?'good':'bad';
    txt('#cell-result',status);txt('#spot-index',spot(cell));
    txt('#prev-frame',stepName(step-1));txt('#now-frame',stepName(step));
    $('#release').hidden=pinned===null;
    large.setAttribute('aria-label',taskName(kind)+' · '+stepName(step)+' · '+spot(cell)+' · '+status);
    large.title=tr('Track a cell','追踪格子')+' · '+spot(cell);
  }

  function show(animate=false){
    const {errors,fix,loss}=stats();
    cell=follow();
    board(large,step,true,kind);
    // The small input and answer diagrams show predictions without answer-key coloring.
    board($('#reel-a'),step-1,false,kind);board($('#reel-b'),step,false,kind);
    magnify();log(animate);
    const ms=animate?520:0;
    txt('#iteration',stepName(step)+' / '+end());
    txt('#film-step',step+' / '+end());
    countTo($('#remaining'),errors,{duration:ms,decimals:0});
    if(step===1){txt('#n-fixed','–');txt('#n-lost','–');$('#n-fixed').dataset.value=$('#n-lost').dataset.value=0}
    else{countTo($('#n-fixed'),fix.length,{duration:ms,decimals:0});countTo($('#n-lost'),loss.length,{duration:ms,decimals:0})}
    txt('#accuracy-label',tr('Cell accuracy ','格子准确率 ')+scoreAt(step,kind));
    txt('#reel-note',step===end()?tr('Exact solution','完全解出'):'Qwen3-1.7B · '+stepName(step));
    reel.classList.toggle('solved',step===end());
    slider.value=step;slider.setAttribute('aria-valuetext',stepName(step));
    $('#film-back').disabled=step===1;$('#film-next').disabled=step===end();
    slider.parentElement.style.setProperty('--at',100*(step-.5)/end()+'%');
    const list=chapters[kind];
    $$('#chapters span').forEach((node,i)=>{
      const from=list[i][0], to=list[i+1]?.[0]??end()+1;
      node.classList.toggle('now',step>=from&&step<to);
      node.classList.toggle('done',step>=to);
      node.style.setProperty('--fill',Math.max(0,Math.min(1,(step-from+1)/(to-from))));
    });
    if(animate&&!reduced.matches){
      highlight($('#after')); highlight($('#cell-result'));
      fx.play(side(),[...fix.map(i=>({i,color:FX_FIX})),...loss.map(i=>({i,color:FX_LOSS}))]);
      $('#feature-route .packet').animate([{strokeDashoffset:.08},{strokeDashoffset:-1}],{duration:540});
      for(const el of $$('.updating .flowline>i')){
        el.animate([{backgroundPosition:'0 0'},{backgroundPosition:'30px 0'}],{duration:510});
      }
      $('#reel-b').animate([{outlineColor:'var(--blue)',transform:'scale(1.08)'},{outlineColor:'transparent',transform:'none'}],{duration:520,easing:'ease-out'});
      $('.updating .operator').animate([{boxShadow:'0 0 0 0 color-mix(in srgb,var(--blue) 45%,transparent)'},{boxShadow:'0 0 0 12px transparent'}],{duration:640,easing:'ease-out'});
      $('.updating .g-loop .spinner')?.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:640,easing:'cubic-bezier(.45,0,.2,1)'});
      if(step===end())$('.main-scan').animate([{boxShadow:'0 0 0 0 color-mix(in srgb,var(--green) 55%,transparent)'},{boxShadow:'0 0 0 22px transparent'}],{duration:1100,delay:380,easing:'ease-out'});
    }
  }
  // The backbone reads the puzzle once: light its layers and send a bead to the features.
  function encode(){
    reel.classList.remove('encode');void reel.offsetWidth;
    if(!reduced.matches)reel.classList.add('encode');
  }
  function schedule(){
    clearTimeout(timer);
    const finished=step===end();
    if(finished)running=false;
    buttonIcon($('#film-play'),running?'Pause':finished?'RotateCcw':'Play',running?tr('Pause','暂停'):finished?tr('Replay','重播'):tr('Play','播放'));
    const live=running&&visible&&!document.hidden&&!viewer.open;
    reel.classList.toggle('playing',live);
    if(live){
      const hold=step===1?1540:step<=4||chapters[kind].some(([t])=>step===t)?1180:sudo()?760:960;
      timer=setTimeout(()=>{step++;show(true);schedule()},hold);
    }
  }
  function seek(t,play=false){
    step=Math.max(1,Math.min(end(),t));running=play;show(true);schedule();
  }
  function prepare(){
    reel.dataset.kind=kind;
    const list=chapters[kind];
    $$('#reel [data-reel]').forEach(b=>b.setAttribute('aria-pressed',kind===b.dataset.reel));
    txt('#reel-title','FOCUS · '+taskName(kind));
    txt('#film-detail',sudo()?tr('Figure 4: 34 recorded updates on Sudoku-Extreme.','图 4：数独上 34 步更新的实际记录。'):
      tr('Figure 5: 16 recorded updates on Maze-Hard from a separate checkpoint.','图 5：另一检查点在迷宫上 16 步更新的实际记录。'));
    $('#film-detail').append(tr(' Cells are scored after prediction; features and memory are schematic.','对错在预测之后判定，特征与记忆为示意。'));
    $('#film-key').innerHTML=(sudo()?[['given','Given','已知'],['correct','Correct','正确'],['wrong','Wrong','错误']]:
      [['correct','Path','路径'],['wrong','Extra','多余'],['missed','Missed','遗漏']]).map(([k,en,zh])=>'<span><i class="'+k+'"></i>'+tr(en,zh)+'</span>').join('');
    slider.max=end();slider.setAttribute('aria-label',tr('Replay step','回放步数'));
    const narrow=matchMedia('(max-width:520px)').matches;
    $('#chapters').innerHTML=list.map(([t,en,zh,short],i)=>'<span style="flex:'+((list[i+1]?.[0]??(end()+1))-t)+'"><em>'+tr(narrow?short:en,zh)+'</em></span>').join('');
    buttonIcon($('#film-back'),'SkipBack',tr('Previous update','上一步'));
    buttonIcon($('#film-next'),'SkipForward',tr('Next update','下一步'));
    buttonIcon($('#release'),'X',tr('Stop tracking cell','取消追踪'));
    $('#change-log').setAttribute('aria-label',tr('Cells changed in this update','本步变化的格子'));
    board($('#reel-input'),0,false,kind);show();connect();schedule();
  }

  $('#film-play').onclick=()=>{if(step===end())seek(1,true);else{running=!running;schedule()}};
  $('#film-back').onclick=()=>seek(step-1);
  $('#film-next').onclick=()=>seek(step+1);
  slider.oninput=()=>seek(+slider.value);
  // Equal-width bins on the timeline. The native range input stays transparent on top.
  {
    const rail=slider;
    const position=e=>{
      const r=rail.getBoundingClientRect();
      return Math.min(end(),Math.max(1,Math.floor((e.clientX-r.left)*end()/r.width)+1));
    };
    rail.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();
      rail.setPointerCapture(e.pointerId);
      slider.focus({preventScroll:true});
      seek(position(e));
    };
    // A mouse scrubs on hover; touch and pen still scrub by pressing and dragging.
    rail.onpointermove=e=>{
      const t=position(e);
      const hover=e.pointerType==='mouse'&&(e.movementX||e.movementY);
      if(hover||rail.hasPointerCapture(e.pointerId)){if(t!==step)seek(t)}
      else{const n=traceStats[kind][t].errors;rail.title=stepName(t)+' · '+tr(n+' errors','错 '+n+' 格')}
    };
  }
  $('#watch-reel').onclick=()=>{pinned=null;seek(1,true)};
  $('#release').onclick=()=>{pinned=null;show();large.focus({preventScroll:true})};
  $('#inspect-reel').onclick=()=>{
    running=false;schedule();
    if(task!==kind)$('#demo [data-task='+kind+']').click();
    $('#rethink').dispatchEvent(new CustomEvent('inspectcell',{detail:{step,cell}}));
  };
  $$('#reel [data-reel]').forEach(btn=>btn.onclick=()=>{
    kind=btn.dataset.reel;step=1;pinned=null;running=!reduced.matches;
    fx.clear();prepare();encode();highlight($('.main-scan'));
  });
  large.onclick=e=>{
    const r=large.getBoundingClientRect(),d=side();
    const at=Math.floor((e.clientY-r.top)*d/r.height)*d+Math.floor((e.clientX-r.left)*d/r.width);
    if(isClue(kind,at))return;
    pinned=at===pinned?null:at;seek(step);
  };
  large.onkeydown=e=>{
    if(e.key==='Escape'){pinned=null;show();return}
    const d=side(),offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-d,ArrowDown:d}[e.key];
    if(!offset)return;
    e.preventDefault();
    let k=cell+offset;
    while(k>=0&&k<d*d&&isClue(kind,k))k+=offset;
    if(k>=0&&k<d*d){pinned=k;seek(step)}
  };
  const letters=$$('.lettermark span'),terms=$$('.expansion span');
  letters.forEach((l,i)=>[l,terms[i]].forEach(node=>{
    node.onpointerenter=()=>[l,terms[i]].forEach(el=>el.classList.add('accented'));
    node.onpointerleave=()=>[l,terms[i]].forEach(el=>el.classList.remove('accented'));
  }));
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()},{rootMargin:'-62px 0px 0px'}).observe(large);
  new MutationObserver(prepare).observe(root,{attributes:true,attributeFilter:['lang','data-theme']});
  new MutationObserver(schedule).observe(viewer,{attributes:true,attributeFilter:['open']});
  let width=0;
  new ResizeObserver(()=>{if(reel.clientWidth!==width){width=reel.clientWidth;prepare()}}).observe(reel);
  reduced.addEventListener('change',()=>{if(reduced.matches){running=false;schedule()}});
  document.addEventListener('visibilitychange',schedule);
  document.fonts.ready.then(prepare);
  prepare();
  new IntersectionObserver((entries,watch)=>{if(entries.some(e=>e.isIntersecting)){watch.disconnect();setTimeout(encode,500)}},{threshold:.4}).observe($('.solver'));
})();
