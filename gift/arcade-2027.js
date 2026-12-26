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
        el('identity').lastChild.textContent = '存储空间不足，新增记录仅本次有效';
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
    bar.lastChild.textContent = normal === mem ? '仅本次有效' : '签册与三榜按昵称记录，同名共用';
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
    updateTime();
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
    if (frozen !== closed()) boards();
  }
  function scoreKey(i) {
    return 'ny27:rank:' + i;
  }
  function cmp(i, a, b) {
    return i === 1 ? b.n - a.n || b.hp - a.hp : b.n - a.n;
  }
  function metric(i, x) {
    return i === 0
      ? 'GMV $' + x.n.toLocaleString()
      : i === 1
        ? x.n + ' 波 · 健康 ' + x.hp + '/20'
        : x.role + ' · $' + x.n.toLocaleString();
  }
  function boards() {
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
      ['按 GMV 排名', '先比守住波数，再比剩余健康', '仅通关入榜 · 分职业比结余现金流'][tab] +
      ' · 同分并列';
    el('cut').textContent =
      (frozen ? '榜单已冻结，仍可练习' : '本机每人取最佳') + ' · 北京时间 2027/01/01 00:00 截止';
    let a = get(scoreKey(tab)).sort((a, b) => cmp(tab, a, b)),
      rows = el('rows');
    rows.replaceChildren();
    if (!a.length) rows.textContent = '✧　等待首位挑战者　✧';
    for (let role of new Set(a.map((x) => x.role))) {
      let group = a.filter((x) => x.role === role),
        rank;
      group.forEach((x, i) => {
        if (!i || cmp(tab, x, group[i - 1])) rank = i + 1;
        let d = document.createElement('div');
        d.textContent = '第 ' + rank + ' 名　' + x.who + '　' + metric(tab, x);
        rows.append(d);
      });
    }
  }
  window.record2027 = function (w, b, s, x) {
    if (w !== el('player').querySelector('iframe')?.contentWindow) return;
    let i = (tab = names.indexOf(el('gameName').textContent));
    if (i < 0) return;
    let t = Date.now(),
      k = scoreKey(i),
      a = get(k),
      prev = a.find((y) => y.who === who && x.role === y.role),
      status = closed()
        ? '截止后练习'
        : i === 2 && !x.win
          ? '未通关 · 继续加油'
          : prev && cmp(i, x, prev) >= 0
            ? '保留原最佳'
            : '本机最佳';
    if (status === '本机最佳') {
      put(k, [...a.filter((y) => y !== prev), { ...x, who, t }]);
      boards();
    }
    let summary = who + ' · ' + status + '\n' + s;
    b.onclick = async () => {
      try {
        await navigator.clipboard.writeText(summary);
        b.textContent = '✓ 已复制战绩';
      } catch {
        b.textContent = '复制失败，点此重试或保存海报';
      }
    };
    let note = b.ownerDocument.createElement('p');
    note.style = 'color:#ffda95;margin:10px 0;text-align:center';
    note.textContent = status + '　' + metric(i, x);
    b.before(note);
    btn(
      note,
      '保存战绩海报',
      () =>
        poster27(
          names[i],
          x.win ? '挑战成功' : '再接再厉',
          [
            x.title,
            metric(i, x),
            i === 0
              ? '坚持 ' + x.time + ' 秒 · 击退 ' + x.kills + ' 只'
              : i === 1
                ? '击退 ' + x.kills + ' 个威胁'
                : x.win
                  ? '通关'
                  : '未通关',
            status,
          ],
          t,
          true,
        ),
      'wave-btn',
    ).style =
      'display:block;margin:10px auto;padding:12px 22px;border-radius:25px;border:0;background:#ffda95;color:#251235;font-weight:bold';
  };
  function poster27(title, tag, lines, t, score) {
    let canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1620;
    let c = canvas.getContext('2d');
    landscape(c, 1080, 1620);
    c.fillStyle = '#04122aed';
    c.fillRect(70, 180, 940, 1180);
    c.strokeStyle = '#ffd691';
    c.lineWidth = 3;
    c.strokeRect(44, 44, 992, 1532);
    c.lineWidth = 1;
    c.strokeRect(56, 56, 968, 1508);
    function line(s, y, n, color = '#ffe0a0') {
      c.textAlign = 'center';
      c.fillStyle = color;
      c.font = 'bold ' + n + 'px "Songti SC",serif';
      c.fillText(s, 540, y, 835);
    }
    line('B R A I N Y X I A   /   2 0 2 7', 133, 34);
    line('✦　' + tag + '　✦', 275, 38);
    line(title, 395, 80);
    line(who + '　·　北京 ' + bj(t), 480, 32, '#bee0f7');
    if (score) {
      lines.forEach((s, i) =>
        line(s, 660 + i * 135, [50, 66, 40, 37][i], i === 1 ? '#ffcc77' : '#fff3dc'),
      );
      line('晒出跨年战绩　·　一起迎接 2027', 1250, 35);
    } else {
      let y = 570;
      lines.forEach((s, i) => {
        let chars = Array.from(s),
          n = i === 0 ? 37 : 31;
        while (chars.length) {
          line(chars.splice(0, i === 0 ? 21 : 25).join(''), y, n, i ? '#fff5dc' : '#ffda95');
          y += 48;
        }
        y += 30;
      });
    }
    line(score ? '本机战绩  ·  仅供娱乐' : '跨年行大运  ·  仅供娱乐', 1460, 32);
    let a = $('#photo a');
    a.href = $('#photo img').src = canvas.toDataURL();
    a.download = title + '-2027.png';
    el('photo').showModal();
  }
  function refresh() {
    book();
    boards();
  }
  window.storageKey = storageKey;
  window.closed2027 = closed;
  identity();
  refresh();
  setInterval(updateTime, 500);
  addEventListener('storage', refresh);
  if (location.hash === '#arcade') all('nav button')[3].click();
})();
