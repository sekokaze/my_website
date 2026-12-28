(() => {
  'use strict';
  let selected = -1,
    tab = 0,
    session = new Map(),
    normal;
  const mem = {
    getItem: (k) => session.get(k) ?? null,
    setItem: (k, v) => session.set(k, String(v)),
    removeItem: (k) => session.delete(k),
  };
  try {
    normal = localStorage;
    normal.setItem('ny27:version', '1');
  } catch {
    normal = mem;
  }
  window.store27 = {
    getItem(k) {
      try {
        return mem.getItem(k) ?? normal.getItem(k);
      } catch {
        return mem.getItem(k);
      }
    },
    setItem(k, v) {
      try {
        normal.setItem(k, v);
      } catch {
        mem.setItem(k, v);
        el('identity').querySelector('small').textContent = '存储空间不足，新增记录仅本次有效';
      }
    },
  };
  const nameKey = 'ny27:name',
    hour = 3600000,
    hidden27 = [110, 112, 114, 116, 118],
    names = ['爆单幸存者', 'Q4 爆单防线', '亚马逊勇者'];
  let who = store27.getItem(nameKey) || '星旅人' + Math.floor(1000 + R() * 9000);
  store27.setItem(nameKey, who);
  function storageKey(k) {
    return JSON.stringify(['ny27', who, k]);
  }
  function get(k) {
    try {
      const a = JSON.parse(store27.getItem(k));
      return Array.isArray(a) ? a : [];
    } catch {
      return [];
    }
  }
  function put(k, v) {
    store27.setItem(k, JSON.stringify(v));
  }
  function btn(node, v, fn, cls = '') {
    let b = document.createElement('button');
    b.textContent = v;
    b.onclick = fn;
    b.className = cls;
    node.append(b);
    return b;
  }
  function identity() {
    const bar = el('identity');
    bar.innerHTML = '<label>本机昵称　<input maxlength=16></label><small></small>';
    const input = bar.querySelector('input');
    input.value = who;
    input.onchange = () => {
      who = input.value.trim() || who;
      input.value = who;
      store27.setItem(nameKey, who);
      selected = -1;
      refresh();
    };
    bar.lastChild.textContent = normal === mem ? '仅本次有效' : '签册留在本机 · 公开上榜需另行确认';
  }
  const bj = (t) => new Date(t + 8 * hour).toISOString().slice(0, 16).replace('T', ' '),
    closed = () => Date.now() >= target;
  function listKey() {
    return storageKey('draws');
  }
  function pickCard() {
    let a = get(listKey()),
      t = Date.now(),
      h = Math.floor(t / hour);
    if (a.some((x) => x.h === h)) return;
    let pool = cards.map((_, i) => i),
      fresh = pool.filter((i) => !a.some((x) => x.i === i));
    if (fresh.length) pool = fresh;
    let i = pool[Math.floor(R() * pool.length)];
    a = a.filter((x) => x.i !== i);
    a.unshift({ i, h, t });
    put(listKey(), a);
    selected = i;
    book();
    burst(W / 2, H * 0.42, 170);
  }
  el('draw').onclick = () =>
    navigator.locks ? navigator.locks.request(listKey(), pickCard) : pickCard();
  function book() {
    let a = get(listKey()),
      ids = [...new Set(a.map((x) => x.i))],
      p = el('paper'),
      r = el('rare'),
      history = el('history');
    if (!ids.includes(selected)) selected = ids[0] ?? -1;
    let c = cards[selected],
      special = hidden27.includes(selected);
    el('save').hidden = !c;
    p.innerHTML = c
      ? '<center>' +
        c[0] +
        '　·　' +
        String(selected + 1).padStart(3, '0') +
        (special ? '　✦ 隐藏签' : '') +
        '<h2>' +
        c[1] +
        '</h2></center><p>' +
        c[2].slice(3).replace('。', '。<br>') +
        '</p>' +
        c.slice(3).join('\n\n')
      : '<center style="font:76px serif;color:#ffdc97;padding:35px 0">福</center><center>静心许愿，翻开新年的第一份惊喜。</center>';
    r.textContent =
      '✦　隐藏签　' + ids.filter((i) => hidden27.includes(i)).length + ' / 5　·　藏在十支彩蛋中';
    el('progress').textContent = '我的签册　' + ids.length + ' / 120　·　查看往签';
    history.replaceChildren();
    for (let i of ids)
      btn(
        history,
        (hidden27.includes(i) ? '✦ ' : '') +
          (i + 1) +
          ' ' +
          cards[i][1] +
          ' · ' +
          bj(a.find((x) => x.i === i).t).slice(5),
        () => {
          selected = i;
          book();
          el('book').scrollIntoView();
        },
      );
    if (c)
      el('save').onclick = () =>
        poster27(
          c[1],
          c[0] + '  /  ' + (selected + 1) + (special ? '  ✦ 隐藏签' : ''),
          c.slice(2),
          a.find((x) => x.i === selected).t,
          false,
        );
    styleBook();updateTime();
  }
  let frozen;
  function updateTime() {
    let t = Date.now(),
      left = 3600 - (Math.floor(t / 1000) % 3600),
      lock = get(listKey()).some((x) => x.h === Math.floor(t / hour));
    el('wait').textContent = lock
      ? '距下一签　' + pad(Math.floor(left / 60)) + ':' + pad(left % 60)
      : '本时段可抽 1 次';
    el('draw').disabled = lock;
    if (frozen !== closed()) {
      frozen = closed();
      sync();
    }
  }
  function scoreKey(i) {
    return 'ny27:v2:rank:' + i;
  }
  function cmp(i, a, b) {
    return i === 1 ? b.n - a.n || b.hp - a.hp : b.n - a.n;
  }
  function metric(i, x, legacy = false) {
    return i === 0
      ? 'GMV $' + x.n.toLocaleString()
      : i === 1
        ? x.n + ' 波 · 健康 ' + x.hp + '/20'
        : !legacy ? x.n + ' 探索分' : x.role + ' · $' + x.n.toLocaleString();
  }
  let historyMode = false, serverClosed = false,
    serial = 0,
    online = false,
    board = [];
  function render() {
    const rows = el('rows');
    rows.replaceChildren();
    if (!board.length && online) rows.textContent = '✧　等待首位挑战者　✧';
    for (const x of board) {
      let d = document.createElement('div');
      d.textContent = '第 ' + x.place + ' 名　' + x.who + ' #' + x.tag + '　' + metric(tab, x, historyMode);
      rows.append(d);
    }
    el('cut').textContent =
      (historyMode ? '旧版成绩 · 只读' : serverClosed ? '榜单已冻结，仍可练习' : '北京时间 2027/01/01 00:00 截止') +
      ' · ' +
      (online ? '每 20 秒刷新' : '未连接，成绩可能不是最新');
  }
  async function requestBoard(i, entry, legacy = false) {
    const response = await fetch('/api/ny27-board?game=' + i + (legacy ? '' : '&v=2'), {
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
      ...(entry
        ? {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(entry),
          }
        : {}),
    });
    const data = await response.json();
    if (!response.ok && data !== 'cookies' && data !== 'invalid') throw Error();
    return data;
  }
  async function sync() {
    if (el('arcade').hidden || document.hidden) return;
    const id = ++serial,
      i = tab;
    try {
      const data = await requestBoard(i, null, historyMode);
      if (!Array.isArray(data.rows)) throw Error();
      if (id !== serial || i !== tab) return;
      board = data.rows;
      online = true;
      if (!historyMode) serverClosed = data.closed;
    } catch {
      if (id !== serial || i !== tab) return;
      online = false;
    }
    render();
  }
  all('#editions button').forEach((b,index) => b.onclick = () => {
    historyMode = index === 1;
    boards();
  });
  function boards() {
    all('#editions button').forEach((b,i) => b.setAttribute('aria-pressed', String(historyMode === (i === 1))));
    frozen = closed();
    el('tabs').replaceChildren();
    names.forEach((name, i) =>
      btn(
        el('tabs'),
        name,
        () => {
          tab = i;
          boards();
        },
        tab === i ? 'gold' : '',
      ),
    );
    el('rule').textContent =
      (historyMode ? ['按 GMV 排名', '先比守住波数，再比剩余健康', '仅通关入榜 · 分职业比结余现金流'] :
        ['五位侠客同榜 · 按本局 GMV，满 180 秒进入无尽模式',
         '三图连续闯关 · 按完整守住的波数，再比剩余健康，过第 4、8 波换图',
         '港城探索 · 每个目标只计一次，宝匣 10、救援 20、支线 50、隐藏首领 100 分，银两不计'])[tab] +
      ' · 同分并列';
    board = [];
    online = false;
    el('rows').textContent = '正在读取公开榜…';
    el('cut').textContent = '';
    sync();
  }
  setInterval(sync, 20000);
  addEventListener('online', sync);
  addEventListener('offline', () => {
    serial++;
    const output = el('player').querySelector('iframe')?.contentDocument?.querySelector('#round-result span');
    if (output && !output.textContent) output.textContent='已离线，联网后可手动提交';
    online = false;
    render();
  });
  document.addEventListener('visibilitychange', sync);
  all('nav button')[3].addEventListener('click', sync);
  el('player').addEventListener('close', sync);
  // Returning to the same expedition may reopen its report without changing the score.
  const published = new WeakMap();
  function offer(note, i, x) {
    if (i === 2 && (published.get(note.ownerDocument) || 0) >= x.n) {
      note.append(' 此探索进度已提交，取得新进展后可再次公开');
      return;
    }
    const doc = note.ownerDocument,
      label = doc.createElement('small'),
      check = doc.createElement('input');
    label.style = 'display:block;color:#fff;font-size:13px;line-height:1.6;margin:10px auto 4px';
    check.type = 'checkbox';
    check.style = 'width:18px;height:18px;vertical-align:middle;accent-color:#d79e39';
    label.append(
      check,
      ' 同意将「' +
        who +
        '」、榜单编号及本局成绩长期保存到 Supabase，所有访客可见。请勿填写隐私。',
    );
    note.append(label);
    const info = doc.createElement('span');
    info.style = 'display:block;font-size:13px';
    const send = btn(note, '公开本局成绩', async () => {
      if (!check.checked || send.disabled) return;
      send.disabled = check.disabled = true;
      info.textContent = '提交中…';
      try {
        const r = await requestBoard(i, {
          consent: true,
          nick: who,
          points: x.n,
          hp: x.hp,
          explore: x.explore,
          win: x.win,
          kills: x.kills,
          seconds: x.time,
        });
        if (r === 'closed') {
          serverClosed = true;
          info.textContent = '已截榜，本局仅练习';
          return;
        }
        if (r.status === 'saved' || r.status === 'kept') {
          if (i === 2) published.set(doc, x.n);
          info.textContent = (r.status === 'saved' ? '已公开 · ' : '已保留公开最佳 · ') + '#' + r.tag;
          sync();
          return;
        }
        info.textContent =
          r === 'busy'
            ? '提交频繁，请稍后再试'
            : r === 'cookies'
              ? '请启用 Cookie 并重新进入游戏厅'
              : '未通过校验，请检查昵称与成绩';
      } catch {
        info.textContent = '连接中断，结果未确认。可重试，不会重复上榜。';
      }
      check.disabled = false;
      send.disabled = !check.checked;
    });
    send.style =
      'background:#15334d;color:#ffe19c;border:1px solid #ecbe74;border-radius:24px;padding:9px 18px;margin:6px auto;cursor:pointer';
    send.disabled = true;
    send.style.opacity = 0.5;
    check.onchange = () => {
      send.disabled = !check.checked;
      send.style.opacity = check.checked ? 1 : 0.5;
    };
    note.append(info);
    if (!navigator.onLine) info.textContent = '公开榜暂未连接，联网后可手动提交';
  }
  window.record2027v2 = function (w, b, s, x) {
    if (w !== el('player').querySelector('iframe')?.contentWindow) return;
    let i = (tab = names.indexOf(el('gameName').textContent));
    if (i < 0) return;
    historyMode = false;
    let t = Date.now(),
      k = scoreKey(i),
      a = get(k),
      prev = a.find((y) => y.who === who && x.role === y.role),
      status = serverClosed
        ? '截止后练习'
        : !x.n
          ? '零分练习'
          : prev && cmp(i, x, prev) >= 0
            ? '保留原最佳'
            : '本机最佳';
    if (status === '本机最佳') {
      put(k, [...a.filter((y) => y !== prev), { ...x, who, t }]);
    }
    boards();
    let summary = who + ' · ' + status + '\n' + s;
    b.onclick = async () => {
      try {
        await navigator.clipboard.writeText(summary);
        b.textContent = '✓ 已复制战绩';
      } catch {
        b.textContent = '复制失败，点此重试或保存海报';
      }
    };
    b.ownerDocument.getElementById('round-result')?.remove();
    b.dataset.copyLabel ||= b.textContent;
    b.textContent = b.dataset.copyLabel;
    let note = b.ownerDocument.createElement('p');
    note.id = 'round-result';
    note.style = 'color:#ffda95;margin:10px 0;text-align:center';
    note.textContent = status + '　' + metric(i, x);
    (i === 2 ? b.parentElement : b).before(note);
    btn(
      note,
      '保存战绩海报',
      () =>
        poster27(
          names[i],
          i === 2 ? '港城探索' : x.win ? '挑战成功' : '再接再厉',
          [
            x.title,
            metric(i, x),
            i === 0
              ? '坚持 ' + x.time + ' 秒 · 击退 ' + x.kills + ' 只'
              : i === 1
                ? '击退 ' + x.kills + ' 个威胁'
                : '匣 ' + x.explore[0] + ' · 救 ' + x.explore[1] + ' · 支线 ' + x.explore[2] + ' · 首领 ' + x.explore[3],
            status,
          ],
          t,
          true,
        ),
      'wave-btn',
    ).style =
      'display:block;margin:10px auto;padding:12px 22px;border-radius:25px;border:0;background:#ffda95;color:#251235;font-weight:bold';
    if (serverClosed) note.append(' 已截榜，本局仅练习');
    else if (x.n > 0) offer(note, i, x);
    else note.append([' 击退敌人后可上榜',' 完整守住一波后可上榜',' 寻宝、救援、交支线或击败隐藏首领后可上榜'][i]);
  };
  function poster27(title, tag, lines, t, score) {return quizPoster(title,tag,lines,t,score)}
  function refresh() {
    book();
    boards();
  }
window.__NY27_MBTI_PORTRAITS={"EARD": "ny27/mbti/EARD.webp", "EARV": "ny27/mbti/EARV.webp", "EASD": "ny27/mbti/EASD.webp", "EASV": "ny27/mbti/EASV.webp", "EORD": "ny27/mbti/EORD.webp", "EORV": "ny27/mbti/EORV.webp", "EOSD": "ny27/mbti/EOSD.webp", "EOSV": "ny27/mbti/EOSV.webp", "IARD": "ny27/mbti/IARD.webp", "IARV": "ny27/mbti/IARV.webp", "IASD": "ny27/mbti/IASD.webp", "IASV": "ny27/mbti/IASV.webp", "IORD": "ny27/mbti/IORD.webp", "IORV": "ny27/mbti/IORV.webp", "IOSD": "ny27/mbti/IOSD.webp", "IOSV": "ny27/mbti/IOSV.webp"};
  let posterRequest = 0;
  const quizPoster = async (title, tag, lines, t, score) => {
    const id = ++posterRequest, dialog = el('photo'), status = dialog.querySelector('[role=status]');
    dialog.classList.add('busy');
    status.hidden = false;
    status.textContent = '正在载入城市焰火…';
    $('#photo img').removeAttribute('src');
    $('#photo a').removeAttribute('href');
    dialog.showModal();
    const canvas = document.createElement('canvas'); canvas.width = 1080; canvas.height = 1620;
    const c = canvas.getContext('2d');
    try {
      await drawPosterCity(c);
    } catch {
      if (id === posterRequest) status.textContent = '城市焰火载入失败，请关闭后重新生成';
      return;
    }
    if (id !== posterRequest || !dialog.open) return;
    c.fillStyle = 'rgba(10,14,22,0.88)'; c.fillRect(68, 150, 944, 1310);
    c.strokeStyle = '#ff1f3d'; c.lineWidth = 4; c.strokeRect(48, 48, 984, 1524);
    c.strokeStyle = 'rgba(34,229,255,0.45)'; c.lineWidth = 1.5; c.strokeRect(64, 64, 952, 1492);
    c.fillStyle = '#d9162e'; c.fillRect(260, 118, 560, 62);

    function pline(s, y, n, color = '#f8fafc') {
      c.textAlign = 'center'; c.fillStyle = color;
      c.font = 'bold ' + n + 'px "PingFang SC","Microsoft YaHei",sans-serif';
      c.fillText(s, 540, y, 860);
    }
    pline('BRAINYXIA  ·  2027 跨年盛典', 159, 28, '#ffffff');
    pline('✦  ' + tag + '  ✦', 286, 34, '#22e5ff');
    pline(title, 392, 68, '#ffffff');
    pline(who + '  ·  北京 ' + bj(t), 468, 28, '#cbd5e1');
    c.strokeStyle = 'rgba(255,31,61,0.5)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(180, 514); c.lineTo(900, 514); c.stroke();

    if(score){
      lines.forEach((s,i)=>pline(s,640+i*128,[46,60,36,32][i]||30,i===1?'#ff3b5c':'#f1f5f9'))
      pline('跨年战绩 · 仅供娱乐',1240,32,'#22e5ff')
    }else{
      let y = 576;
      lines.forEach((s, i) => {
        let chars = Array.from(s), n = i === 0 ? 32 : 28;
        while (chars.length) { pline(chars.splice(0, i === 0 ? 22 : 26).join(''), y, n, i ? '#e2e8f0' : '#ff4d6a'); y += 46; }
        y += 26;
      });
    }
    pline('BrainyXia 头脑风暴科技 · 跨境聊聊群 2027', 1408, 26, '#ff4d6a');
    pline('十城跨年 · 仅供娱乐', 1510, 24, '#94a3b8');
    const a = $('#photo a'); a.href = $('#photo img').src = canvas.toDataURL(); a.download = title + '-2027赛博贺岁.png';
    status.hidden = true;
    dialog.classList.remove('busy');
  };

// 50-Question Cross-Border MBTI Engine + 16 Character SVG Portraits
(() => {
  // 50 Real Amazon/Cross-Border Questions — each expanded into 4 nuanced A/B/C/D choices!
  const Q50 = [
    // E vs I (1-13)
    { q:'1. 刚加入一个高价值跨境交流群，你通常会？', a:'立刻主动自我介绍并抛个实战话题破冰', b:'先发个红包/表情包混个脸熟，顺便聊聊近况', c:'先看半天精华帖，遇到刚好懂的问题再礼貌回复', d:'彻底潜水爬楼三天，把人脉和干货摸透再说', dA:{E:3}, dB:{E:2,V:1}, dC:{I:2,D:1}, dD:{I:3} },
    { q:'2. 看到同行在群里晒出单日爆单截图，你的第一反应？', a:'马上恭喜并追问打法，热闹互动吸一波好运', b:'点赞接好运，顺手聊聊自己最近的类目节奏', c:'默默记下他的出单节点，回头翻自己后台对比', d:'波澜不惊，暗自算了一下他的真实结算净利润', dA:{E:3}, dB:{E:2,R:1}, dC:{I:2,S:1}, dD:{I:3,D:1} },
    { q:'3. 遇到棘手的亚马逊新规（如 75 字符标题），你会？', a:'立刻在跨境聊聊群 @懒人哥 和大家一起讨论拆解', b:'先在群里搜聊天记录，再发自己理解请大家把关', c:'先自己读完英文公告，再把总结丢给 AI 校对', d:'关门自己研究透底层规则并测完 2 条链接再出声', dA:{E:3}, dB:{E:2,S:1}, dC:{I:2,A:1}, dD:{I:3,O:1} },
    { q:'4. 参加深圳/广州的线下跨境大会（如 12·20 大会）时，你更享受？', a:'满场换微信、跟老友新友吃宵夜聊到凌晨两点', b:'重点听几场干货，中场休息和周边同行热络交流', c:'专注记满干货笔记，只深聊 1–2 位同频核心大佬', d:'安静坐在后排吸收精华，散场直接回酒店消化复盘', dA:{E:3}, dB:{E:2,O:1}, dC:{I:2,D:1}, dD:{I:3} },
    { q:'5. 团队或个人做出一条 Best Seller 链接后，你更倾向？', a:'做一场脱敏复盘分享，顺势扩大个人和团队 IP', b:'在小圈子群里请大家喝奶茶，交流几个踩坑点', c:'只跟最铁的 1–2 个合伙人内部庆祝并立刻布局二款', d:'彻底藏锋，继续用“即将被淘汰的运营助理”当昵称', dA:{E:3,V:1}, dB:{E:2}, dC:{I:2,S:1}, dD:{I:3} },
    { q:'6. 面对 2027 年的业务形态，你最向往哪一种？', a:'带一支充满活力的精锐团队，热热闹闹冲千万美金', b:'和 3–4 位互补合伙人共创（像头脑风暴一样分工）', c:'带 1–2 个得力助手，其余重复工作全交给 AI 跑', d:'极致超级个体 + 全自动 Skill 军团，安静高效赚大钱', dA:{E:3,R:1}, dB:{E:2,S:1}, dC:{I:2,A:1}, dD:{I:3,A:1} },
    { q:'7. 晚上 10 点突然冒出一个绝妙选品点子，你会？', a:'马上语音拉搭档或群友头脑风暴半小时', b:'先在群里隐晦问一句大家对这个大类目的看法', c:'自己打开卖家精灵/西柚查完市场数据再睡', d:'立刻写进私密备忘录，明早冷静按毛利表逐项否决', dA:{E:3}, dB:{E:2,D:1}, dC:{I:2,A:1}, dD:{I:3,S:1} },
    { q:'8. 对于知识星球、直播分享这类学习形式，你更偏爱？', a:'蹲守直播间实时发弹幕、举手连麦问个明白', b:'边听直播边在群里和大家同步吐槽、记重点', c:'等文字精华/思维导图出来，自己系统归档吸收', d:'只挑最痛的 1 个模块看倍速回放，立刻拿去实操', dA:{E:3}, dB:{E:2}, dC:{I:2,D:1}, dD:{I:3,O:1} },
    { q:'9. 供应链工厂报价偏高时，你最拿手的谈判方式？', a:'直接飞去工厂喝茶吃饭，靠人情与长期规划谈降价', b:'约老板视频聊透彼此难处，用双赢返利方案降本', c:'甩出 5 家同行报价与工艺拆解表，理性逐项压价', d:'不废话，默默开发 2 家备选新厂用真实订单倒逼降价', dA:{E:3,O:1}, dB:{E:2,S:1}, dC:{I:2,D:1}, dD:{I:3,R:1} },
    { q:'10. 跨年夜晚上，你最舒服的跨年方式是？', a:'在群里抢红包、刷弹幕、跟同行一起喊 3-2-1', b:'约几个跨境好友吃火锅打麻将，顺便逛逛跨年网站', c:'陪家人吃完饭，安静上来抽支运势签、打两把游戏', d:'泡杯茶一个人安静写完 2027 战略复盘，早睡早起', dA:{E:3}, dB:{E:2,V:1}, dC:{I:2}, dD:{I:3,S:1} },
    { q:'11. 一个广告或合规难题卡住你两小时，你会？', a:'立刻摇人！找懂行的同行语音 10 分钟找突破口', b:'把脱敏截图发到群里集思广益，看大家怎么判断', c:'把报错和数据喂给 AI 反复追问，自己交叉验证', d:'关掉所有弹窗通知，一个人死磕底层逻辑直到跑通', dA:{E:3}, dB:{E:2,D:1}, dC:{I:2,A:1}, dD:{I:3} },
    { q:'12. 关于做个人自媒体（公众号/小红书/视频号），你的态度？', a:'非常想做！输出倒逼输入还能链接客户与大卖资源', b:'有空就偶尔写写复盘随笔，不强求流量顺其自然', c:'只看不发，把同行好内容都收进自己的知识库', d:'完全没兴趣，精力 100% 押在亚马逊店铺净利润上', dA:{E:3,V:1}, dB:{E:2}, dC:{I:2,A:1}, dD:{I:3,S:1} },
    { q:'13. 友群（双V/西西/流浪群）和跨境聊聊群搞跨年联动，你会？', a:'积极冲榜晒海报、四处串门认识新圈子的高手', b:'在自家聊聊群里热闹互动，顺手逛逛友群彩蛋', c:'悄悄点进去把小游戏和人格测试刷通关，低调截图', d:'只关心里面有没有可直接拿去用的实用 Skill 工具', dA:{E:3}, dB:{E:2}, dC:{I:2,V:1}, dD:{I:3,A:1} },

    // A (AI先锋) vs O (实战老炮) (14-26)
    { q:'14. 面对一份 3000 行的亚马逊广告搜索词表，你首选？', a:'直接丢给 AI Skill / 脚本 3 分钟初筛分词再复核', b:'先用 AI 跑一遍浪费词预警，核心大词自己人工看', c:'用自己多年调教的 Excel 透视表模板半小时搞定', d:'纯手工逐行筛查，相信自己一线操盘的真实手感', dA:{A:3,D:1}, dB:{A:2,S:1}, dC:{O:2,D:1}, dD:{O:3} },
    { q:'15. 听说新出了爆火的 AI 生图/视频工具（如 Nano Banana / 即梦），你会？', a:'当晚就注册深度实测，立刻琢磨怎么接入自家工作流', b:'先收藏教程，周末抽 2 小时跑几个产品图试试水', c:'等群里大佬测完踩完坑、出稳定 SOP 再跟进', d:'不太折腾新工具，还是交给靠谱设计师/工作室更稳', dA:{A:3,R:1}, dB:{A:2,V:1}, dC:{O:2,S:1}, dD:{O:3} },
    { q:'16. 写一条新品的英文五点描述和 Item Highlights，你更信任？', a:'喂给 AI 竞品 VOC 与词库，让它自动产出 3 版优选', b:'AI 先出初稿骨架，自己按多年运营经验精修润色', c:'参考头部竞品结构自己写，再让 AI 检查语法流畅度', d:'完全自己结合老外本土消费心理逐字逐句打磨', dA:{A:3}, dB:{A:2,O:1}, dC:{O:2,V:1}, dD:{O:3} },
    { q:'17. 面对 Rufus AI 导购和 COSMO 算法演进，你的策略？', a:'用 AI 模拟买家多轮提问，系统重构全套问答与埋词', b:'用 AI 辅助补全场景属性词，同时盯紧核心转化率', c:'把老链接主图和五点微调得更通俗，不盲目大改', d:'坚持产品力与好评率硬道理，算法怎么变都不慌', dA:{A:3,D:1}, dB:{A:2,S:1}, dC:{O:2,V:1}, dD:{O:3} },
    { q:'18. 店铺收到一封语气恶劣的买家退货邮件，你会？', a:'一键调用客服 AI Skill 生成合规得体的英文安抚信', b:'让 AI 起草 2 个版本，自己挑一句最诚恳的微调发送', c:'直接套用自己沉淀多年的金牌客服话术库回复', d:'亲自查清订单前因后果，手写一封极具温度的回信', dA:{A:3}, dB:{A:2,E:1}, dC:{O:2,S:1}, dD:{O:3} },
    { q:'19. 做竞品评论调研（VOC）挖痛点时，你更倾向？', a:'用 MCP 工具拉取千条评论，AI 自动生成痛点矩阵报告', b:'AI 先汇总高频差评标签，再人工抽查 50 条原评论', c:'导出表格按星级筛选，自己肉眼归类核心退货原因', d:'亲自把竞品前 5 页带图差评一字不落读完找真实体感', dA:{A:3,D:1}, dB:{A:2,S:1}, dC:{O:2,D:1}, dD:{O:3,V:1} },
    { q:'20. 如果花 500 元提升 2027 运营能力，你最愿意买？', a:'现成的亚马逊 AI 工作流 / Skill 自动化方案包', b:'教怎么自己搭建 AI 提效工具的实战小课', c:'一线大卖的纯干货广告/选品闭门复盘录播', d:'直接请 2 位靠谱同行吃顿饭，聊透 2027 真实信息差', dA:{A:3}, dB:{A:2,I:1}, dC:{O:2,D:1}, dD:{O:3,E:1} },
    { q:'21. 看到“用 AI 可以一人管 20 个链接”的说法，你觉得？', a:'完全可行！我已经开始搭建自己的自动化工作台了', b:'常规维护可以，但爆款推新还是得人盯核心决策', c:'大概率是噱头，AI 最多帮你省 30% 机械打杂时间', d:'不认可，选品、供应链和临场判断根本离不开人', dA:{A:3,R:1}, dB:{A:2,S:1}, dC:{O:2,D:1}, dD:{O:3} },
    { q:'22. 需要给老链接快速换 5 个颜色变体的主图，你会？', a:'直接上 AI 换色+场景融合工作流，半小时出全套', b:'AI 先批量出图测点击率，跑出来再找美工精修', c:'让公司美工用 PS 调色，确保材质和实物 100% 一致', d:'找合作多年的老牌摄影/3D 渲染团队重拍重渲', dA:{A:3,V:1}, dB:{A:2,R:1}, dC:{O:2,S:1}, dD:{O:3,V:1} },
    { q:'23. 遇到账户绩效警告或申诉（POA），你的第一动作？', a:'让 AI 对照亚马逊最新政策，秒出结构化申诉框架', b:'先查自己过往案例，再让 AI 帮我把英文写得更专业', c:'找群里申诉成功过的大佬要一份真实通过模板参考', d:'按自己多年白帽申诉经验，老老实实整理发票与证据链', dA:{A:3}, dB:{A:2,D:1}, dC:{O:2,E:1}, dD:{O:3,S:1} },
    { q:'24. 对于“不会写代码也能做自己的小工具”这件事，你？', a:'已经用 Codex / AI 自己写过脚本或网页了，爽翻！', b:'还没亲手写过，但 2027 计划跟着头脑风暴学起来', c:'觉得挺酷，但更愿意直接用别人打包好的现成插件', d:'术业有专攻，我就专注用好成熟 ERP 和运营本身', dA:{A:3,I:1}, dB:{A:2,E:1}, dC:{O:2}, dD:{O:3,S:1} },
    { q:'25. 每周五写运营周报与复盘时，你希望？', a:'AI 自动读取表格生成周报与异常诊断，5 分钟下班', b:'AI 整理好基础数据图表，我只写最后 3 条下周动作', c:'自己拉透视表核对一遍，确保每个数字都印在脑子里', d:'不爱搞花哨周报，直接盯着核心盈亏表和货件进度就行', dA:{A:3}, dB:{A:2,D:1}, dC:{O:2,D:1}, dD:{O:3,S:1} },
    { q:'26. 你认为 2027 年拉开卖家差距的最大变量是？', a:'谁先把 AI 工作流和 Skill 真正融进业务降维打击', b:'“老炮业务脑子 + AI 工程杠杆”的复合型团队', c:'谁的产品微创新更精准、审美和转化承接更强', d:'谁的供应链更深、现金流更厚、白帽合规底盘最稳', dA:{A:3}, dB:{A:2,O:1}, dC:{O:2,V:1}, dD:{O:3,S:1} },

    // R (激进扩量) vs S (稳健利润) (27-39)
    { q:'27. 发现一个增速极快但竞争也很猛的新蓝海，你会？', a:'极速打样小批空运抢首发坑位，边卖边迭代', b:'快速发一批海运快船试水，同时准备好 B 计划清货价', c:'先花两周算清全链路毛利、认证和专利风险再决定', d:'果断放弃，绝不碰高不确定性、容易死库的红蓝海', dA:{R:3}, dB:{R:2,A:1}, dC:{S:2,D:1}, dD:{S:3} },
    { q:'28. 新品冷启动前两周，面对偏高的 ACOS（如 65%），你会？', a:'只要转化率和自然位在爬坡，敢继续加预算冲首页', b:'拆出高转化核心词保预算，其余宽泛词果断砍半', c:'立刻压低竞价卡死亏损红线，宁可慢推也绝不失血', d:'全面复盘主图和价格，没找到根本原因前绝不加钱', dA:{R:3}, dB:{R:2,D:1}, dC:{S:2}, dD:{S:3,O:1} },
    { q:'29. 大促前夕爆款预计提前 10 天断货，空运极其昂贵，你选？', a:'咬牙空运补货保坑位！排名掉了以后花十倍钱都拉不回', b:'发一小批高价空运吊命，同时海运快船全速跟上', c:'小幅提价控流速把库存撑到快船入仓，绝不亏本赚吆喝', d:'坦然接受短暂断货，顺便把利润落袋，绝不交冤枉空运费', dA:{R:3}, dB:{R:2,S:1}, dC:{S:2,D:1}, dD:{S:3} },
    { q:'30. 手里突然多出 50 万闲置利润，2027 你会怎么配置？', a:'一半开私模冲高客单爆品，一半备足旺季大促弹药', b:'拿 30% 扩充新品矩阵，70% 滚入现有爆款供应链', c:'留足 6 个月安全现金流垫底，只拿零头试水新方向', d:'先转出大部分做稳健理财，绝不让全部身家压在货上', dA:{R:3}, dB:{R:2,O:1}, dC:{S:2}, dD:{S:3} },
    { q:'31. 听到“富则火力覆盖，穷则猥琐发育”，你的真实风格更偏？', a:'看准机会就敢重兵压上，一波打穿类目天花板', b:'平时精准试探，一旦数据跑通立刻火力全开放大', c:'坚持小步快跑、快进快出，绝不一把梭哈赌命', d:'永远保持极低库存风险，宁可少赚也不冒死库危险', dA:{R:3}, dB:{R:2,D:1}, dC:{S:2}, dD:{S:3} },
    { q:'32. 面对一款净利率 12% 但月销能冲 3000 单的大流量品，你？', a:'干！靠规模效应、体量拿账期和供应链压价做大盘子', b:'接！顺手用它当引流款，带动高毛利关联配件一起卖', c:'算了，太吃现金流且抗风险差，随便涨点运费就白干', d:'坚决不做，只做月销 500 单但净利率 28%+ 的滋润小品', dA:{R:3}, dB:{R:2,V:1}, dC:{S:2,D:1}, dD:{S:3} },
    { q:'33. 2026 旺季配送费和入库配置费连环涨价，你的应对是？', a:'借旺季流量洪峰拉升总单量，靠高周转和提价对冲', b:'优化外箱尺寸规避附加费，核心款照常放量冲刺', c:'精细测算每个 SKU 淡旺季利润风险，低利款直接停补', d:'立刻收缩战线砍掉所有尾货，只留 20% 现金牛产品', dA:{R:3}, dB:{R:2,D:1}, dC:{S:2,A:1}, dD:{S:3} },
    { q:'34. 关于多平台布局（TikTok / Walmart / 独立站），你觉得？', a:'2027 必须同步开疆拓土，抢占多渠道流量爆发红利', b:'拿亚马逊现成爆款轻量同步到 TikTok 测一波达人带货', c:'先看同行跑通闭环再考虑，精力分散容易两头空', d:'坚决把亚马逊核心类目吃深做透，绝不盲目铺摊子', dA:{R:3,E:1}, dB:{R:2,V:1}, dC:{S:2}, dD:{S:3,I:1} },
    { q:'35. 遇到恶意低价竞争对手搅局，你的第一反应？', a:'直接上 Coupon + 精准广告狙击抢回转化，绝不手软', b:'快速上 1 个高性价比副链接去卡位，主链接保利润', c:'不跟它打价格战，把主图和评价体验拉高拉开档次', d:'淡定稳守自然单，等低价卷王自己亏完现金流退场', dA:{R:3}, dB:{R:2,D:1}, dC:{S:2,V:1}, dD:{S:3,O:1} },
    { q:'36. 衡量 2026 一年的成败，你心里最看重哪个指标？', a:'总 GMV 规模翻了几倍、冲出了几个类目 Top 10', b:'爆款数量、品牌复购率与团队整体战斗力提升', c:'库存周转天数是否健康、有没有踩封号/合规大雷', d:'年底真正落进银行卡的结算净利润和自由现金流', dA:{R:3}, dB:{R:2,E:1}, dC:{S:2,O:1}, dD:{S:3,D:1} },
    { q:'37. 新品测款连续两款表现平平，你的心态和动作？', a:'太正常了！果断止损清货，马上加大密度测下一批', b:'微调视觉和关键词再抢救 2 周，不行就迅速换赛道', c:'立刻叫停推新，花一周深度复盘选品模型哪里出了偏差', d:'先守好现有盈利老链接回血，没 8 成把握不再乱推新', dA:{R:3}, dB:{R:2,V:1}, dC:{S:2,D:1}, dD:{S:3} },
    { q:'38. 对于借贷或供应链账期加杠杆冲旺季，你的态度？', a:'在测算清楚回款周期后，敢大胆用杠杆放大旺季收益', b:'只用熟悉的优质工厂账期适度借力，绝不碰高息贷款', c:'尽量只用自有资金滚动，杠杆率严格控制在极低水平', d:'极度厌恶负债，有多少现钱做多大生意，晚上睡得香', dA:{R:3}, dB:{R:2,S:1}, dC:{S:2}, dD:{S:3} },
    { q:'39. 2027 年你更想听到同行怎么评价你？', a:'“这人今年太猛了，半年就把类目格局搅翻天！”', b:'“这人冲得快、打法新，AI 和流量红利全让他吃到了！”', c:'“这人脑子极清醒，不管平台怎么折腾他永远不翻车！”', d:'“这人太稳了，低调不声张，年年净赚大钱还准点下班！”', dA:{R:3}, dB:{R:2,A:1}, dC:{S:2,D:1}, dD:{S:3,I:1} },

    // V (视觉美学) vs D (数据算账) (40-50)
    { q:'40. 刷亚马逊搜索结果页选品时，什么最先抓住你的眼睛？', a:'主图构图、高级光影质感、产品颜值与品牌氛围', b:'场景痛点表达是否一眼击中情绪，能不能拍出爆款视频', c:'客单价区间、评论数分布、上架时间与竞品垄断度', d:'BSR 排名稳定性、毛利空间估算与广告 CPC 竞争度', dA:{V:3}, dB:{V:2,E:1}, dC:{D:2,O:1}, dD:{D:3} },
    { q:'41. 一条链接点击率（CTR）偏低，你第一时间会怎么动手？', a:'推翻重做主图视觉钩子、换社媒化场景图或加视觉对比', b:'把主图放进搜索结果页拼图里，肉眼比对和竞品的吸睛度', c:'先拉 SQP 品牌分析表，定位到底是哪几个核心词拉低了点击', d:'按词频和坑位拆解曝光份额，先调广告位与出价再测图', dA:{V:3}, dB:{V:2,O:1}, dC:{D:2,A:1}, dD:{D:3} },
    { q:'42. 预算有限时，新品上线你更愿意把钱优先砸在？', a:'顶级主副图、高质感 A+ 视觉故事与情绪价值短视频', b:'产品颜值配色定制与开箱极具仪式感的礼盒包装', c:'精准长尾广告测试预算与多维度关键词/竞品数据工具', d:'全链路成本压缩、头程优化与稳健的备用现金流', dA:{V:3}, dB:{V:2,R:1}, dC:{D:2,A:1}, dD:{D:3,S:1} },
    { q:'43. 给产品做差异化微创新，你更偏向哪个切入点？', a:'颜值配色升级、造型美学与社交媒体上的“出片感”', b:'优化使用场景体验、增加贴心配件与礼赠情绪价值', c:'专攻竞品差评占比最高的 1 个结构故障，把退货率压到 1%', d:'重新设计折叠尺寸降一档 FBA 配送费，直接多出 8% 纯利', dA:{V:3}, dB:{V:2,E:1}, dC:{D:2,O:1}, dD:{D:3,S:1} },
    { q:'44. 看一份广告诊断报告时，你最喜欢哪种呈现方式？', a:'一眼看懂的配色趋势图、重点结论卡片与行动优先级', b:'简洁的“问题+建议”3 条核心摘要，不想看密密麻麻数字', c:'同时有可视化概览，又能点开看核心词的花费与转化率', d:'带原表行号、曝光/点击/转化/ACOS 完整明细的可审计表格', dA:{V:3}, dB:{V:2,E:1}, dC:{D:2,A:1}, dD:{D:3} },
    { q:'45. 面对“26% 利润看成 2.6% 的小数点惊魂”，你觉得自己？', a:'哈哈太有共鸣了！看复杂财务表就头大，我更擅长创意', b:'偶尔也会犯迷糊，所以更需要好工具或搭档帮我把关', c:'很少出错，每次发货前至少核对两遍毛利与汇率口径', d:'绝不可能！我对每款产品的结算净利率和费用结构门儿清', dA:{V:3}, dB:{V:2,E:1}, dC:{D:2,S:1}, dD:{D:3} },
    { q:'46. 策划一条 A+ 页面，你的核心思路是？', a:'像小红书/Instagram 大片一样讲生活方式，让买家心动', b:'用强烈的情绪对比图与 POV 视角，3 秒让买家产生代入感', c:'图文结合：上半屏讲场景打动人，下半屏用参数表促成下单', d:'像专业评测机构一样用硬核实测对比表打消买家所有顾虑', dA:{V:3}, dB:{V:2,A:1}, dC:{D:2,V:1}, dD:{D:3} },
    { q:'47. 评估一条带货短视频好不好，你最看重什么？', a:'前 3 秒画面美感、构图光影与品牌高级质感', b:'剧情是否够真实、有活人感，让人忍不住想发给朋友', c:'点击率、3 秒完播率与加购转化是否跑赢行业基准', d:'最终投进 SBV 广告后的真实 ACOS 与净增量订单归因', dA:{V:3}, dB:{V:2,E:1}, dC:{D:2}, dD:{D:3} },
    { q:'48. 如果让你给跨境聊聊群设计一款 2027 周边，你会先抓？', a:'国潮彩色水墨视觉、高级配色和让人舍不得扔的包装盒', b:'好玩有梗的群内元素（比如“算账”“爆单”）和社交晒图感', c:'实用性优先，先发问卷统计群友最常用的办公/摸鱼物件', d:'先核算单价成本、起订量、包邮运费和整体预算 ROI', dA:{V:3}, dB:{V:2,E:1}, dC:{D:2,S:1}, dD:{D:3} },
    { q:'49. 你认为亚马逊高客单价的终极护城河是？', a:'独特的品牌美学、视觉辨识度与不可替代的心智溢价', b:'极致的开箱体验、人群情绪共鸣与社媒口碑裂变', c:'产品硬核功能壁垒叠加极低的退货率与高星级评价', d:'精准词库卡位、极致供应链成本优势与高效复购模型', dA:{V:3}, dB:{V:2,R:1}, dC:{D:2,O:1}, dD:{D:3,S:1} },
    { q:'50. 最后一题：2027 跨年钟声敲响，你最想收到的礼物是？', a:'一套让同行疯狂点赞的高审美品牌视觉与无限爆款灵感', b:'一条全网刷屏、自带高情绪价值的超级爆款短视频', c:'一套把选品、广告、利润全部打通的自动化 AI 工作台', d:'一张净利率 30%+、零呆滞库存的完美年度财务结算表', dA:{V:3}, dB:{V:2,E:1}, dC:{D:2,A:1}, dD:{D:3,S:1} }
  ];

  // 16 Rich Cross-Border Personas with Unique Visual Character Traits (MBTI-style SVG Portrait!)
  const MBTI_16 = {
    EARV: { name:'EARV · 破界造梦大卖', tag:'外向社交 · AI先锋 · 激进扩量 · 视觉美学', colors:['#ec4899','#f59e0b','#1e1b4b'], hat:'visor', prop:'brush', coat:'#be185d',
      desc:'你是跨境圈天生的风口捕手与造梦家！既能在社群里迅速链接顶级资源，又敢第一时间把 AI 视觉与短视频工作流砸向市场。2027 年 Rufus 与社媒电商红利爆发，你极易凭“高颜值+快迭代”打出现象级爆款。',
      high:'2026 隐性高光：在别人还在观望 AI 时，你已率先跑通视觉与流量提效', luck:'2027 财富密码：AI 社媒化套图 × 礼品/场景高频测款', warn:'避坑忠告：全速冲锋时，记得让数据搭档帮你盯紧结算利润与备货周期', ally:'灵魂拍档：IASD 算账大宗师', item:'幸运物：高颜值手冲咖啡杯' },
    EARD: { name:'EARD · AI 增长架构师', tag:'外向社交 · AI先锋 · 激进扩量 · 数据驱动', colors:['#38bdf8','#8b5cf6','#0f172a'], hat:'crown_tech', prop:'holo', coat:'#1d4ed8',
      desc:'你把“技术极客”与“商业野心”完美融合！你不满足于单点省时间，而是要把广告词分析、MCP 选品、竞品拆解连成一条自动化增长引擎。2027 你将用极小的人力撬动大卖级 GMV！',
      high:'2026 隐性高光：用 Skill 与工具降维打击了最耗时的报表苦力活', luck:'2027 财富密码：MCP 选品雷达 × 广告 Skill 自动扩量', warn:'避坑忠告：别沉迷折腾工具本身，每周锁定 1 个直接创收的核心指标', ally:'灵魂拍档：IORV 独立美学大卖', item:'幸运物：客制化机械键盘' },
    EASV: { name:'EASV · 智美生活家大卖', tag:'外向社交 · AI先锋 · 稳健利润 · 视觉美学', colors:['#f472b6','#2dd4bf','#132238'], hat:'beret', prop:'palette', coat:'#0f766e',
      desc:'你既追求品牌调性与审美高级感，又坚守不盲目烧钱的现金流底线。借助 AI 辅助出图和社媒洞察，你能用极低试错成本打磨出高复购、高溢价的精品线，是 2027 最令人羡慕的“优雅赚钱派”。',
      high:'2026 隐性高光：拒绝低价内卷，稳稳守住了高客单毛利', luck:'2027 财富密码：社媒化精细主图 × 高毛利精品深耕', warn:'避坑忠告：遇到确定性极高的爆款苗头时，敢于果断加仓抢坑位', ally:'灵魂拍档：EORD 流量收割统帅', item:'幸运物：复古胶片相机' },
    EASD: { name:'EASD · 跨境智库操盘手', tag:'外向社交 · AI先锋 · 稳健利润 · 数据驱动', colors:['#22d3ee','#fbbf24','#0c1a30'], hat:'glasses', prop:'scroll', coat:'#0369a1',
      desc:'团队里最让人安心的定盘星！你善于在跨境聊聊群与友群吸收一线避坑情报，再用 AI 把经验沉淀成标准化 SOP。2027 你的店铺不仅零合规事故，净利率还会像滚雪球一样稳步攀升。',
      high:'2026 隐性高光：躲过了绝大多数审核与断货深坑，底盘极稳', luck:'2027 财富密码：AI 周报预警 × 全链路毛利精细化', warn:'避坑忠告：适当留出 15% 预算做前沿蓝海新品尝试，打开上限', ally:'灵魂拍档：IARV 极客爆款猎手', item:'幸运物：金丝眼镜与牛皮账本' },
    EORV: { name:'EORV · 爆款造浪统帅', tag:'外向社交 · 实战老炮 · 激进扩量 · 视觉美学', colors:['#fb923c','#f43f5e','#27101c'], hat:'bandana', prop:'flag', coat:'#b91c1c',
      desc:'久经沙场的跨境造浪者！你对海外消费者心理有着近乎直觉的洞察，懂得怎么用场景图和差异化卖点引爆点击率。2027 只要给你的实战直觉插上 AI 提效翅膀，旺季单量将再创新高。',
      high:'2026 隐性高光：凭硬核产品感在红海类目杀出重围', luck:'2027 财富密码：痛点微创新 × 旺季视觉全线焕新', warn:'避坑忠告：2027 务必用 AI 辅助做词库与评论清洗，彻底解放双手', ally:'灵魂拍档：IASD 算账大宗师', item:'幸运物：红金招财摆件' },
    EORD: { name:'EORD · 流量收割统帅', tag:'外向社交 · 实战老炮 · 激进扩量 · 数据驱动', colors:['#f59e0b','#ef4444','#1c1208'], hat:'helm', prop:'sword', coat:'#9a3412',
      desc:'真正的亚马逊广告沙场名将！面对 32 次点击 0 单绝不慌乱，懂得分层漏斗、归因排查与大词卡位。2027 Prime Day 与黑五网一就是你的主场，Best Seller 小橙标正朝你招手！',
      high:'2026 隐性高光：在大促血战中硬生生守住了核心大词坑位', luck:'2027 财富密码：核心大词霸屏 × 旺季重兵压上', warn:'避坑忠告：多关注退货率与旺季配送费刺客，保住最终结算纯利', ally:'灵魂拍档：IARD 自动化炼金师', item:'幸运物：Best Seller 橙色徽章' },
    EOSV: { name:'EOSV · 品牌长青掌门人', tag:'外向社交 · 实战老炮 · 稳健利润 · 视觉美学', colors:['#eab308','#10b981','#0d211b'], hat:'tophat', prop:'gift', coat:'#065f46',
      desc:'你把亚马逊当成一门值得做十年的品牌生意。重口碑、重包装细节、重老客复购，在社群里也口碑极佳。2027 平台越来越向白帽品牌倾斜，你的长期主义复利将迎来全面兑现。',
      high:'2026 隐性高光：口碑评分稳居类目前列，退货率低到同行羡慕', luck:'2027 财富密码：白帽品牌护城河 × 礼品季高溢价', warn:'避坑忠告：别忽视 Rufus/COSMO 新检索习惯，及时更新标题亮点', ally:'灵魂拍档：EARD AI 增长架构师', item:'幸运物：定制品牌礼盒' },
    EOSD: { name:'EOSD · 供应链定海神针', tag:'外向社交 · 实战老炮 · 稳健利润 · 数据驱动', colors:['#14b8a6','#3b82f6','#091926'], hat:'cap', prop:'shield', coat:'#1e3a8a',
      desc:'“能不死库和安全回款，就是最高段位！”你深谙跨境本质是供应链与现金流的周转游戏。2027 无论汇率与海运如何波动，你的底盘稳如磐石，利润实打实落袋为安。',
      high:'2026 隐性高光：库存周转健康，现金流跑赢 90% 同行', luck:'2027 财富密码：极致成本管控 × 稳健长青品矩阵', warn:'避坑忠告：尝试引入 1-2 个 AI 辅助工具，减少团队重复人力消耗', ally:'灵魂拍档：EARV 破界造梦大卖', item:'幸运物：翡翠平安扣' },
    IARV: { name:'IARV · 极客爆款猎手', tag:'低调潜行 · AI先锋 · 激进扩量 · 视觉美学', colors:['#c084fc','#38bdf8','#170e2e'], hat:'hood', prop:'wand', coat:'#581c87',
      desc:'传说中“名字起得越低调单量越高”的典型代表！你不爱张扬，却在深夜用 AI 深度挖掘蓝海差评与微创新机会，配合惊艳主图一击必杀。2027 你极可能悄悄做出一条吃三年的超级大链接！',
      high:'2026 隐性高光：闷声用 AI 跑出了高转化独家视觉', luck:'2027 财富密码：蓝海 VOC 微创新 × AI 爆款视觉', warn:'避坑忠告：偶尔来聊聊群冒个泡，一个高质量信息差就能省几十万', ally:'灵魂拍档：EASD 跨境智库操盘手', item:'幸运物：降噪耳机' },
    IARD: { name:'IARD · 自动化炼金师', tag:'低调潜行 · AI先锋 · 激进扩量 · 数据驱动', colors:['#6366f1','#22d3ee','#0b0f26'], hat:'hood_tech', prop:'orb', coat:'#312e81',
      desc:'硬核超级个体天花板！你坚信代码、Skill 与数据能解决 80% 的运营内耗。2027 别人还在加班拉表时，你的自动化工作流已经替你盯完广告、算完补货，真正实现一人活成一支大卖团队。',
      high:'2026 隐性高光：把重复运营工作高度系统化、半自动化', luck:'2027 财富密码：Codex Skill 军团 × 多站点自动化套利', warn:'避坑忠告：用 AI 跑数据时注意脱敏，并保留关键节点的人工复核', ally:'灵魂拍档：EORV 爆款造浪统帅', item:'幸运物：全息桌面氛围灯' },
    IASV: { name:'IASV · 优雅隐形富豪', tag:'低调潜行 · AI先锋 · 稳健利润 · 视觉美学', colors:['#f9a8d4','#fde047','#1f1428'], hat:'crown_mini', prop:'tea', coat:'#701a75',
      desc:'不卷规模、不卷熬夜，只卷“单位时间的纯利润”！你用 AI 保持极高人效，靠出众审美锁定细分高毛利人群。2027 你将是朋友圈里最松弛、却悄悄把钱赚满的跨境隐形富豪。',
      high:'2026 隐性高光：工作生活平衡，净利率稳居高位', luck:'2027 财富密码：细分高溢价小众品 × AI 轻资产运营', warn:'避坑忠告：保护好核心爆款的专利与版权，防备恶意跟卖', ally:'灵魂拍档：EORD 流量收割统帅', item:'幸运物：头等舱登机牌' },
    IASD: { name:'IASD · 算账大宗师', tag:'低调潜行 · AI先锋 · 稳健利润 · 数据驱动', colors:['#fbbf24','#38bdf8','#0a1526'], hat:'glasses_gold', prop:'abacus', coat:'#1e293b',
      desc:'自带懒人哥同款顶级理性光环——“只要问就是算账”！你用冷静的数据眼光叠加 AI 分析效率，绝不为虚荣 GMV 买单。2027 你的每一分投入都有清晰 ROI，妥妥穿越周期的大赢家。',
      high:'2026 隐性高光：零情绪化决策，避开所有无效烧钱坑', luck:'2027 财富密码：AI 精准利润审计 × 高净利长青单品', warn:'避坑忠告：今年多给自己放个假，别跨年夜还在核对结算表啦', ally:'灵魂拍档：EARV 破界造梦大卖', item:'幸运物：鎏金算盘挂件' },
    IORV: { name:'IORV · 独立美学大卖', tag:'低调潜行 · 实战老炮 · 激进扩量 · 视觉美学', colors:['#fb7185','#a78bfa','#241022'], hat:'beret', prop:'prism', coat:'#881337',
      desc:'骨子里的产品主义者！你不屑于抄公模打价格战，而是潜心打磨真正让老外尖叫的好设计与好包装。2027 消费回归理性与品质，你的品牌溢价与自然复购将迎来大爆发。',
      high:'2026 隐性高光：靠独特产品力赢得大量自然五星好评', luck:'2027 财富密码：私模差异化 × 社媒口碑裂变', warn:'避坑忠告：推新节奏可以配合 AI 广告工具加速冷启动', ally:'灵魂拍档：EARD AI 增长架构师', item:'幸运物：设计师手绘本' },
    IORD: { name:'IORD · 深海狙击大卖', tag:'低调潜行 · 实战老炮 · 激进扩量 · 数据驱动', colors:['#0ea5e9','#f43f5e','#081424'], hat:'visor', prop:'scope', coat:'#0c4a6e',
      desc:'冷静如冰、出手如电的数据实战派！平时在群里几乎不说话，一出手就是精准卡位、高效收割。2027 面对激烈竞争，你的强悍执行力与数据敏感度将让你稳稳吃下类目大块蛋糕。',
      high:'2026 隐性高光：广告投产比远超行业均值', luck:'2027 财富密码：精准长尾围剿 × 高转化承接页', warn:'避坑忠告：多留意合规新政与账号安全，稳中求进', ally:'灵魂拍档：EASV 智美生活家大卖', item:'幸运物：战术机械表' },
    IOSV: { name:'IOSV · 匠心守望大卖', tag:'低调潜行 · 实战老炮 · 稳健利润 · 视觉美学', colors:['#34d399','#fbbf24','#0c1f1a'], hat:'tophat', prop:'lantern', coat:'#064e3b',
      desc:'慢就是快，稳就是赢！你不被短期焦虑裹挟，踏踏实实做好每一款产品的细节与图文体验。2027 随着浮躁投机者出清，你积累的好评分与老链接将成为最稳固的印钞机。',
      high:'2026 隐性高光：老链接常青不衰，退货投诉极少', luck:'2027 财富密码：精品微迭代 × 稳健复购复利', warn:'避坑忠告：可以尝试用 AI 快速翻新老链接 A+，唤醒新流量', ally:'灵魂拍档：EARD AI 增长架构师', item:'幸运物：温润白瓷茶杯' },
    IOSD: { name:'IOSD · 穿越周期常青树', tag:'低调潜行 · 实战老炮 · 稳健利润 · 数据驱动', colors:['#60a5fa','#fde047','#0b1629'], hat:'scholar', prop:'fan', coat:'#1e3a5f',
      desc:'亚马逊江湖最硬核的生存大师！不迷信玄学、不盲目扩张，把合规、备货、利润率刻进骨子里。2027 无论平台规则再怎么变，你都能笑看风云、稳稳把美金装进口袋！',
      high:'2026 隐性高光：账户零事故，抗风险能力满分', luck:'2027 财富密码：白帽稳健复利 × 供应链成本优势', warn:'避坑忠告：适当拥抱 AI Skill 解放琐碎事务，2027 赚得更轻松', ally:'灵魂拍档：EARV 破界造梦大卖', item:'幸运物：青松水墨折扇' }
  };

  // Crisp Cyberpunk Neon MBTI Character Illustration SVG Generator (16 distinct designs!)
  function renderCharacterSVG(code, res){
    const [c1, c2, bg] = res.colors;
    const hatMap = {
      visor:       `<rect x="64" y="64" width="52" height="14" rx="7" fill="${c1}" opacity="0.9"/><rect x="68" y="67" width="44" height="5" rx="2" fill="#fff" opacity="0.5"/>`,
      crown_tech:  `<polygon points="66,52 74,34 84,46 90,28 96,46 106,34 114,52" fill="${c2}" stroke="#fff" stroke-width="1.5"/>`,
      beret:       `<ellipse cx="92" cy="48" rx="34" ry="13" fill="${c1}" transform="rotate(-10 92 48)"/><circle cx="96" cy="34" r="4" fill="${c2}"/>`,
      glasses:     `<circle cx="78" cy="72" r="9" fill="none" stroke="${c2}" stroke-width="2.5"/><circle cx="102" cy="72" r="9" fill="none" stroke="${c2}" stroke-width="2.5"/><line x1="87" y1="72" x2="93" y2="72" stroke="${c2}" stroke-width="2"/>`,
      glasses_gold:`<rect x="68" y="65" width="19" height="13" rx="3" fill="none" stroke="#fde047" stroke-width="2.5"/><rect x="93" y="65" width="19" height="13" rx="3" fill="none" stroke="#fde047" stroke-width="2.5"/><line x1="87" y1="71" x2="93" y2="71" stroke="#fde047" stroke-width="2"/>`,
      bandana:     `<path d="M62,56 Q90,46 118,56 L116,65 Q90,56 64,65 Z" fill="${c1}"/><path d="M116,58 L134,50 L128,66 Z" fill="${c2}"/>`,
      helm:        `<path d="M60,64 C60,34 120,34 120,64 Z" fill="${c1}" stroke="${c2}" stroke-width="2"/><polygon points="86,24 94,24 90,44" fill="${c2}"/>`,
      tophat:      `<rect x="66" y="24" width="48" height="28" rx="4" fill="#1e293b" stroke="${c1}" stroke-width="2"/><rect x="54" y="49" width="72" height="7" rx="3" fill="${c1}"/>`,
      cap:         `<path d="M62,58 C62,38 118,38 118,58 Z" fill="${c1}"/><rect x="62" y="54" width="66" height="6" rx="3" fill="${c2}"/>`,
      hood:        `<path d="M54,96 C50,36 130,36 126,96 Z" fill="${res.coat}" stroke="${c1}" stroke-width="2" opacity="0.55"/>`,
      hood_tech:   `<path d="M54,96 C50,34 130,34 126,96 Z" fill="${res.coat}" stroke="${c2}" stroke-width="2.2" opacity="0.65"/><circle cx="90" cy="40" r="4" fill="${c2}"/>`,
      crown_mini:  `<polygon points="74,48 80,35 90,44 100,35 106,48" fill="#fde047"/>`,
      scholar:     `<path d="M66,52 Q90,34 114,52 L110,58 Q90,46 70,58 Z" fill="#1e3a5f" stroke="${c2}" stroke-width="2"/><circle cx="90" cy="46" r="4" fill="${c2}"/>`
    };
    const propMap = {
      brush:  `<line x1="132" y1="138" x2="152" y2="86" stroke="#fde047" stroke-width="4" stroke-linecap="round"/><circle cx="154" cy="82" r="9" fill="${c1}"/>`,
      holo:   `<circle cx="144" cy="112" r="18" fill="none" stroke="${c1}" stroke-width="2" stroke-dasharray="5 3"/><circle cx="144" cy="112" r="8" fill="${c2}" opacity="0.8"/>`,
      palette:`<ellipse cx="144" cy="118" rx="18" ry="13" fill="#fef08a"/><circle cx="138" cy="115" r="3" fill="#ec4899"/><circle cx="148" cy="113" r="3" fill="#38bdf8"/><circle cx="146" cy="123" r="3" fill="#22c55e"/>`,
      scroll: `<rect x="132" y="96" width="24" height="34" rx="4" fill="#fef3c7" stroke="${c2}" stroke-width="2"/><line x1="137" y1="106" x2="151" y2="106" stroke="#0f172a" stroke-width="2"/><line x1="137" y1="115" x2="148" y2="115" stroke="#0f172a" stroke-width="2"/>`,
      flag:   `<line x1="142" y1="145" x2="142" y2="84" stroke="#fde047" stroke-width="3"/><polygon points="144,85 170,96 144,108" fill="${c1}"/>`,
      sword:  `<line x1="146" y1="142" x2="146" y2="84" stroke="#e2e8f0" stroke-width="4"/><line x1="135" y1="126" x2="157" y2="126" stroke="${c1}" stroke-width="4"/>`,
      gift:   `<rect x="130" y="106" width="28" height="26" rx="4" fill="${c1}"/><line x1="144" y1="106" x2="144" y2="132" stroke="#fff" stroke-width="3"/><line x1="130" y1="119" x2="158" y2="119" stroke="#fff" stroke-width="3"/>`,
      shield: `<path d="M132,102 L156,102 L156,120 Q144,136 132,120 Z" fill="${c1}" stroke="#fff" stroke-width="2"/>`,
      wand:   `<line x1="132" y1="138" x2="154" y2="94" stroke="#e2e8f0" stroke-width="3"/><polygon points="154,84 157,91 164,92 158,97 160,104 154,100 148,104 150,97 144,92 151,91" fill="#fde047"/>`,
      orb:    `<circle cx="144" cy="114" r="16" fill="${c1}" opacity="0.35"/><circle cx="144" cy="114" r="10" fill="${c2}"/><circle cx="140" cy="110" r="3" fill="#fff"/>`,
      tea:    `<rect x="134" y="108" width="20" height="24" rx="4" fill="#fde68a"/><path d="M154,113 Q162,118 154,124" fill="none" stroke="#fde68a" stroke-width="2.5"/>`,
      abacus: `<rect x="128" y="102" width="32" height="24" rx="3" fill="#78350f" stroke="#fde047" stroke-width="2"/><circle cx="136" cy="110" r="3" fill="#fde047"/><circle cx="144" cy="110" r="3" fill="#fde047"/><circle cx="152" cy="118" r="3" fill="#fde047"/>`,
      prism:  `<polygon points="144,94 160,128 128,128" fill="${c1}" opacity="0.7" stroke="#fff" stroke-width="1.8"/>`,
      scope:  `<circle cx="144" cy="114" r="16" fill="none" stroke="${c2}" stroke-width="2.5"/><line x1="144" y1="94" x2="144" y2="134" stroke="${c2}" stroke-width="1.5"/><line x1="124" y1="114" x2="164" y2="114" stroke="${c2}" stroke-width="1.5"/>`,
      lantern:`<ellipse cx="144" cy="116" rx="13" ry="17" fill="#ef4444" stroke="#fde047" stroke-width="2"/><line x1="144" y1="92" x2="144" y2="99" stroke="#fde047" stroke-width="2"/>`,
      fan:    `<path d="M144,132 L124,104 A26,26 0 0,1 164,104 Z" fill="#fef3c7" stroke="${c2}" stroke-width="2"/>`
    };
    return `<svg viewBox="0 0 180 180" width="136" height="136" style="border-radius:50%;box-shadow:0 0 28px ${c1}55;background:radial-gradient(circle at 35% 30%,${c1}55,${bg} 72%);border:2px solid ${c2}99;flex-shrink:0;">
      <circle cx="90" cy="90" r="78" fill="none" stroke="${c2}" stroke-width="1" stroke-dasharray="4 4" opacity="0.45"/>
      <path d="M46,174 C48,128 66,112 90,112 C114,112 132,128 134,174 Z" fill="${res.coat}"/>
      <polygon points="80,114 90,136 100,114" fill="${c2}" opacity="0.9"/>
      <circle cx="90" cy="74" r="27" fill="#fde6cd"/>
      <path d="M62,68 C64,40 116,40 118,68 C110,56 70,56 62,68 Z" fill="#1e293b"/>
      <circle cx="80" cy="74" r="3" fill="#0f172a"/><circle cx="100" cy="74" r="3" fill="#0f172a"/>
      <path d="M82,86 Q90,92 98,86" fill="none" stroke="#9a3412" stroke-width="2.2" stroke-linecap="round"/>
      ${hatMap[res.hat]||''}
      ${propMap[res.prop]||''}
      <text x="90" y="166" text-anchor="middle" fill="#fff" font-size="13" font-weight="800" letter-spacing="2">${code}</text>
    </svg>`;
  }

  // Update result renderer to match 算账大宗师·跨境人格测试-1.png (1:1 Cyberpunk Visual Contract)
  const MOTTOS = {
    EARV:'用颜值与 AI 造浪，把每一个爆款做成现象。',
    EARD:'把选品与广告写成引擎，一人撬动大卖级增长。',
    EASV:'优雅赚高毛利，拒绝低价内卷的智美大卖。',
    EASD:'稳守合规底盘，用 AI 把实战沉淀成复利。',
    EORV:'敏锐直觉叠加 AI 提效，旺季单量再创新高。',
    EORD:'沙场点兵、大词卡位，黑五网一主场收割。',
    EOSV:'长期主义白帽品牌，口碑与复购自然长青。',
    EOSD:'能不死库、安全回款，供应链稳如磐石。',
    IARV:'名字越低调单量越高，深夜用 AI 狙击蓝海。',
    IARD:'超级个体天花板，用 Skill 军团自动化赚钱。',
    IASV:'不卷熬夜只卷纯利，松弛感拉满的隐形富豪。',
    IASD:'每一笔投入，都要算清回报。',
    IORV:'拒绝公模内卷，用私模美学赢得自然五星。',
    IORD:'冷静如冰、出手如电，长尾精准高效收割。',
    IOSV:'慢就是快，老链接常青不衰的匠心守望者。',
    IOSD:'不迷信玄学、不盲目扩张，穿越周期的常青树。'
  };

  let mode = 50, idx = 0, dim = {E:0,I:0,A:0,O:0,R:0,S:0,V:0,D:0}, activeQs = Q50;
  const quizPanel = document.getElementById('quizPanel'), profilePanel = document.getElementById('profilePanel');

  function startQuiz(count){
    mode = count; idx = 0; dim = {E:0,I:0,A:0,O:0,R:0,S:0,V:0,D:0};
    activeQs = count === 50 ? Q50 : [0,2,5,13,15,20,26,28,31,39,40,49].map(i=>Q50[i]);
    renderQ();
  }

  function renderQ(){if(view===2)scrollTo(0,0);
    if(!quizPanel) return;
    profilePanel.hidden = true; quizPanel.hidden = false;
    const item = activeQs[idx], pct = Math.round((idx/activeQs.length)*100);
    quizPanel.innerHTML = `
      <div class="mbti-quiz-card">
        <div class="mbti-subline"><span class="line"></span>2027 · 跨境人格测试（第 ${idx+1} / ${activeQs.length} 题）<span class="line"></span></div>
        <div class="mbti-mode-row">
          <button type="button" class="${mode===50?'on':''}" id="m50">50题专业版</button>
          <button type="button" class="${mode===12?'on':''}" id="m12">12题极速版</button>
          <button type="button" id="mDemo" style="border-color:rgba(34,229,255,0.5);color:#22e5ff;">查看人格档案示例</button>
        </div>
        <div class="mbti-progress"><div class="mbti-progress-fill" style="width:${Math.max(4, pct)}%"></div></div>
        <h1 class="mbti-q-title">${item.q}</h1>
        <div class="mbti-opts">
          <button type="button" class="q-opt" id="optA"><span class="q-key">A</span><span>${item.a}</span></button>
          <button type="button" class="q-opt" id="optB"><span class="q-key">B</span><span>${item.b}</span></button>
          <button type="button" class="q-opt" id="optC"><span class="q-key">C</span><span>${item.c}</span></button>
          <button type="button" class="q-opt" id="optD"><span class="q-key">D</span><span>${item.d}</span></button>
        </div>
      </div>
    `;
    document.getElementById('m50').onclick = ()=> startQuiz(50);
    document.getElementById('m12').onclick = ()=> startQuiz(12);
    document.getElementById('mDemo').onclick = ()=> { dim = {E:6,I:22,A:16,O:14,R:12,S:16,V:14,D:15}; showResult(); };
    document.getElementById('optA').onclick = ()=> pick(item.dA);
    document.getElementById('optB').onclick = ()=> pick(item.dB);
    document.getElementById('optC').onclick = ()=> pick(item.dC);
    document.getElementById('optD').onclick = ()=> pick(item.dD);
  }

  function pick(delta){
    Object.entries(delta).forEach(([k,v])=>dim[k]=(dim[k]||0)+v);
    idx++;
    if(idx < activeQs.length) renderQ();
    else showResult();
  }

  function showResult(){if(view===2)scrollTo(0,0);
    quizPanel.hidden = true; profilePanel.hidden = false;
    const code = (dim.E>=dim.I?'E':'I') + (dim.A>=dim.O?'A':'O') + (dim.R>=dim.S?'R':'S') + (dim.V>=dim.D?'V':'D');
    const res = MBTI_16[code] || MBTI_16.IASD;
    const shortTitle = res.name.includes('·') ? res.name.split('·')[1].trim() : res.name;
    const motto = MOTTOS[code] || '每一笔投入，都要算清回报。';
    const tot = (a,b)=> Math.round((dim[a]/Math.max(1,dim[a]+dim[b]))*100);
    const pE=tot('E','I'), pA=tot('A','O'), pR=tot('R','S'), pV=tot('V','D');
    const portraitSrc = (window.__NY27_MBTI_PORTRAITS && window.__NY27_MBTI_PORTRAITS[code])
      || (window.__NY27_HOST_ART && window.__NY27_HOST_ART.cyber_mbti_master);
    const portraitHtml = portraitSrc
      ? `<img class="mbti-hero-img" src="${portraitSrc}" alt="${shortTitle}">`
      : renderCharacterSVG(code, res);

    const bars = [
      ['外向链接 E', pE, '低调潜行 I', 100-pE, 'red'],
      ['AI 先锋 A',  pA, '实战老炮 O', 100-pA, 'cyan'],
      ['激进扩量 R', pR, '稳健利润 S', 100-pR, 'cyan'],
      ['视觉美学 V', pV, '数据算账 D', 100-pV, 'cyan']
    ];

    profilePanel.innerHTML = `
      <div class="mbti-stage">
        <div class="mbti-left">${portraitHtml}</div>
        <div class="mbti-right">
          <div class="mbti-subline"><span class="line"></span>2027 · 跨境人格测试<span class="line"></span></div>
          <div class="mbti-title-row">
            <h2 class="mbti-big-title">${shortTitle}</h2>
            <span class="mbti-code-badge">${code}</span>
          </div>
          <div class="mbti-motto">${motto}</div>

          <div class="mbti-bars">
            ${bars.map(([l, lv, r, rv, tone]) => `
              <div class="mbti-bar-row">
                <div class="mbti-bar-labels"><span>${l} ${lv}%</span><span>${r} ${rv}%</span></div>
                <div class="mbti-track">
                  <div class="mbti-fill ${tone}" style="width:${lv}%"></div>
                  <div class="mbti-fill-r" style="width:${rv}%"></div>
                  <div class="mbti-diamond" style="left:${lv}%"></div>
                </div>
              </div>
            `).join('')}
          </div>

          <div class="mbti-analysis">
            <div class="mbti-ana-badge">剖<br>析</div>
            <div class="mbti-ana-body">
              <div><b>深度剖析</b><span>${res.desc}</span></div>
              <div><b>避坑忠告</b><span>${res.warn.replace(/^避坑忠告：?/, '')}</span></div>
              <div class="mbti-ana-extra"><span>${res.luck}</span> · <span>${res.ally}</span></div>
            </div>
          </div>

          <div class="mbti-actions">
            <button type="button" class="cyber-btn-red" id="qPoster">✎ 生成人格海报</button>
            <button type="button" class="cyber-btn-out" id="qCopy">📋 复制结果发群</button>
            <button type="button" class="cyber-btn-out" id="qRedo">↻ 重新测试</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById('qPoster').onclick = ()=> quizPoster('2027 跨境人格测试', res.name, [res.desc, res.luck, res.warn, res.ally], Date.now(), false);
    document.getElementById('qCopy').onclick = ()=>{
      const txt = `【我的 2027 跨境人格测试（${mode}题版）】\n人格：${res.name}\nE${pE}% / A${pA}% / R${pR}% / V${pV}%\n${res.desc}\n${res.luck}\n${res.ally}\nBrainyXia 跨境聊聊群 2027`;
      const manual=()=>prompt('请手动复制人格报告',txt);
      if(!navigator.clipboard)return manual();
      navigator.clipboard.writeText(txt).then(()=>toast('跨境人格报告已复制！'),manual);
    };
    document.getElementById('qRedo').onclick = ()=> startQuiz(mode);
  }

  window.__NY27_SHOW_MBTI_DEMO = () => { dim = {E:6,I:22,A:16,O:14,R:12,S:16,V:14,D:15}; showResult(); };
  startQuiz(50);
})();

  window.storageKey = storageKey;
  window.closed2027 = closed;
function openTarotReport(previewMode,list){
    const total = list.length;
    const cTop = list.filter(x => cards[x.i][0] === '上上签').length;
    const cUp = list.filter(x => cards[x.i][0] === '上签').length;
    const cEgg = list.filter(x => cards[x.i][0] === '彩蛋签' || hidden27.includes(x.i)).length;
    const cLow = list.filter(x => cards[x.i][0] === '下签').length;
    const score = Math.min(99, 84 + cTop * 3 + cUp * 2 + cEgg * 5 + Math.min(8, total));
    const arcana = cTop >= 2 ? 'XIX · 太阳（正位） × 紫微星照'
      : cEgg >= 1 ? 'X · 命运之轮（正位） × 贵人天降'
      : total >= 5 ? 'XXI · 世界（正位） × 三阳开泰' : 'XVII · 星星（正位） × 鸿运启程';
    const topCards = [...new Set(list.slice(0, 4).map(x => cards[x.i][1]))].join(' · ');
    const luckyMonth = ['3月春促', '7月Prime Day', '10月秋季大促', '11月黑五网一'][(total + cTop) % 4];
    const luckyColor = ['烈焰红', '电光青', '曜石黑', '钛银金'][(total + cEgg) % 4];
    const wealth = cTop >= 1 ? '正财与爆款红利齐飞！高能量签象预示 2027 结算利润率显著抬升，现金流充裕稳健。'
      : '稳步聚财之象！2027 告别“订单大卖、结算慈善”，每一笔广告费都能高效回流成纯利。';
    const career = '自然流量与 Rufus/AI 推荐权重同步走高，老链接焕发第二春，新品冷启动破局极快。';
    const guard = cLow > 0 ? `曾抽到的 ${cLow} 支警示签已帮你提前化解 2027 的库存与审核暗礁——逢凶化吉，合规绿灯！`
      : '全年账户健康稳如泰山，TIC/DV 审核与品牌备案顺遂，跟卖与小红旗统统绕道。';
    const ally = '贵人宫大亮！在跨境聊聊群与友群联动中极易遇见点拨你的关键同行，AI + Skill 事半功倍。';
    const badge=previewMode?'塔罗预演 · 独立三签 · 仅供娱乐':'元旦塔罗 · 本机签册 · 仅供娱乐';
    const safe=document.createElement('span');safe.textContent=who;
    const tm = el('tarotModal');
    tm.innerHTML = `
      <div style="text-align:center;">
        <div style="font-size:12px;letter-spacing:2px;color:#ff3b5c;font-weight:700;">${badge}</div>
        <h2 style="margin:8px 0 4px;font-size:22px;color:#fff;">${arcana}</h2>
        <div style="font-size:13px;color:#cbd5e1;">${safe.innerHTML} · 本次集签 <b style="color:#ff3b5c;">${total}</b> 支 · 综合运势 <b style="color:#22e5ff;">${score} 分</b></div>
        <div style="font-size:12px;color:#94a3b8;margin-top:6px;">核心签阵：${topCards}</div>
      </div>
      <div class="t-grid">
        <div class="t-card"><b>💰 财帛宫 · 利润与现金流</b>${wealth}</div>
        <div class="t-card"><b>🚀 官禄宫 · 爆款与自然流</b>${career}</div>
        <div class="t-card"><b>🛡️ 护法宫 · 合规与化煞</b>${guard}</div>
        <div class="t-card"><b>🤝 贵人宫 · 社群与 AI 助力</b>${ally}</div>
      </div>
      <div style="background:rgba(255,31,61,0.1);border:1px solid rgba(255,31,61,0.35);border-radius:6px;padding:10px 14px;font-size:13px;color:#e2e8f0;margin-bottom:14px;">
        2027 开运色：<b>${luckyColor}</b> ｜ 爆发月：<b>${luckyMonth}</b> ｜ 箴言：<b>借势 AI 破局，稳守利润长青</b>
      </div>
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
        <button class="gold" id="tPoster">保存塔罗运势海报</button>
        <button id="tCopy">复制报告</button>
        <button onclick="this.closest('dialog').close()">关闭</button>
      </div>
    `;
    if(!tm.open)tm.showModal();if(previewMode)btn(tm,'再来一次',deal);tm.scrollTop=0;
    const shareTxt = `【${badge}】 【2027 卖家塔罗×卦象终极运势报告】\n命盘：${arcana}（综合 ${score} 分）\n${safe.innerHTML} · 本次集签 ${total} 支\n财帛宫：${wealth}\n官禄宫：${career}\n开运色：${luckyColor} · 爆发月：${luckyMonth}`;
    el('tCopy').onclick=async()=>{try{await navigator.clipboard.writeText(shareTxt);el('tCopy').textContent='已复制'}catch{prompt('复制报告',shareTxt)}};
    el('tPoster').onclick = () => {
      tm.close();
      poster27(previewMode?'塔罗预演':'元旦塔罗', `${arcana} · ${score}分`, [
        `集签 ${total} 支 · 核心签阵：${topCards}`,
        `财帛宫：${wealth}`, `官禄宫：${career}`,
        `开运色：${luckyColor} · 爆发月：${luckyMonth}`
      ], Date.now(), false);
    };
  }
window.result=(w,b,txt,x)=>{
 if(w!==$('#player iframe')?.contentWindow)return
 const name=el('gameName').textContent
 const d=b.ownerDocument
 d.getElementById('extraResult')?.remove()
 const wrap=d.createElement('div')
 wrap.id='extraResult'
 wrap.style='text-align:center;color:#ffda95;padding:10px;line-height:1.6'
 const lines=txt.split('\n').slice(1,4)
 wrap.textContent=x.title+' · '+(name==='赛博节拍'?'得分 ':name==='赛博静谷'?'目标 ':'击毁 ')+x.n
 b.parentElement.before(wrap)
 if(name==='赛博星港')b.parentElement.before(wrap)
 btn(wrap,'保存战绩海报',()=>poster27(name,x.title,lines,Date.now(),true)).style='display:block;background:#ffda95;border:none;padding:10px 18px;margin:8px auto;border-radius:24px;color:#251235'
 b.onclick=async()=>{try{await navigator.clipboard.writeText(txt);b.textContent='已复制'}catch{b.textContent='复制失败，可保存海报'}}
}
const tm=el('tarotModal')
function deal(){
 const deck=cards.map((_,i)=>i),picked=[]
 tm.innerHTML='<button style="float:right" onclick="this.closest(\'dialog\').close()">关闭</button><h2>星夜塔罗</h2><p>预演 · 翻开三张牌，不计入签册</p><div id="spread"></div><button id="again">重新洗牌</button> '
 el('again').onclick=deal
 for(let j=0;j<6;j++){
 const i=deck.splice(Math.floor(R()*deck.length),1)[0]
 const b=btn(el('spread'),'✧',()=>{
 if(picked.length===3)return
 b.disabled=true;b.textContent=cards[i][1];picked.push({i})
 if(picked.length===3){
 all('#spread button').forEach(x=>x.disabled=true)
 btn(tm,'查看塔罗报告',()=>openTarotReport(true,picked),'gold').id='reveal'
 }
 })
 b.setAttribute('aria-label','翻牌 '+(j+1))
 }
 if(!tm.open)tm.showModal()
}
el('tarot').onclick=el('practice').onclick=deal
el('report').onclick=()=>{
 if(Date.now()<target)return toast('北京时间元旦零点开放，可先预演')
 if(!get(listKey()).length)return toast('请先抽一支开运签')
 openTarotReport(false,get(listKey()))
}

  identity();
  const headerStrong = document.querySelector('header strong');
  if (headerStrong) {
    headerStrong.innerHTML = `
      <svg class="bx-star" viewBox="0 0 32 32" fill="none" aria-hidden="true">
        <path d="M16 2L19.5 12.5L30 16L19.5 19.5L16 30L12.5 19.5L2 16L12.5 12.5L16 2Z" fill="#ff1f3d"/>
        <path d="M16 7L18 14L25 16L18 18L16 25L14 18L7 16L14 14L16 7Z" fill="#ff8fa0"/>
      </svg>
      <span class="bx-en">BrainyXia</span>
      <span class="bx-zh">头脑风暴科技</span>
    `;
  }

  const header = document.querySelector('header');
  if (header && !el('userTrigger')) {
    const btn = document.createElement('button');
    btn.id = 'userTrigger';
    btn.type = 'button';
    btn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="8" r="4"/><path d="M4 20c1.6-3.6 4.6-5.5 8-5.5s6.4 1.9 8 5.5"/>
      </svg>
      <span id="userLabel"></span>
      <span style="opacity:.7;font-size:11px;">▾</span>
    `;
    header.appendChild(btn);
    btn.onclick = (e) => {
      e.stopPropagation();
      el('identity')?.classList.toggle('open');
    };
    document.addEventListener('click', (e) => {
      const idBox = el('identity');
      if (idBox && idBox.classList.contains('open') && !idBox.contains(e.target) && !btn.contains(e.target)) {
        idBox.classList.remove('open');
      }
    });
    setInterval(() => {
      const lbl = el('userLabel');
      if (lbl && typeof who !== 'undefined' && lbl.textContent !== who) lbl.textContent = who;
    }, 600);
  }

// Existing buttons keep their storage, clock, opt-in and download handlers.
let dockTab=0,dockSerial=0
async function paintBoard(){
 if(view||document.hidden)return
 const i=dockTab, id=++dockSerial, rows=el('hbRows')
 let data
 try{
   data=await requestBoard(i)
   if(!Array.isArray(data.rows))throw Error()
 }catch{
   if(id===dockSerial)rows.textContent='公开榜未连接，稍后重试'
   return
 }
 if(id!==dockSerial||i!==dockTab)return
 rows.replaceChildren()
 for(const x of data.rows.slice(0,5)){
  const r=document.createElement('div')
  r.className='hb-row'+(x.place===1?' top1':'')
  r.innerHTML='<span class="hb-left"><span class="hb-idx"></span><span class="hb-name"></span></span><span class="hb-val"></span>'
  r.querySelector('.hb-idx').textContent=x.place
  r.querySelector('.hb-name').textContent=x.who+' #'+x.tag
  r.querySelector('.hb-val').textContent=i===1?x.n+' 波 · '+x.hp+' HP':metric(i,x)
  r.title=metric(i,x); rows.append(r)
 }
 if(!rows.childElementCount)rows.textContent='暂无成绩 · 结算后可自愿公开'
}
;['幸存者','防线','勇者'].forEach((name,i)=>btn(el('hbTabs'),name,()=>{
 dockTab=i;el('hbRows').textContent='正在读取公开榜…';all('#hbTabs button').forEach((b,j)=>b.classList.toggle('on',i===j));paintBoard()
},i===0?'on':''))
paintBoard();setInterval(paintBoard,20000);addEventListener('online',paintBoard);document.addEventListener('visibilitychange',paintBoard)
all('nav button')[0].addEventListener('click',paintBoard)
el('dmTogglePill').onclick=()=>{
 el('toggle').click()
 el('dmTogglePill').classList.toggle('off',!dan)
 el('dmTogglePill').firstElementChild.textContent=dan?'开':'关'
}
const labelNick=()=>{
 el('userLabel').textContent=who
 el('nick').value=who
}
labelNick()
el('identity').addEventListener('change',()=>{labelNick();el('publish').checked=false;el('publish').onchange?.()})
el('identity').append(el('now'))
el('identity').append(el('scope'))
el('now').textContent='北京时间'
el('userTrigger').setAttribute('aria-label','更改本机昵称')
addEventListener('keydown',e=>{if(e.key==='Escape')el('identity').classList.remove('open')})
new MutationObserver(ms=>{
 for(const m of ms)for(const n of m.addedNodes){
  if(n.nodeType!==1)continue
  const badge=n.querySelector('span')?.textContent
  const raw=n.textContent,ix=raw.indexOf(' ✦ ')
  const parts=[badge||(ix>0?raw.slice(0,ix):'跨年夜'),'|',badge?raw.slice(badge.length):ix>0?raw.slice(ix+3):raw,'///']
  n.replaceChildren(...parts.map((s,i)=>Object.assign(document.createElement('span'),{textContent:s,className:'dm-'+['author','sep','msg','hatch'][i]})))
 }
}).observe(el('stream'),{childList:true})
function styleBook(){
 const c=cards[selected]
 const stage=el('cyberFortuneStage')
 const text=(s,v)=>stage.querySelector(s).textContent=v
 text('.fortune-stick-grade',c?c[0]:'开运')
 text('.fortune-big-title',c?c[1]:'跨年行大运')
 text('.fortune-num-badge',c?'第'+String(selected+1).padStart(3,'0')+'签':'待抽签')
 text('.fortune-poem',c?c[2].replace(/^签诗[：:]\s*/,'').replace(/([，。！？；])\s*/g,'$1\n').trim():'静心许愿，\n翻开新年的第一份惊喜。')
 text('.fortune-explain-text',c?c[3].replace(/^解[曰签][：:]\s*/,''):'每个昵称每小时可抽一次，北京时间整点刷新。')
 text('.fortune-count','已集齐 '+get(listKey()).length+' 支开运签')
 el('fullText').hidden=!c||!c[4]
 el('meaning').textContent=c?c.slice(4).join('\n'):''
 el('draw').textContent=c?'再抽一签':'抽一支开运签'
}
styleBook()

const celebration=document.createElement('div')
celebration.id='midnightBanner'
celebration.textContent='2027 新年快乐 · 十城焰火盛典'
el('home').prepend(celebration)

  refresh();
  setInterval(updateTime, 500);
  addEventListener('storage', refresh);
  if (location.hash === '#arcade') all('nav button')[3].click();
})();
