// Static text only. Positions are the original one-based source numbers.
(()=>{
  const stream=el('stream'), real=new Set(), preview=new Set();
  let pool, timer, lane=0, busy=()=>false, away=false, previous;
  const active=()=>pool&&dan&&!view&&!document.hidden&&!away;
  const remaining=()=>(sim||target)-Date.now();
  function eligible(n,ms){
    if(n===25)return ms>0&&ms<=3000;
    if(n===23||n===24)return ms>3000&&ms<=60000;
    if(n===9)return ms>60000&&ms<=600000;
    if(n===21||n===22)return ms>0&&ms<=600000;
    if([4,6,7,10,11,12,14,30,40,98,111].includes(n))return ms>0&&ms<=21600000;
    if([5,16,43,44,45,94].includes(n))return ms>0;
    if(n===27||n===29)return ms<=0&&ms>-10000;
    if(n===26)return ms<=0&&ms>-3600000;
    if(n===32)return ms<=0&&ms>-86400000;
    if(n===125)return ms<345600000;
    if(n===95||n===223)return ms>-14*86400000;
    return true;
  }
  // Draw uniformly from unused positions. Keep history across phase changes.
  function draw(ms){
    const played=sim?preview:real;
    const available=pool.filter(n=>eligible(n,ms));
    let choices=available.filter(n=>!played.has(n));
    if(!choices.length){
      played.clear();
      choices=available.filter(n=>n!==previous);
    }
    const special=choices.filter(n=>[23,24,25,26,27,29].includes(n));
    if(special.length)choices=special;
    const n=choices[Math.floor(Math.random()*choices.length)];
    played.add(n);
    return previous=n;
  }
  function schedule(){
    clearTimeout(timer);
    if(!active())return;
    const ms=remaining();
    // Land one regular slot in the final three seconds, without a double burst.
    let delay=3000+Math.random()*3000;
    if(ms>9000&&ms<=12000)delay=3000+Math.random()*(ms-9000);
    if(ms>6000&&ms<=9000)delay=Math.min(6000,ms-3000+Math.random()*300);
    if(ms>3000&&ms<=6000)delay=3000;
    timer=setTimeout(play,delay);
  }
  function play(){
    if(!active())return;
    if(!busy()&&!stream.querySelector('div:not(.preset)')){
      const ms=remaining(), n=draw(ms);
      const node=document.createElement('div'), badge=document.createElement('span');
      node.className='preset';
      badge.textContent='跨年寄语';
      node.append(badge,document.createTextNode(texts[n-1]));
      node.style.top=(W<700?16:10)+lane++%5*7+'%';
      if(n===25){
        stream.querySelectorAll('.preset').forEach(other=>other.remove());
        node.style.top=(document.querySelector('header').getBoundingClientRect().bottom+4)+'px';
        node.classList.add('final-count');
      }
      node.onanimationend=()=>node.remove();
      stream.append(node);
      if(ms>0&&!eligible(n,0))setTimeout(()=>node.remove(),Math.min(ms,14000));
    }
    schedule();
  }
  function reset(){
    stream.querySelectorAll('.preset').forEach(node=>node.remove());
    schedule();
  }
  window.presets2027={yieldToHuman:reset,setBusyCheck:fn=>busy=fn};
  for(const b of all('nav button,#toggle'))b.addEventListener('click',reset);
  el('preview').addEventListener('click',()=>{preview.clear();reset()});
  document.addEventListener('visibilitychange',reset);
  addEventListener('pagehide',()=>{away=true;reset()});
  addEventListener('pageshow',()=>{away=false;reset()});
  let texts;
  fetch('danmaku-2027.json').then(r=>{
    if(!r.ok)throw Error();
    return r.json();
  }).then(({items})=>{
    const values=items.map(item=>item.text);
    if(values.length!==260||new Set(values).size!==260||
       values.some(v=>typeof v!=='string'||!v.trim()))return;
    texts=values;
    pool=values.map((_,i)=>i+1);
    schedule();
  }).catch(()=>{}); // Optional decoration must never block live wishes.
})();
