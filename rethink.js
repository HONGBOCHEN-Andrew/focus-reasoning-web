// The two traces contain decoded boards, not activations. Grade each board only for display.
(() => {
  const demo=$('#rethink');
  const nodes=$$('.pipeline button');
  const panels=$$('.snapshot');
  const slider=$('#time-step');
  const captions={
    input: ['Puzzle input','The grid supplies the clues or the maze layout, without the solution.',
      '输入题目','模型收到的是数独已知数或迷宫布局，不包含标准答案。'],
    encoder: ['Encode once','Qwen3-1.7B with LoRA encodes the grid once and is not re-run at each update.',
      '只编码一次','带 LoRA 的 Qwen3-1.7B 只对输入编码一次，不会在每次更新时重新运行。'],
    features: ['Fixed features','Each position receives a problem representation that remains fixed across updates.',
      '固定题目特征','每个位置得到一份题目表示，在所有更新中保持不变。'],
    updater: ['Recurrent update','The updater revises the answer and memory together, using the same weights at every step.',
      '循环更新','更新器结合题目特征，修改当前答案和记忆。每一步都使用同一组参数。'],
    state: ['Feedback','The next step starts from the updated answer scores and memory, not from an empty grid.',
      '状态回传','下一步接收上一步的答案分数和记忆，不必从空白棋盘重新开始。']
  };
  let step=1, pin=null, cell, moments, stats, running=false, timer, intro=false, seen=false;
  let selectedNode='updater', motions=[];
  const sudoku=()=>task==='sudoku';
  const dim=()=>sudoku()?9:30;
  const frame=t=>trajectories[task][t];
  const fixed=i=>isClue(task,i);
  const correct=(t,i)=>matchesSolution(task,t,i);
  const loc=i=>tr('Row '+(Math.floor(i/dim())+1)+' · Col '+(i%dim()+1),'第 '+(Math.floor(i/dim())+1)+' 行 · 第 '+(i%dim()+1)+' 列');
  const errors=n=>n===0?tr('Solved','已解出'):tr(n+(n===1?' error':' errors'),'错 '+n+' 格');

  function setup(){
    demo.dataset.kind=task;
    stats=traceStats[task];
    slider.max=$('#cell-step').max=lastStep();
    $('#step-track .ticks').innerHTML='<i></i>'.repeat(lastStep());
    // Both trajectories make a correct prediction, lose it, then recover it at the same position.
    const early=sudoku()?30:706;
    moments=[
      [1,early,'First update','首次更新'],[2,early,'Setback','倒退'],[sudoku()?4:3,early,'Recovery','改回'],
      [sudoku()?27:8,sudoku()?58:469,'Major repair','大幅修正'],
      [lastStep(),sudoku()?33:194,'Solved','解出']
    ];
    $('#step-track .pins').innerHTML=moments.map(([t])=>'<i style="left:'+(t-.5)*100/lastStep()+'%"></i>').join('');
    $('.moments').replaceChildren(...moments.map(([t])=>{
      const btn=document.createElement('button');
      btn.onclick=()=>{pin=null;seek(t)};
      return btn;
    }));
    $('#features').innerHTML=Array.from({length:42},(_,i)=>'<i style="opacity:'+(.19+((i*13+i*i+(sudoku()?2:7))%17)/21)+'"></i>').join('');
    $('#memory').innerHTML='<i></i>'.repeat(8);
  }

  function describe(name){
    selectedNode=name;
    const [en,body,zh,cn]=captions[name];
    $('#flow-caption').innerHTML='<strong>'+tr(en+'. ',zh+'。')+'</strong>'+tr(body,cn);
    nodes.forEach(n=>n.setAttribute('aria-pressed',n.dataset.node===name));
  }

  // The updater glyph is static SVG; a pulse sends its bead once around the loop.
  function drawNetwork(){}
  function pulseNetwork(delay){
    if(reduced.matches)return;
    const bead=$('#network .spinner');
    if(bead)motions.push(bead.animate([{transform:'rotate(0deg)'},{transform:'rotate(360deg)'}],{duration:620,delay,easing:'cubic-bezier(.45,0,.2,1)'}));
  }
  function cancelMotion(){
    for(const a of motions)a.cancel();
    motions=[];
  }
  // Only the fixed representation, updater and state participate after the first pass.
  function signal(from){
    cancelMotion();
    if(reduced.matches)return;
    const animate=(el,frames,duration,delay)=>motions.push(el.animate(frames,{duration,delay,easing:'ease-in-out'}));
    const gap=nodes[1].offsetLeft-nodes[0].offsetLeft;
    nodes.slice(from).forEach((node,j)=>{
      const delay=j*195;
      animate(node.querySelector('.glyph'),[{scale:'1'},{scale:'1.12',translate:'0 -4px'},{scale:'1'}],370,delay);
      if(node.dataset.node==='features'&&from<2){
        $$('#features i').forEach((tile,i)=>animate(tile,[{opacity:.1},{opacity:1},{}],320,delay+(i%7)*33));
      }
      if(node.dataset.node==='updater')pulseNetwork(delay);
      if(node.dataset.node==='state'){
        $$('#memory i').forEach((tile,i)=>animate(tile,[{scale:'1'},{scale:'1 2.5'},{scale:'1'}],240,delay+i*35));
      }
      if(node===nodes.at(-1))return;
      const packet=node.querySelector('.signal');
      const dx=Math.max(1,gap*2-packet.offsetLeft*2-packet.offsetWidth);
      animate(packet,[{opacity:0,translate:'0px'},{opacity:1,offset:.2},{opacity:1,offset:.8},{opacity:0,translate:dx+'px'}],300,delay+80);
    });
    animate($('.feedback i'),[{opacity:0,right:'1%'},{opacity:1,offset:.15},{opacity:1,offset:.85},{opacity:0,right:'90%'}],380,195*(4-from)+200);
  }

  const afterFX=cellFX($('.after .grid-view'));
  function highlightChanges(){
    if(reduced.matches||step===1)return;
    const {fix,loss}=stats[step];
    afterFX.play(dim(),[...fix.map(i=>({i,color:FX_FIX})),...loss.map(i=>({i,color:FX_LOSS}))],{duration:620});
    $('.after .snapshot-name').animate([{opacity:.35,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
    $('.cell-pair>span:last-child').animate([{transform:'perspective(300px) rotateY(80deg)',opacity:.2},{transform:'none',opacity:1}],{duration:480,easing:'cubic-bezier(.2,.7,.2,1)'});
  }
  nodes.forEach((node,i)=>{
    if(i<4){
      const dot=document.createElement('i');dot.className='signal';node.append(dot);
    }
    node.onclick=()=>{pause();describe(node.dataset.node);signal(i)};
  });

  function square(t,i){
    const c=frame(t)[i];
    const text=sudoku()?(c==='0'?'?':c):({'#':tr('Wall','墙'),S:tr('Start','起点'),G:tr('Goal','终点')})[c]||
      (!t?'?':'+x'.includes(c)?tr('Path','路径'):tr('Open','可通行'));
    const kind=fixed(i)?'clue':!t?'':correct(t,i)?'ok':'bad';
    return '<span class="'+kind+'">'+text+'</span>';
  }

  function observation(){
    if(fixed(cell))return tr('Given in the puzzle input.','由题目给定。');
    const now=correct(step,cell), prev=step>1&&correct(step-1,cell);
    const target=sudoku()?tr('The solution is ','正确数字是 ')+frame(lastStep())[cell]+tr('.','。'):
      frame(lastStep())[cell]==='+'?tr('This cell lies on the reference path.','该格位于参考路径上。'):tr('This cell is not on the reference path.','该格不在参考路径上。');
    let note;
    if(step===1)note=now?tr('Correct after the first update.','第一次更新后即正确。'):tr('Incorrect after the first update.','第一次更新后预测错误。');
    else if(now&&!prev&&step===moments[2][0]&&cell===moments[2][1])return sudoku()?
      tr('After two steps at 1, the solver returns to 5 and keeps it.','连续两步填成 1 之后，模型改回 5，并一直保持。'):
      tr('The updater removes the detour. This cell stays off the path.','更新器去掉了多余的绕路。之后路径再也没经过这一格。');
    else if(now&&!prev)note=tr('Corrected at this update.','本次更新将其改对。');
    else if(!now&&prev)note=tr('A correct prediction becomes incorrect.','原本正确的预测被改错。');
    else if(now)note=tr('Remains correct.','保持正确。');
    else if(frame(step)[cell]!==frame(step-1)[cell])note=tr('Changed, but still incorrect.','预测有变化，但仍然错误。');
    else note=tr('Remains incorrect.','仍然错误。');
    return note+' '+target;
  }

  function inspect(){
    panels.forEach(panel=>{
      const marker=panel.querySelector('.grid-view i');
      marker.style.transform='translate('+cell%dim()*100+'%,'+Math.floor(cell/dim())*100+'%)';
      panel.querySelector('canvas').title=tr('Track a cell','追踪单格');
    });
    $('.cell-location span').textContent=loc(cell);
    $('#unpin').hidden=pin===null;
    $('.cell-pair').innerHTML=square(step-1,cell)+icon('ArrowRight')+square(step,cell);
    $('#observation').textContent=observation();
    $('#trail div').innerHTML=stats.slice(1).map((_,j)=>{
      const kind=fixed(cell)?'given':correct(j+1,cell)?'ok':'bad';
      return '<i class="'+kind+(j+1===step?' here':'')+'"></i>';
    }).join('');
    const history=$('#cell-step');
    history.value=step;
    history.setAttribute('aria-label',tr('History: ','历史：')+loc(cell));
    history.setAttribute('aria-valuetext',stepName(step)+' '+tr(correct(step,cell)?'correct':'incorrect',correct(step,cell)?'正确':'错误'));
  }

  function defaultCell(){
    const {fix,loss,other}=stats[step];
    const moment=moments.find(m=>m[0]===step);
    if(step<=moments[2][0])return moments[0][1];
    return moment?.[1]??(loss.length>fix.length?loss[0]:fix[0])??other[0]??cell;
  }
  function delta(){
    const {fix,loss}=stats[step],host=$('.delta');
    if(step===1){
      host.innerHTML='<span>'+tr('Initial accuracy: ','初始准确率：')+scoreAt(1)+'</span>';
      return;
    }
    if(!fix.length&&!loss.length){
      host.innerHTML='<span>'+tr('No change in accuracy','准确率不变')+'</span>';
      return;
    }
    host.replaceChildren(...[fix,loss].map((indices,k)=>{
      const btn=document.createElement('button'), n=indices.length;
      btn.className=k?'loss':'fix';
      btn.innerHTML=icon(k?'X':'Check')+(k?lossText(n):fixText(n));
      btn.disabled=!n;
      if(n)btn.title=k?tr('Next new error','查看下一处新错误'):tr('Next fix','查看下一处修正');
      btn.onclick=()=>track(indices[(indices.indexOf(cell)+1)%n]);
      return btn;
    }));
  }
  function track(i){
    pause();pin=cell=i;inspect();
  }
  $('#unpin').onclick=()=>{pin=null;cell=defaultCell();inspect()};
  panels.forEach(panel=>{
    const canvas=panel.querySelector('canvas');
    canvas.onclick=e=>{
      const r=canvas.getBoundingClientRect();
      const index=f=>Math.max(0,Math.min(dim()-1,Math.floor(f*dim())));
      track(index((e.clientY-r.top)/r.height)*dim()+index((e.clientX-r.left)/r.width));
    };
    canvas.onkeydown=e=>{
      const d=dim(),x=cell%d;
      const offset={ArrowUp:-d,ArrowDown:d,ArrowLeft:x?-1:0,ArrowRight:x===d-1?0:1,Enter:0}[e.key];
      if(offset===undefined)return;
      e.preventDefault();
      if(cell+offset>=0&&cell+offset<d*d)track(cell+offset);
    };
  });

  function playButton(){
    const end=step===lastStep();
    buttonIcon($('#play-steps'),running?'Pause':end?'RotateCcw':'Play',running?tr('Pause','暂停'):end?tr('Replay','重新播放'):tr('Play','播放'));
  }
  function render(animate=false){
    const s=stats[step];
    panels.forEach((panel,k)=>{
      const t=step-1+k;
      panel.querySelector('strong').textContent=stepName(t);
      panel.querySelector('.snapshot-name span').textContent=t?errors(stats[t].errors):scoreAt(0);
      board(panel.querySelector('canvas'),t);
    });
    board($('#output-grid'),step,false);
    $$('#memory i').forEach((el,i)=>el.style.opacity=.28+((i+step)*(i+4)%10)/13);
    cell=pin??defaultCell();
    inspect();delta();
    $$('.moments button').forEach((btn,i)=>btn.setAttribute('aria-pressed',step===moments[i][0]));
    slider.value=step;
    slider.setAttribute('aria-valuetext',stepName(step)+', '+errors(s.errors));
    $('#step-count').textContent=step+' / '+lastStep();
    const track=$('#step-track');
    track.style.setProperty('--at',(step-.5)*100/lastStep()+'%');
    Array.from(track.querySelector('.ticks').children).forEach((el,i)=>el.className=i+1===step?'hot':i+1<step?'past':'');
    $$('#step-track .pins i').forEach((el,i)=>el.classList.toggle('on',step>=moments[i][0]));
    $('#back-step').disabled=step===1;
    $('#ahead-step').disabled=step===lastStep();
    playButton();
    if(animate){signal(step===1?0:2);highlightChanges()}
  }
  function pause(){
    clearTimeout(timer);running=false;intro=false;seen=true;cancelMotion();playButton();
  }
  function seek(t,animate=true){
    pause();step=Math.max(1,Math.min(lastStep(),t));render(animate);
  }
  function advance(){
    if(!running)return;
    step++;
    if(step===lastStep()||(intro&&step===moments[2][0])){running=false;intro=false}
    render(true);
    if(running)timer=setTimeout(advance,1300);
  }
  function play(preview=false){
    seen=true;intro=preview;running=true;
    if(step===lastStep())step=1;
    render(true);
    timer=setTimeout(advance,step===1?1750:1300);
  }
  $('#play-steps').onclick=()=>running?pause():play();
  $('#back-step').onclick=()=>seek(step-1);
  $('#ahead-step').onclick=()=>seek(step+1);
  slider.oninput=()=>seek(Number(slider.value),false);
  $('#cell-step').oninput=e=>{pin=cell;seek(Number(e.target.value),false)};
  // Map pointer positions to equal-width bins. Native range inputs reserve space for the thumb.
  for(const input of [slider,$('#cell-step')]){
    const rail=input===slider?$('#step-track'):$('#trail');
    function scrub(e){
      const r=rail.getBoundingClientRect();
      const t=Math.min(lastStep(),Math.max(1,1+Math.floor((e.clientX-r.left)*lastStep()/r.width)));
      if(t!==step){
        input.value=t;
        input.dispatchEvent(new Event('input'));
      }
    }
    rail.onpointerdown=e=>{
      if(e.button!==0)return;
      e.preventDefault();
      input.focus({preventScroll:true});
      rail.setPointerCapture(e.pointerId);
      pause();scrub(e);
    };
    // A mouse scrubs on hover; touch and pen still scrub by pressing and dragging.
    rail.onpointermove=e=>{
      const hover=e.pointerType==='mouse'&&(e.movementX||e.movementY);
      if(hover||rail.hasPointerCapture(e.pointerId))scrub(e);
    };
  }

  function refresh(){
    if(demo.dataset.kind!==task){
      clearTimeout(timer);cancelMotion();
      pin=null;step=1;seen=running=intro=false;setup();
    }
    board($('#raw-grid'),0);
    drawNetwork();describe(selectedNode);
    $$('.moments button').forEach((btn,i)=>{
      const [t,,en,zh]=moments[i];
      btn.textContent=tr(en,zh);btn.title=stepName(t);
    });
    $('#end-label').textContent=stepName(lastStep());
    slider.setAttribute('aria-label',tr('Recurrent update','循环更新步数'));
    buttonIcon($('#back-step'),'SkipBack',tr('Previous step','上一步'));
    buttonIcon($('#ahead-step'),'SkipForward',tr('Next step','下一步'));
    buttonIcon($('#unpin'),'X',tr('Stop tracking this cell','取消追踪此格'));
    render();
    preview();
  }

  // Play only the first reversal on entry. Leave the recovery visible for inspection.
  let visible=false;
  function preview(){
    if(visible&&!seen&&!reduced.matches&&!viewer.open&&!document.hidden)play(true);
  }
  new IntersectionObserver(([entry])=>{
    visible=entry.intersectionRatio>=.35;
    if(visible)preview();
    else if(running)pause();
  },{threshold:0.35}).observe($('.comparison'));
  document.addEventListener('gallerychange',refresh);
  demo.addEventListener('inspectcell',({detail})=>{
    pin=detail.cell;
    seek(detail.step,false);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)pause();else preview()});
  new MutationObserver(()=>{if(viewer.open&&running)pause();else preview()}).observe(viewer,{attributes:true,attributeFilter:['open']});
  reduced.addEventListener('change',()=>{if(reduced.matches)pause()});
  refresh();
})();
