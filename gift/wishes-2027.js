// Realtime carries only invalidations. Never render an untrusted broadcast payload.
(()=>{
  const consent=el('publish'), status=el('scope'), button=$('form button');
  const topic='realtime:brainyxia-2027', seen=new Set();
  let key, socket, retry, beat, deadline, pending, attempt=0, generation=0, ready=false;
  const base='https://rezqqvbuhiyzulicjstd.supabase.co';
  const active=()=>dan&&!view&&!document.hidden&&navigator.onLine;
  function label(){
    consent.disabled=!!button.disabled;
    el('publishNote').hidden=!consent.checked;
    button.textContent=consent.checked?'公开发送':'✧　仅本机放飞';
    status.textContent=ready?'公开弹幕在线':dan?'实时接收未连接':'已关闭弹幕显示';
  }
  const privateKey='ny27:private-wishes';
  consent.checked=store27.getItem(privateKey)!=='1';
  consent.onchange=()=>{
    store27.setItem(privateKey,consent.checked?'0':'1');
    label();
  };
  async function rpc(body){
    const response=await fetch(base+'/rest/v1/rpc/ny2027',{
      method:'POST',headers:{apikey:key,'Content-Type':'application/json'},
      body:JSON.stringify(body),signal:AbortSignal.timeout(7000)
    });
    if(!response.ok) throw Error();
    return response.json();
  }
  // Stagger catch-up so twelve messages don't occupy five lanes at once.
  const backlog=[];
  let drainTimer;
  window.presets2027?.setBusyCheck(()=>button.disabled||backlog.length>0||!!drainTimer);
  function drain(){
    if(!backlog.length){drainTimer=null;return}
    if(!active()){backlog.length=0;drainTimer=null;return}
    show(backlog.shift(),false);
    drainTimer=setTimeout(drain,1400);
  }
  function receive(row,own=false){
    if(!Number.isSafeInteger(row?.id)||typeof row.nick!=='string'||typeof row.wish!=='string')throw Error();
    if(seen.has(row.id))return;
    seen.add(row.id);
    if(seen.size>100)seen.delete(seen.values().next().value);
    const text=row.nick+' ✦ '+row.wish;
    if(own){if(!view)show(text);return}
    backlog.push(text);
    if(backlog.length>12)backlog.shift();
    if(!drainTimer)drain();
  }
  $('form').onsubmit=async e=>{
    e.preventDefault();
    const nickname=el('nick').value.trim()||'追星人', blessing=el('wish').value.trim();
    if(button.disabled)return;
    if(!blessing)return toast('请先写下愿望');
    window.presets2027?.yieldToHuman();
    if(!consent.checked){
      show(nickname+' ✦ '+blessing);
      el('wish').value='';
      return toast('仅本机可见');
    }
    if(!navigator.onLine)return toast('网络未连接，未发送');
    button.disabled=consent.disabled=true;
    try{
      try{await loadConfig()}catch{return toast('公开服务暂不可用，未发送')}
      const row=await rpc({action:'publish',nickname,blessing});
      if(row==='busy')return toast('未公开，发送频繁或重复，请稍后再试');
      if(row==='invalid')return toast('未公开，请检查长度、链接或不当用语');
      receive(row,true);
      if(el('wish').value.trim()===blessing)el('wish').value='';
      toast('已公开发送');
    }catch{
      toast('公开结果未知，可能已发送，不会自动重发');
      restart(true);
    }finally{button.disabled=false;label()}
  };
  function restart(failed=false){
    const id=++generation;
    clearTimeout(retry); clearTimeout(deadline); clearTimeout(pending); clearInterval(beat);
    socket?.close(); socket=null; ready=false; label();
    if(!active()){clearTimeout(drainTimer);drainTimer=null;backlog.length=0;return}
    const delay=failed?Math.min(60000,2000*2**Math.min(5,attempt++))+Math.random()*1000:0;
    retry=setTimeout(()=>connect(id).catch(()=>{if(id===generation)restart(true)}),delay);
  }
  async function loadConfig(){
    if(!key){
      const config=await (await fetch('/api/supabase-config',{signal:AbortSignal.timeout(7000)})).json();
      if(config.supabaseUrl!==base||!config.supabaseAnonKey)throw Error();
      key=config.supabaseAnonKey;
    }
  }
  async function connect(id){
    await loadConfig();
    if(id!==generation)return;
    const ws=socket=new WebSocket(base.replace('https:','wss:')+'/realtime/v1/websocket?vsn=1.0.0&apikey='+encodeURIComponent(key));
    const fail=()=>{if(generation===id)restart(true)};
    const send=(topic,event,payload,ref)=>ws.send(JSON.stringify({topic,event,payload,ref}));
    let ref=1, waiting=false, running=false, again=false;
    async function sync(){
      pending=null;
      if(running){again=true;return}
      running=true;
      try{
        const rows=await rpc({action:'recent'});
        if(generation!==id)return;
        if(!Array.isArray(rows))throw Error();
        rows.slice(0,12).reverse().forEach(row=>receive(row));
        ready=true; attempt=0; label();
        running=false;
        if(again){again=false;pending=setTimeout(sync,1500)}
      }catch{fail()}
    }
    deadline=setTimeout(fail,10000);
    ws.onclose=ws.onerror=fail;
    ws.onopen=()=>send(topic,'phx_join',{config:{broadcast:{self:false,ack:false},presence:{enabled:false},postgres_changes:[],private:false}},'1');
    ws.onmessage=e=>{
      if(id!==generation)return;
      try{
        const m=JSON.parse(e.data);
        if(['phx_error','phx_close'].includes(m.event)||m.payload?.status==='error')return fail();
        if(m.event==='phx_reply'&&m.ref==='1'&&m.payload.status==='ok'){
          clearTimeout(deadline);
          sync();
          beat=setInterval(()=>{
            if(waiting||ws.readyState!==1)return fail();
            waiting=true;send('phoenix','heartbeat',{},String(++ref));
          },25000);
        }else if(m.event==='phx_reply'&&m.ref===String(ref))waiting=false;
        else if(m.event==='broadcast'&&m.payload?.event==='refresh'&&!pending)pending=setTimeout(sync,1200);
      }catch{fail()}
    };
  }
  for(const event of ['online','offline','pageshow'])addEventListener(event,()=>restart());
  document.addEventListener('visibilitychange',()=>restart());
  for(const b of all('nav button,#toggle'))b.addEventListener('click',()=>restart());
  restart();
})();
