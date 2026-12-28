(() => {
  const CITIES = [
    { id:'sz', name:'深圳', code:'SZ-2027', sub:'深圳湾霓虹夜' },
    { id:'gz', name:'广州', code:'GZ-2027', sub:'珠江未来红夜' },
    { id:'hz', name:'杭州', code:'HZ-2027', sub:'赛博西湖雷峰塔' },
    { id:'zz', name:'郑州', code:'ZZ-2027', sub:'赛博双塔夜景' },
    { id:'sh', name:'上海', code:'SH-2027', sub:'黄浦江红银夜' },
    { id:'xm', name:'厦门', code:'XM-2027', sub:'厦门湾红夜倒影' },
    { id:'cs', name:'长沙', code:'CS-2027', sub:'湘江橘子洲红夜' },
    { id:'qd', name:'青岛', code:'QD-2027', sub:'青岛湾栈桥焰火' },
    { id:'cq', name:'重庆', code:'CQ-2027', sub:'洪崖洞红夜天际' },
    { id:'wh', name:'武汉', code:'WH-2027', sub:'长江黄鹤楼红夜' }
  ];

  const CITY_IMGS = {"sh_fw": "ny27/cities/sh_fw.webp", "sz": "ny27/cities/sz.webp", "hz": "ny27/cities/hz.webp", "cq_fw": "ny27/cities/cq_fw.webp", "cs": "ny27/cities/cs.webp", "zz_fw": "ny27/cities/zz_fw.webp", "wh": "ny27/cities/wh.webp", "qd_fw": "ny27/cities/qd_fw.webp", "xm": "ny27/cities/xm.webp", "sh": "ny27/cities/sh.webp", "hz_fw": "ny27/cities/hz_fw.webp", "qd": "ny27/cities/qd.webp", "cs_fw": "ny27/cities/cs_fw.webp", "zz": "ny27/cities/zz.webp", "sz_fw": "ny27/cities/sz_fw.webp", "gz": "ny27/cities/gz.webp", "gz_fw": "ny27/cities/gz_fw.webp", "wh_fw": "ny27/cities/wh_fw.webp", "cq": "ny27/cities/cq.webp", "xm_fw": "ny27/cities/xm_fw.webp"};
  const imgCache = {};
  let displayedKey;
  let curCity='sz';try{curCity=localStorage.getItem('ny27:city')||'sz'}catch{}
  if (!CITIES.some(c => c.id === curCity)) curCity = 'sz';
  let isAfterMidnight = false;

  const attempts = Object.create(null);
  const activeKey = () => curCity + (isAfterMidnight ? '_fw' : '');
  function resumeSky() {
    const key = activeKey();
    if (!document.hidden && !imgCache[key]) {
      delete attempts[key];
      getCityImage(key);
    }
  }
  window.addEventListener('online', resumeSky);
  window.addEventListener('pageshow', event => { if (event.persisted) resumeSky(); });
  document.addEventListener('visibilitychange', resumeSky);

  // Preload city images lazily & draw with object-fit: cover
  function getCityImage(key) {
    if (!CITY_IMGS[key]) return null;
    if (imgCache[key]) {
      if (imgCache[key].complete && imgCache[key].naturalWidth) return imgCache[key];
      return null;
    }
    const img = new Image();
    img.onload = () => {
      delete attempts[key];
      if (key === activeKey())
        drawCyberCity(ctx('sky'), W, H, curCity, isAfterMidnight);
    };
    img.onerror = () => {
      delete imgCache[key];
      if (key !== activeKey()) return;
      const count = attempts[key] || 0;
      if (count >= 3) return;
      attempts[key] = count + 1;
      setTimeout(() => {
        if (key === activeKey() && !imgCache[key] && attempts[key] === count + 1)
          getCityImage(key);
      }, 800 * 2 ** count);
    };
    img.src = CITY_IMGS[key];
    imgCache[key] = img;
    return img.complete && img.naturalWidth ? img : null;
  }

  // Horizontal focus for each night/fireworks pair. Keep the landmark
  // clear of the central clock on portrait phones, without moving posters.
  const focus = {
    sz:.99, gz:.29, hz:.89, zz:.145, sh:.53,
    xm:.135, cs:.92, qd:.38, cq:.81, wh:.92
  };
  function drawCyberCity(c, w, h, cityId, festive) {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#070a10';
    c.fillRect(0, 0, w, h);

    const key = cityId + (festive ? '_fw' : '');
    // Keep the last decoded skyline while a new scene is in flight.
    const ready = getCityImage(key);
    if (ready && c.canvas === el('sky')) {
      displayedKey = key;
      c.canvas.dataset.rendered = key;
    }
    const img = ready || imgCache[displayedKey];
    if (img) {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const scale = Math.max(w / iw, h / ih);
      const dw = iw * scale, dh = ih * scale;
      const portrait = c.canvas === el('sky') && w < h && w <= 720;
      const anchor = portrait ? focus[cityId] : 0.5;
      const dx = (w - dw) * anchor, dy = (h - dh) * 0.5;
      c.drawImage(img, dx, dy, dw, dh);
    } else {
      // Fallback dark crimson-obsidian gradient while decoding
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#070a12');
      g.addColorStop(0.6, '#1a0a16');
      g.addColorStop(1, '#070a10');
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    }

    // Subtle readability vignette behind center hero & top bar
    const topV = c.createLinearGradient(0, 0, 0, h * 0.22);
    topV.addColorStop(0, 'rgba(7,10,16,0.58)');
    topV.addColorStop(1, 'transparent');
    c.fillStyle = topV;
    c.fillRect(0, 0, w, h * 0.22);

    const midV = c.createRadialGradient(w * 0.5, h * 0.34, 10, w * 0.5, h * 0.34, Math.max(w, h) * 0.44);
    midV.addColorStop(0, 'rgba(7,10,16,0.44)');
    midV.addColorStop(0.65, 'rgba(7,10,16,0.18)');
    midV.addColorStop(1, 'transparent');
    c.fillStyle = midV;
    c.fillRect(0, 0, w, h);
  }

  window.landscape = (c, w, h) => drawCyberCity(c, w, h, curCity, isAfterMidnight);

  // A poster always uses the festive version of the selected city, independently of the countdown.
  window.drawPosterCity = async (c) => {
    const city = curCity, key = city + '_fw';
    const image = getCityImage(key) || imgCache[key];
    await image.decode();
    drawCyberCity(c, c.canvas.width, c.canvas.height, city, true);
  };

  function renderCityBar() {
    const bar = el('cityBar');
    if (!bar) return;
    bar.innerHTML = CITIES.map((c, idx) => {
      const slash = idx > 0 ? '<span class="city-slash">/</span>' : '';
      return `${slash}<button type="button" class="${c.id === curCity ? 'on' : ''}" data-c="${c.id}">${c.name}</button>`;
    }).join('');
    bar.querySelectorAll('button').forEach(b => b.onclick = () => {
      curCity = b.dataset.c;
      try { localStorage.setItem('ny27:city', curCity); } catch (e) {}
      const x=bar.scrollLeft;renderCityBar();bar.scrollLeft=x;
      drawCyberCity(ctx('sky'), W, H, curCity, isAfterMidnight);
      const info = CITIES.find(x => x.id === curCity);
      if (typeof toast === 'function') toast(`已切换至 ${info.name} · ${info.sub}`);
    });
  }
  renderCityBar();
 let warming;
 function paint(){
 const ms=target-Date.now();
 if(ms>0 && ms<=60000 && warming!==curCity){
   warming=curCity;
   getCityImage(curCity+'_fw');
 }
 const key=curCity+(ms<=0?'_fw':'')
 isAfterMidnight=key.endsWith('_fw');document.body.classList.toggle('after-midnight',isAfterMidnight)
 if(el('sky').dataset.scene!==key){
 el('sky').dataset.scene=key
 drawCyberCity(ctx('sky'),W,H,curCity,isAfterMidnight)
 }
 }
 paint();setInterval(paint,120)
})();
