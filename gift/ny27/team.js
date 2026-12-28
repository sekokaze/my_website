(()=>{
  const FOUNDERS = [
    { name:'懒人哥', role:'内容与直播', mp:'AMZ边缘懒人', mpLabel:'公众号：AMZ边缘懒人 · 75篇原创', bio:'替第一次看报表的卖家提问。直播时从一个具体的困惑讲起，把广告判断和工具操作拆开，一步步演示给卖家看。' },
    { name:'老马', role:'产品与交付', mp:'老马的运营笔记', mpLabel:'公众号：老马的运营笔记', bio:'跟着卖家走一遍试用流程，从准备表格到读懂结果。把大家卡住的地方记下来，和团队商量下一版先改哪一步。' },
    { name:'Richard老冯', role:'亚马逊广告与运营', mp:'老冯聊跨境', mpLabel:'公众号：老冯聊跨境', bio:'从投放目标和商品情况判断广告表现。给 AI 写判断规则时，也要列出例外，提醒运营哪些建议需要自己再查一次。' },
    { name:'奋进哥Oliver', role:'AI 与自动化', mp:'奋进哥运营宝藏屋', mpLabel:'公众号：奋进哥运营宝藏屋', bio:'把广告判断规则写进程序。用 Python 整理表格，让 AI 标出值得关注的搜索词，再把判断依据和原始数据放在一起，方便逐条核对。' }
  ];

  function openTeamModal() {
    let dlg = document.getElementById('teamModal');
    if (!dlg) {
      dlg = document.createElement('dialog');
      dlg.id = 'teamModal';
      dlg.style.cssText = 'max-width:720px;width:93vw;padding:24px;background:linear-gradient(155deg,#141a2b,#090d16);border:1.5px solid #ff2442;color:#f8fafc;border-radius:12px;box-shadow:0 0 42px rgba(255,31,61,0.45);';
      document.body.appendChild(dlg);
    }
    dlg.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
        <div>
          <div style="font-size:11px;color:#22e5ff;letter-spacing:2px;font-weight:800;">MEET BRAINYXIA · 头脑风暴</div>
          <h2 style="font-size:22px;font-weight:900;color:#fff;margin:2px 0 0;">头脑风暴 · 认识四位伙伴</h2>
        </div>
        <button type="button" id="closeTeamDlg" aria-label="关闭伙伴介绍" style="padding:0;display:grid;place-items:center;line-height:1;flex-shrink:0;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.25);color:#fff;width:32px;height:32px;border-radius:6px;cursor:pointer;font-size:15px;">✕</button>
      </div>
      <p style="font-size:12.5px;color:#94a3b8;margin:4px 0 0;">懒人哥、老马、Richard老冯和奋进哥Oliver。同一份广告报告，四个人会从哪里看起？（点击公众号名复制，再到微信搜索）</p>
      <div class="tm-grid">
        ${FOUNDERS.map(f => `
          <div class="tm-card">
            <div><b>${f.name}</b><span class="tm-role">${f.role}</span></div>
            <button type="button" class="tm-mp" data-copy="${f.mp}" aria-label="复制公众号名 ${f.mp}">${f.mpLabel}</button>
            <p>${f.bio}</p>
          </div>
        `).join('')}
      </div>
      <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap;margin-top:8px;">
        <button type="button" id="closeTeamDlg2" style="background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.25);color:#e2e8f0;padding:9px 16px;border-radius:6px;font-size:13px;font-weight:700;cursor:pointer;">关闭</button>
      </div>
    `;
    dlg.showModal();
    dlg.querySelectorAll('.tm-mp[data-copy]').forEach(tag => {
      tag.onclick = async () => {
        const name = tag.dataset.copy, old = tag.textContent;
        tag.disabled = true;
        try {
          await navigator.clipboard.writeText(name);
          tag.textContent = '已复制「' + name + '」，去微信搜一搜';
          setTimeout(() => { tag.textContent = old; tag.disabled = false; }, 2200);
        } catch {
          tag.disabled = false;
          prompt('无法自动复制，请手动复制公众号名', name);
        }
      };
    });
    dlg.querySelector('#closeTeamDlg').onclick = () => dlg.close();
    dlg.querySelector('#closeTeamDlg2').onclick = () => dlg.close();
  }

  // Add clean top-nav button with the EXACT same style as 跨年烟花 / 卖家开运签 / 跨境人格测试 / 跨年游戏厅
  const navEl = document.querySelector('header nav');
  if (navEl && !document.getElementById('teamNavBtn')) {
    const nb = document.createElement('button');
    nb.id = 'teamNavBtn';
    nb.type = 'button';
    nb.textContent = '头脑风暴';
    nb.onclick = openTeamModal;
    navEl.appendChild(nb);
  }
})();
