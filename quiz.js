// Responses and tasks from Appendix H; prompts condensed. No model runs in the browser.
(() => {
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
  const escape=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[c]);
  let quiz=1,choice=-1,shown=-1;
  const still=()=>reduced.matches;
  function problem(){
    const item=items[quiz], fresh=shown!==quiz;
    shown=quiz;
    $$('[data-quiz]').forEach((b,i)=>b.setAttribute('aria-pressed',quiz===i));
    $('#question').textContent=tr(...item.q);
    if(fresh){
      $('#problem').innerHTML=item.prompt.split('\n').map((line,i)=>'<span style="--i:'+i+'">'+(escape(line)||' ')+'\n</span>').join('');
      $('#problem').classList.toggle('math-line',quiz===2);
      $('#problem').classList.remove('typing');void $('#problem').offsetWidth;
      if(!still())$('#problem').classList.add('typing');
    }
    $('#quiz-source').href='FOCUS.pdf#page='+item.page;
    $('#quiz-source').innerHTML=tr('Paper · Figure ','论文 · 图 ')+item.fig+' '+icon('ArrowRight');
    $('#choices').replaceChildren(...item.answers.map((a,i)=>{
      const btn=document.createElement('button');
      const pass=i===item.right;
      btn.innerHTML='<b>'+'AB'[i]+'</b><code>'+escape(a)+'</code><span></span>';
      btn.onclick=()=>{choice=i;problem();$('#choices').children[i].focus({preventScroll:true})};
      if(choice!==-1){
        btn.className=pass?'pass':'fail';
        btn.querySelector('span').innerHTML=(pass?'FOCUS':tr('Base','原模型'))+icon(pass?'Check':'X');
        btn.setAttribute('aria-pressed',i===choice);
      }
      return btn;
    }));
    const buttons=Array.from($('#choices').children);
    if(!still()){
      if(fresh)buttons.forEach((b,i)=>b.animate([{opacity:0,transform:'translateX(18px)'},{opacity:1,transform:'none'}],
        {duration:460,delay:180+i*110,easing:'cubic-bezier(.2,.7,.2,1)',fill:'backwards'}));
      else if(choice!==-1){
        const good=buttons[item.right], picked=buttons[choice];
        good.animate([{boxShadow:'0 0 0 0 color-mix(in srgb,var(--green) 50%,transparent)'},{boxShadow:'0 0 0 14px transparent'}],{duration:760,easing:'ease-out'});
        good.animate([{transform:'scale(1)'},{transform:'scale(1.025)'},{transform:'none'}],{duration:420,easing:'cubic-bezier(.3,1.5,.5,1)'});
        if(choice>=0&&choice!==item.right)picked.animate([{transform:'translateX(0)'},{transform:'translateX(-7px)'},{transform:'translateX(6px)'},{transform:'translateX(-4px)'},{transform:'translateX(2px)'},{transform:'none'}],{duration:460,easing:'ease-out'});
      }
    }
    const feedback=choice===item.right?tr('Correct! ','答对了！'):
      (choice===-2?'':tr('Not quite. ','再想一下，'))+'AB'[item.right]+tr(' is correct. ',' 才是正确答案。');
    $('#verdict').innerHTML=choice===-1?tr('Two answers from the paper: one from the base LLM, one from FOCUS.','两份答案来自论文，一份出自原模型，另一份出自 FOCUS。'):
      '<b>'+feedback+'</b>'+tr(...item.explain);
    if(!still())$('#verdict').animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:420,delay:choice===-1?0:180,easing:'ease-out',fill:'backwards'});
    $('#next-case span').textContent=choice===-1?tr('Reveal answers','揭晓答案'):tr('Next example','下一题');
  }
  $$('[data-quiz]').forEach(b=>b.onclick=()=>{quiz=Number(b.dataset.quiz);choice=-1;problem()});
  $('#next-case').onclick=()=>{if(choice===-1)choice=-2;else{quiz=(quiz+1)%items.length;choice=-1}problem()};
  new MutationObserver(()=>{shown=-1;problem()}).observe(root,{attributes:true,attributeFilter:['lang']});
  problem();
  // Type the first example in when the section scrolls into view.
  new IntersectionObserver((entries,watch)=>{
    if(entries.some(e=>e.isIntersecting)){watch.disconnect();shown=-1;problem()}
  },{threshold:0,rootMargin:'0px 0px -12% 0px'}).observe($('.trial'));
})();
