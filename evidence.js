// FOCUS preprint, Tables 3 and 4. Each row is Base, Sudoku adapter, Maze adapter.
// The fifth column is the published four-task average, not the mean of rounded cells.
(() => {
  const benchmarks=['MATH','MATH-Hard','CruxEval-O','CruxEval-I','Average','AIME25','AIME26'];
  const transfer=[
    [[86.54,72.36,50.75,24.00,58.41,23.33,16.67],[86.38,72.96,55.38,26.75,60.37,16.67,23.33],[86.36,71.68,50.63,24.12,58.20,26.67,13.33]],
    [[91.58,83.46,79.63,45.25,74.98,20.00,30.00],[90.92,82.40,79.50,44.25,74.27,26.67,36.67],[92.12,83.91,79.75,45.50,75.32,30.00,33.33]],
    [[91.14,82.48,81.63,57.75,78.25,26.67,30.00],[91.48,82.40,82.38,55.38,77.91,20.00,30.00],[91.52,85.20,82.13,54.88,78.43,33.33,33.33]],
    [[47.40,21.90,15.25,0,21.14],[45.28,21.15,15.88,.38,20.67],[47.40,22.43,16.88,.25,21.74]],
    [[49.16,22.66,27.00,21.75,30.14],[49.96,22.81,26.75,21.50,30.26],[49.86,23.49,26.75,22.00,30.53]]
  ];
  // Revised manuscript, Appendix D.8, Table 15. Missing controls are not zeros.
  const encoders=[
    ['Random Qwen · frozen','随机 Qwen · 冻结',null,88.4],
    ['Pretrained Qwen · frozen','预训练 Qwen · 冻结',null,90.0],
    ['Task encoder · 2.1M','任务编码器 · 210 万',60.4,90.8],
    ['Qwen + LoRA','Qwen + LoRA',64.4,91.1]
  ];
  const lastTask={transfer:'sudoku',encoder:'maze'};
  let mode='transfer', source=lastTask.transfer,model=0;
  const select=$('#backbone');
  scores.forEach(([name],i)=>select.add(new Option(name,i)));
  const signed=(n,d=2)=>(n>0?'+':n<0?'−':'')+Math.abs(n).toFixed(d);
  const fmt=(n,d=2)=>n.toFixed(d)+'%';
  const pp=n=>n+tr(' pp',' 个百分点');
  const delta=(a,b)=>Math.round((b-a)*100)/100;
  const pdf=(page,txt)=>'<a href="FOCUS.pdf#page='+page+'" target="_blank" rel="noopener">'+txt+'</a>';
  function diverging(a,b,max){
    const d=delta(a,b);
    return '<span class="swing '+(d<0?'negative':'')+'" style="--length:'+Math.abs(d)*50/max+'%"><i></i></span>';
  }
  function transferChart(){
    const base=transfer[model][0],focus=transfer[model][source==='sudoku'?1:2];
    const common=base.slice(0,4).map((a,i)=>delta(a,focus[i]));
    const best=common.indexOf(Math.max(...common));
    const note=$('#figure-summary');
    const headline=benchmarks[best]+tr(' gains ',' 提升 ')+'<b>'+pp(signed(common[best]).slice(1))+'</b>'+tr('.','。');
    const overall=tr('The four-task average moves from ','四项平均准确率从 ')+fmt(base[4])+tr(' to ',' 变为 ')+fmt(focus[4])+tr('.','。');
    note.innerHTML=(common[best]>0?headline+' ':'')+overall;
    const row=(i,max)=>{
      const d=delta(base[i],focus[i]);
      const example={MATH:2,'CruxEval-O':1,'CruxEval-I':0}[benchmarks[i]];
      let name=i===4?tr('4-task mean','四项平均'):benchmarks[i];
      if(example!==undefined){
        const tip=tr('Try a paper example: ','试一试论文中的例题：')+name;
        name='<a href="#challenge" title="'+tip+'" aria-label="'+tip+'" data-example="'+example+'">'+name+icon('ArrowRight')+'</a>';
      }
      return '<tr class="'+(i===4?'summary-row':'')+'"><th scope="row">'+name+'</th><td>'+fmt(base[i])+'</td><td>'+fmt(focus[i])+'</td><td>'+diverging(base[i],focus[i],max)+'</td><td class="'+(d<0?'down':d>0?'up':'')+'">'+signed(d)+'</td></tr>';
    };
    const axis=(max)=>'<span class="delta-axis"><span>−'+max+'</span><span>0</span><span>+'+max+'</span></span>';
    const head='<tr><th scope="col">'+tr('Benchmark','基准')+'</th><th scope="col">'+tr('Base','原模型')+'</th><th scope="col">FOCUS</th><th scope="col">'+axis(5)+'</th><th scope="col">'+tr('Δ (pp)','差值')+'</th></tr>';
    const aime=base.length>5?'<tr class="separate"><th colspan="3">'+tr('AIME · 30 questions each','AIME · 每年 30 题')+'</th><td>'+axis(10)+'</td><td></td></tr>'+row(5,10)+row(6,10):'';
    $('#measures').innerHTML='<table class="gain-table"><caption>'+tr('Zero-shot accuracy · Recurrent updater off','零样本准确率 · 关闭循环更新器')+'</caption><thead>'+head+'</thead><tbody>'+[0,1,2,3,4].map(i=>row(i,5)).join('')+aime+'</tbody></table>';
    $('#study-source').innerHTML=pdf(7,tr('Table 4','表 4'))+(aime?' · '+pdf(6,tr('Table 3','表 3')):'')+' · '+tr('One greedy completion per problem. Differences use the displayed percentages. The four-task mean excludes AIME.','每题贪心解码一次。差值按表中显示的准确率计算，单位为百分点。四项均值不含 AIME。');
  }
  function encoderChart(){
    const maze=source==='maze',idx=maze?3:2, rows=encoders.filter(row=>row[idx]!==null);
    const lo=maze?88:60, hi=maze?92:65;
    const ticks=Array.from({length:hi-lo+1},(_,i)=>'<span>'+String(lo+i)+'</span>').join('');
    const points=rows.map(([en,zh,...vs],j)=>{
      const v=vs[idx-2];
      return '<div class="encoder-row '+(j===rows.length-1?'lead':'')+'"><span>'+tr(en,zh)+'</span><div class="encoder-axis"><i style="--pos:'+((v-lo)/(hi-lo)*100)+'%"></i></div><b>'+fmt(v,1)+'</b></div>';
    }).join('');
    $('#measures').innerHTML='<div class="encoder-chart" style="--stride:'+100/(hi-lo)+'%"><strong>'+taskName(source)+tr(' · Exact solve rate (%)',' · 完整解题率 (%)')+'</strong>'+points+'<div class="encoder-row scale-row"><div></div><div>'+ticks+'</div></div></div>';
    $('#figure-summary').innerHTML=maze?tr('With both Qwen encoders frozen, pretraining adds <b>1.6 points</b>. LoRA adds a further <b>1.1 points</b> over frozen pretrained Qwen.','同架构 Qwen 都冻结时，预训练权重比随机权重高 <b>1.6 个百分点</b>。再加入 LoRA，准确率又提高了 <b>1.1 个百分点</b>。'):
      tr('Adapted Qwen solves <b>40 more puzzles per 1,000</b> than the lightweight task encoder (64.4% vs. 60.4%).','相比轻量任务编码器，使用 LoRA 的 Qwen 每 1,000 题<b>多解出 40 题</b>（64.4% 对 60.4%）。');
    $('#study-source').textContent=tr('Revised manuscript · Appendix D.8, Table 15. Same updater and FOCUS recipe. The frozen pair isolates pretraining on Maze-Hard; the lightweight encoder also differs in architecture and size.','修订稿附录 D.8，表 15。更新器和 FOCUS 训练方式不变。迷宫中两组冻结 Qwen 的对照单独考察预训练；轻量编码器还改变了架构和参数量。');
  }
  function chainText(id,en,zh){
    const node=$('#'+id);
    if(node)node.textContent=tr(en,zh);
  }
  function updateChain(){
    const transferMode=mode==='transfer';
    $('#transfer-chain').dataset.chainMode=mode;
    chainText('chain-status',transferMode?'No downstream training':'Same updater, different encoder',transferMode?'不做下游训练':'更新器不变，只换编码器');
    if(transferMode){
      chainText('chain-source','Sudoku-trained adapter','数独训练适配器');
      chainText('chain-source-note','Qwen3-1.7B + LoRA','Qwen3-1.7B + LoRA');
      chainText('chain-action','Updater off','关闭更新器');
      chainText('chain-action-note','same adapter, no retraining','同一个适配器，不再训练');
      chainText('chain-target','CruxEval-O','CruxEval-O');
      chainText('chain-target-note','50.75% → 55.38%','50.75% → 55.38%');
    }else{
      chainText('chain-source','Qwen3-1.7B','Qwen3-1.7B');
      chainText('chain-source-note','one-pass input encoder','一次编码输入');
      chainText('chain-action','Swap encoder','替换编码器');
      chainText('chain-action-note','same updater + FOCUS recipe','更新器和 FOCUS 不变');
      chainText('chain-target','Maze-Hard','Maze-Hard');
      chainText('chain-target-note','88.4% → 90.0% → 91.1%','88.4% → 90.0% → 91.1%');
    }
  }
  function render(){
    const trans=mode==='transfer';
    $('#transfer').dataset.studyMode=mode;
    $$('[data-study]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.study===mode));
    $$('[data-source]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.source===source));
    select.value=model;
    $('label[for=backbone]').hidden=!trans;
    buttonIcon($('#download-data'),'Download',tr('Download chart data (CSV)','下载图表数据 (CSV)'));
    $('#source-label').textContent=trans?tr('Adapter trained on','适配器训练任务'):tr('Test task','测试任务');
    $('#evidence-title').textContent=trans?tr('What stays with the LLM?','拿掉更新器，LLM 学到了什么？'):tr('How much does the LLM contribute?','LLM 带来了多少提升？');
    $('#study-question').innerHTML=trans?tr('The LLM learns through a <b>LoRA adapter</b> trained jointly with the puzzle updater. We remove the updater and test the adapted LLM on math and code with no further training.','我们冻结预训练语言模型的原始权重，用谜题联合训练 <b>LoRA 适配器</b>和循环更新器。随后移除更新器，直接测试语言模型的数学与代码能力。'):
      tr('Qwen3-1.7B encodes the puzzle once. The updater revises the answer. We keep the updater and training procedure fixed, then swap the encoder.','Qwen3-1.7B 只编码一次题目，循环更新器反复修改答案。保持更新器和训练方式不变，只替换编码器。');
    updateChain();
    if(trans)transferChart();else encoderChart();
  }
  select.onchange=()=>{model=Number(select.value);render()};
  $$('[data-source]').forEach(b=>b.onclick=()=>{source=lastTask[mode]=b.dataset.source;render()});
  $$('[data-study]').forEach(b=>b.onclick=()=>{
    mode=b.dataset.study;
    source=lastTask[mode];
    render();
  });
  $$('[data-chain-node]').forEach(node=>node.onclick=()=>{
    $$('[data-chain-node]').forEach(item=>item.classList.toggle('is-active',item===node));
  });
  $('#download-data').onclick=()=>{
    const trf=mode==='transfer', rows=trf?[['Backbone','Adaptation',...benchmarks]]:[['Encoder','Sudoku-Extreme','Maze-Hard']];
    if(trf)transfer.forEach((series,i)=>series.forEach((row,j)=>{
      const values=row.map(n=>n.toFixed(2));
      if(values.length===5)values.push('','');
      rows.push([scores[i][0],['Baseline','Sudoku','Maze'][j],...values]);
    }));
    else encoders.forEach(([label,,s,m])=>rows.push([label,s,m]));
    const csv=rows.map(row=>row.join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
    a.download='FOCUS-'+mode+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1600);
  };
  render();

  // Responses and tasks from Appendix H; prompts condensed. No model runs in the browser.
  const items=[
    {fig:16,page:33,
      q:['Which input makes the function return [182, 32]?','哪组输入能让函数返回 [182, 32]？'],
      prompt:'def f(arr):\n    result = []\n    for item in arr:\n        try:\n            if item.isnumeric():\n                result.append(int(item) * 2)\n        except ValueError:\n            result.append(item[::-1])\n    return result',
      answers:['[91, 16]','["91", "16"]'],right:1,
      explain:['The base model passes integers. They have no isnumeric() method. FOCUS passes strings that convert to 91 and 16 before doubling.','原模型给的是整数，无法调用 isnumeric()。FOCUS 给的是字符串，先转成 91 和 16，再分别乘以 2。']},
    {fig:14,page:31,
      q:['What does the function return?','这个函数会返回什么？'],
      prompt:'def f(array, elem):\n    array.extend(elem)\n    return array\n\na = [[1, 2, 3], [1, 2], 1]\nb = [[1, 2, 3], 3, [2, 1]]\nf(a, b)',
      answers:['[[1,2,3],[1,2],1,[1,2,3],3,[2,1]]','[[1,2,3],[1,2],1,[[1,2,3],3,[2,1]]]'],right:0,
      explain:['extend adds three elements, not one nested list. The FOCUS answer has six elements; the base answer has four.','extend 逐个加入三个元素，而不是追加一个嵌套列表。FOCUS 的答案有六个元素，原模型的只有四个。']},
    {fig:7,page:24,
      q:['What are the slope and intercept (m, b)?','直线的斜率与截距 (m, b) 是多少？'],
      prompt:'x = 8 + 2t\ny = −1 + 3t\n\ny = mx + b',
      answers:['(3/2, −13/2)','(3/2, −13)'],right:1,
      explain:['Both models get the slope. For the intercept, set x = 0. Then t = −4 and y = −13, as FOCUS predicts.','两个模型的斜率都算对了。令 x = 0，可得 t = −4，代回得到截距 −13，与 FOCUS 的答案一致。']}
  ];
  let quiz=1,choice=-1;
  function problem(){
    const item=items[quiz];
    $$('[data-quiz]').forEach((b,i)=>b.setAttribute('aria-pressed',quiz===i));
    $('#question').textContent=tr(...item.q);
    $('#problem').textContent=item.prompt;
    $('#problem').classList.toggle('math-line',quiz===2);
    $('#quiz-source').href='FOCUS.pdf#page='+item.page;
    $('#quiz-source').innerHTML=tr('Paper · Figure ','论文 · 图 ')+item.fig+' '+icon('ArrowRight');
    $('#choices').replaceChildren(...item.answers.map((a,i)=>{
      const btn=document.createElement('button');
      const pass=i===item.right;
      btn.innerHTML='<b>'+'AB'[i]+'</b><code>'+a+'</code><span></span>';
      btn.onclick=()=>{choice=i;problem();$('#choices').children[i].focus({preventScroll:true})};
      if(choice!==-1){
        btn.className=pass?'pass':'fail';
        btn.querySelector('span').innerHTML=(pass?'FOCUS':tr('Base','原模型'))+icon(pass?'Check':'X');
        btn.setAttribute('aria-pressed',i===choice);
      }
      return btn;
    }));
    const feedback=choice===item.right?tr('Correct! ','答对了！'):
      (choice===-2?'':tr('Not quite. ','再想一下，'))+'AB'[item.right]+tr(' is correct. ',' 才是正确答案。');
    $('#verdict').innerHTML=choice===-1?tr('Two answers from the paper: one from the base LLM, one from FOCUS.','两份答案来自论文，一份出自原模型，另一份出自 FOCUS。'):
      '<b>'+feedback+'</b>'+tr(...item.explain);
    $('#next-case span').textContent=choice===-1?tr('Reveal answers','揭晓答案'):tr('Next example','下一题');
  }
  $$('[data-quiz]').forEach(b=>b.onclick=()=>{quiz=Number(b.dataset.quiz);choice=-1;problem()});
  $('#measures').onclick=event=>{
    const link=event.target.closest('[data-example]');
    if(link){quiz=Number(link.dataset.example);choice=-1;problem()}
  };
  $('#next-case').onclick=()=>{if(choice===-1)choice=-2;else{quiz=(quiz+1)%items.length;choice=-1}problem()};
  new MutationObserver(()=>{render();problem()}).observe(root,{attributes:true,attributeFilter:['lang']});
  problem();
})();
