// ===== View render functions =====

const CHEVRON_ICON = '<svg class="disclosure-chevron" viewBox="0 0 24 24" fill="none"><path d="M6 9l6 6 6-6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const EYE_ICON = '<svg viewBox="0 0 24 24" fill="none"><path d="M1.5 12S5 5 12 5s10.5 7 10.5 7-3.5 7-10.5 7S1.5 12 1.5 12z" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="3" stroke="currentColor" stroke-width="1.8"/></svg>';
const EYE_OFF_ICON = '<svg viewBox="0 0 24 24" fill="none"><path d="M3 3l18 18M10.6 5.2A10.7 10.7 0 0 1 12 5c7 0 10.5 7 10.5 7a15.6 15.6 0 0 1-3.1 4M6.4 6.5C3.4 8.4 1.5 12 1.5 12s3.5 7 10.5 7a10.4 10.4 0 0 0 4.2-.9M9.9 9.9a3 3 0 0 0 4.2 4.2" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';

// เกจครึ่งวงกลม (ไฮไลท์หลักของหน้า Dashboard) แสดง % ความคืบหน้าไปยัง Tier ถัดไป — โทนอุ่นตามธีมเดิม ไม่ใช่เขียวแบบต้นฉบับ
// ค่า stroke-dashoffset เริ่มต้นตั้งเป็นเต็ม (ว่าง) แล้วให้ renderDashboard เซ็ตเป็น data-offset ผ่าน rAF เพื่อให้เกจ "วิ่งเติม" ตอนเข้าหน้า
function tierGaugeSvg(pct) {
  const p = Math.max(0, Math.min(100, pct));
  const R = 90, CX = 110, CY = 110;
  const len = Math.PI * R;
  const offset = len * (1 - p / 100);
  const theta = (180 - 1.8 * p) * Math.PI / 180;
  const dotX = (CX + R * Math.cos(theta)).toFixed(1);
  const dotY = (CY - R * Math.sin(theta)).toFixed(1);
  return `
    <svg class="gauge-svg" viewBox="0 0 220 126" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="tierGaugeGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#C99F84"/>
          <stop offset="0.55" stop-color="#A8705C"/>
          <stop offset="1" stop-color="#3A2C28"/>
        </linearGradient>
        <linearGradient id="tierShimmerGrad" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fff" stop-opacity="0"/>
          <stop offset="0.5" stop-color="#fff" stop-opacity=".95"/>
          <stop offset="1" stop-color="#fff" stop-opacity="0"/>
          <animateTransform attributeName="gradientTransform" type="translate" values="-1.4 0; 1.4 0; -1.4 0" keyTimes="0;0.5;1" dur="2.6s" repeatCount="indefinite"/>
        </linearGradient>
      </defs>
      <path d="M20 110 A90 90 0 0 1 200 110" stroke="var(--c-secondary)" stroke-opacity="0.7" stroke-width="15" stroke-linecap="round"/>
      <path class="gauge-value" d="M20 110 A90 90 0 0 1 200 110" stroke="url(#tierGaugeGrad)" stroke-width="15" stroke-linecap="round"
            stroke-dasharray="${len.toFixed(1)}" data-offset="${offset.toFixed(1)}"
            style="stroke-dashoffset:${len.toFixed(1)}"/>
      <path class="gauge-shimmer" d="M20 110 A90 90 0 0 1 200 110" stroke="url(#tierShimmerGrad)" stroke-width="15" stroke-linecap="round"
            stroke-dasharray="${len.toFixed(1)}" data-offset="${offset.toFixed(1)}"
            style="stroke-dashoffset:${len.toFixed(1)}"/>
      <circle class="gauge-dot" cx="${dotX}" cy="${dotY}" r="6.5" fill="#fff" style="opacity:0"/>
    </svg>
  `;
}

function getTierIcon(tierKey) {
  const icons = {
    bronze: '<svg viewBox="0 0 24 24" fill="currentColor" style="width:20px;height:20px"><path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/></svg>', // 4-point spark/star
    silver: '<svg viewBox="0 0 24 24" fill="currentColor" style="width:22px;height:22px"><path d="M9 4l1.5 4.5L15 10l-4.5 1.5L9 16l-1.5-4.5L3 10l4.5-1.5zM19 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/></svg>', // double spark
    gold: '<svg viewBox="0 0 24 24" fill="currentColor" style="width:22px;height:22px"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>', // star
    platinum: '<svg viewBox="0 0 24 24" fill="currentColor" style="width:22px;height:22px"><path d="M12 2L16 6L21 4L19 13H5L3 4L8 6L12 2zM5 15h14v2H5zM5 19h14v2H5z"/></svg>', // crown
    diamond: '<svg viewBox="0 0 24 24" fill="currentColor" style="width:22px;height:22px"><path d="M6 2l-4 6 10 14 10-14-4-6H6zm1.2 2h9.6l2.7 4H4.5l2.7-4z"/></svg>', // diamond cut gem
  };
  return icons[tierKey] || '';
}

function proceduresIndex(user) {
  const map = {};
  for (const p of Store.getProcedures()) map[p.id] = p;
  return map;
}

function rerender() {
  render();
}

// ---------- Dashboard ----------
function renderDashboard(root, user) {
  const logs = Store.getAllLogs();
  const today = new Date();
  const todayStr = toDateStr(today);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);
  const calendarWeekStart = startOfWeek(today, user.settings.weekStart);
  const weekEnd = addDays(calendarWeekStart, 6);
  // "สัปดาห์นี้" ไม่ควรดึงวันจากเดือนก่อนหน้ามารวม — ตัดจุดเริ่มต้นสัปดาห์ไม่ให้ย้อนก่อนวันที่ 1 ของเดือนนี้
  // (เช่นต้นเดือนที่ตกวันอาทิตย์ สัปดาห์ปฏิทินปกติจะย้อนไปเริ่มวันจันทร์ของเดือนก่อน ทำให้ยอดสัปดาห์นี้ปนกับเดือนที่แล้ว)
  const weekStart = calendarWeekStart < monthStart ? monthStart : calendarWeekStart;

  const todayTotal = sumRange(logs, today, today);
  const weekTotal = sumRange(logs, weekStart, weekEnd);
  const monthTotal = sumRange(logs, monthStart, monthEnd);
  const todayLog = logs[todayStr];
  const todayCount = todayLog ? todayLog.entries.length : 0;

  const { tier, next, progressPct } = currentTier(monthTotal, TIERS);
  const incomeHidden = isIncomeHidden();
  const dashMoney = (value, key) => incomeHidden
    ? '<span class="baht">฿</span><span class="money-masked">••••</span>'
    : (key ? moneySpan(key, value) : fmtMoney(value));
  const remainLabel = next ? `อีก ${dashMoney(next.min - monthTotal)} ถึง ${next.en}` : 'ระดับสูงสุด';

  const recentDays = dailySeries(logs, addDays(today, -6), today).reverse();

  root.innerHTML = `
    <div class="dash-grid">
      <div class="dash-main">
        <div class="card dash-hero-panel">
          <button class="income-toggle-icon-btn" id="btn-toggle-income" aria-pressed="${incomeHidden}" title="${incomeHidden ? 'แสดงรายได้' : 'ซ่อนรายได้'}">
            ${incomeHidden ? EYE_OFF_ICON : EYE_ICON}
          </button>
          <div class="hero-card">
            <div class="hero-tier">
              <div class="kicker" style="text-align:center">This Month's Tier</div>
              <div class="gauge-wrap">
                ${tierGaugeSvg(progressPct)}
                <div class="gauge-center">
                  <div class="gauge-pct">${progressPct}%</div>
                  <div class="tier-name">${tier.en}</div>
                </div>
              </div>
              <div class="progress-meta"><span>${dashMoney(monthTotal, 'dash-tier-month')} สะสม</span><span>${remainLabel}</span></div>
            </div>
            <div class="hero-today card-dark">
              <div class="kicker">รายได้วันนี้</div>
              <div class="today-amount">${dashMoney(todayTotal, 'dash-today')}</div>
              <div class="kicker" style="margin-top:3px">${todayCount > 0 ? todayCount + ' หัตถการวันนี้' : 'ยังไม่มีรายการ'}</div>
            </div>
          </div>

          <div class="stat-strip">
            <div class="stat-seg"><div class="label">วันนี้</div><div class="value">${dashMoney(todayTotal, 'dash-stat-today')}</div></div>
            <div class="stat-seg"><div class="label">สัปดาห์นี้</div><div class="value">${dashMoney(weekTotal, 'dash-stat-week')}</div></div>
            <div class="stat-seg"><div class="label">เดือนนี้</div><div class="value">${dashMoney(monthTotal, 'dash-stat-month')}</div></div>
          </div>
        </div>

        <button class="btn btn-primary btn-block" id="btn-go-entry">+ เพิ่มรายการวันนี้</button>
      </div>

      <div class="dash-side">
        <div class="section-label">7 วันล่าสุด</div>
        <details class="disclosure">
          <summary class="card disclosure-summary-row">
            <div class="ledger-item" style="border:none;padding:0;flex:1">
              <div class="ledger-name">${THAI_DAYS_SHORT[recentDays[0].date.getDay()]} ${recentDays[0].date.getDate()} ${THAI_MONTHS[recentDays[0].date.getMonth()]}${recentDays[0].dateStr === todayStr ? ' · วันนี้' : ''}</div>
              <div class="ledger-sub">${recentDays[0].count > 0 ? dashMoney(recentDays[0].total) : '—'}</div>
            </div>
            ${CHEVRON_ICON}
          </summary>
          <div class="card disclosure-body">
            ${recentDays.slice(1).map(d => `
              <div class="ledger-item">
                <div class="ledger-name">${THAI_DAYS_SHORT[d.date.getDay()]} ${d.date.getDate()} ${THAI_MONTHS[d.date.getMonth()]}${d.dateStr === todayStr ? ' · วันนี้' : ''}</div>
                <div class="ledger-sub">${d.count > 0 ? dashMoney(d.total) : '—'}</div>
              </div>`).join('')}
          </div>
        </details>
      </div>
    </div>
  `;
  document.getElementById('btn-go-entry').addEventListener('click', () => { UI.entryDate = todayStr; navigate('entry'); });
  document.getElementById('btn-toggle-income').addEventListener('click', toggleIncomeHidden);

  // เกจวิ่งเติมตอนเข้าหน้า — ต้องรอ 1 เฟรมให้ browser paint ค่าเริ่มต้น (offset เต็ม/ว่าง) ก่อน แล้วค่อยเปลี่ยนเป็นค่าจริงเพื่อให้ transition ทำงาน
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      const val = root.querySelector('.gauge-value');
      const shimmer = root.querySelector('.gauge-shimmer');
      const dot = root.querySelector('.gauge-dot');
      if (val) val.style.strokeDashoffset = val.getAttribute('data-offset') + 'px';
      if (shimmer) shimmer.style.strokeDashoffset = shimmer.getAttribute('data-offset') + 'px';
      if (dot) { dot.style.transition = 'opacity .3s ease .85s'; dot.style.opacity = '1'; }
    });
  });
}

// ---------- Daily Entry ----------
function renderEntry(root, user) {
  const dateObj = parseDateStr(UI.entryDate);
  const log = Store.getLog(UI.entryDate) || { entries: [] };
  const procIndex = proceduresIndex(user);

  function filteredList() {
    const q = UI.entryQuery.trim().toLowerCase();
    if (q) return Store.getProcedures().filter(p => (p.name + ' ' + p.categoryKey).toLowerCase().includes(q));
    return Store.getProcedures().filter(p => p.categoryKey === UI.entryCat);
  }

  // หัตถการที่คนนี้เลือกบ่อยที่สุด — นับจากประวัติของตัวเอง (Store.getAllLogs) ไม่ต้องตั้งค่าอะไรเลย
  // แต่ละคนในทีมทำงานไม่เหมือนกัน ลิสต์นี้เลยต่างกันไปตามการใช้งานจริงของแต่ละคนโดยอัตโนมัติ
  function frequentProcedures(limit) {
    const logs = Store.getAllLogs();
    const counts = {};
    Object.values(logs).forEach(day => {
      (day.entries || []).forEach(e => { counts[e.procId] = (counts[e.procId] || 0) + 1; });
    });
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([id]) => procIndex[id])
      .filter(Boolean)
      .slice(0, limit);
  }

  // แถวหัตถการ: ปกติเหมือนเดิม (ปุ่ม + นับเคสราคาเต็ม) — ถ้ามีเคสที่ได้ครึ่งราคาให้กดลิงก์ "+ เพิ่มแบบครึ่งราคา"
  // แล้วจะมีอีกบรรทัดแยกไว้นับเคสครึ่งราคาโดยเฉพาะ ไม่มีสวิตช์โหมดให้สับสนว่ากำลังนับอะไรอยู่
  function procRowHtml(p) {
    const e = log.entries.find(x => x.procId === p.id);
    const b = e ? entryBuckets(e) : { total: 0, full: 0, half: 0 };
    const num = n => p.isHourly ? (n + '′') : String(roundQty(n));
    const feeLabel = p.isHourly ? `<span class="baht">฿</span>${p.fee} · ต่อชั่วโมง` : `<span class="baht">฿</span>${p.fee} · ${p.unit}`;
    const ctrl = (isHalf, cnt) => cnt > 0 ? `
          <div class="stepper">
            <button data-dec="${p.id}" data-half="${isHalf ? 1 : 0}">−</button>
            <span class="count" data-qty="${p.id}" data-half="${isHalf ? 1 : 0}" title="แตะเพื่อพิมพ์จำนวนเอง">${num(cnt)}</span>
            <button class="plus" data-inc="${p.id}" data-half="${isHalf ? 1 : 0}">+</button>
          </div>` : `<button class="add-btn" data-add="${p.id}" data-half="${isHalf ? 1 : 0}">เพิ่ม +</button>`;
    if (b.half > 0) {
      return `
      <div class="proc-row proc-row-split">
        <div class="proc-info">
          <div class="proc-name">${escapeHtml(p.name)}</div>
          <div class="proc-fee">${feeLabel}</div>
        </div>
        <div class="proc-line"><span class="bucket-tag">เต็มราคา</span>${ctrl(false, b.full)}</div>
        <div class="proc-line"><span class="bucket-tag half">ครึ่งราคา</span>${ctrl(true, b.half)}</div>
      </div>`;
    }
    return `
      <div class="proc-row">
        <div class="proc-info">
          <div class="proc-name">${escapeHtml(p.name)}</div>
          <div class="proc-fee">${feeLabel}</div>
          <button class="bucket-add" data-add="${p.id}" data-half="1">+ เพิ่มแบบครึ่งราคา</button>
        </div>
        ${ctrl(false, b.full)}
      </div>`;
  }

  // ผูก event ของปุ่ม +/-/เพิ่ม/พิมพ์จำนวนเอง แบบ scoped ต่อ container ที่ระบุ
  // เรียกซ้ำได้ทุกครั้งที่สร้าง DOM ใหม่เฉพาะจุด (เช่นตอนรีเฟรชผลค้นหา) โดยไม่ผูกซ้ำที่อื่น
  function bindStepperEvents(container) {
    const isHalf = el => el.getAttribute('data-half') === '1';
    container.querySelectorAll('[data-inc]').forEach(b => b.addEventListener('click', () => stepValue(b.getAttribute('data-inc'), 1, isHalf(b))));
    container.querySelectorAll('[data-dec]').forEach(b => b.addEventListener('click', () => stepValue(b.getAttribute('data-dec'), -1, isHalf(b))));
    container.querySelectorAll('[data-add]').forEach(b => b.addEventListener('click', () => {
      const procId = b.getAttribute('data-add');
      const p = procIndex[procId];
      // cc/unit (และ OR รายชั่วโมง) พิมพ์จำนวนเองได้เลย — ส่วนหน่วยนับเป็นชิ้น (เคส/ครั้ง/กล่อง/ขวด) ใช้ +1 แบบเดิม
      if (p.isHourly || p.preciseQty) openQtyModal(procId, { blankIfEmpty: true, half: isHalf(b) });
      else stepValue(procId, 1, isHalf(b));
    }));
    container.querySelectorAll('[data-qty]').forEach(el => el.addEventListener('click', () => openQtyModal(el.getAttribute('data-qty'), { half: isHalf(el) })));
  }

  // อัปเดตเฉพาะรายการหัตถการ + label ผลลัพธ์ + ปุ่มหมวดหมู่ที่ active โดยไม่แตะช่องค้นหาเลย
  // (เดิมพิมพ์แล้วเรียก rerender() เต็มหน้า ทำให้ <input> ถูกสร้างใหม่ทุกตัวอักษรจนโฟกัสหลุด พิมพ์ต่อไม่ได้)
  function refreshProcList() {
    const q = UI.entryQuery.trim().toLowerCase();
    const list = filteredList();
    const freqSection = document.getElementById('freq-section');
    if (freqSection) freqSection.classList.toggle('hidden', !!q);
    root.querySelectorAll('[data-cat]').forEach(b => {
      b.classList.toggle('active', !q && b.getAttribute('data-cat') === UI.entryCat);
    });
    const labelEl = document.getElementById('proc-section-label');
    if (labelEl) labelEl.textContent = q ? `ผลการค้นหา · ${list.length} รายการ` : (CATEGORIES.find(c => c.key === UI.entryCat).th + ' · เลือกหัตถการ');
    const listEl = document.getElementById('main-proc-list');
    if (listEl) {
      listEl.innerHTML = list.length === 0 ? '<div class="empty-state">ไม่พบหัตถการ</div>' : list.map(procRowHtml).join('');
      bindStepperEvents(listEl);
    }
  }

  const initialQ = UI.entryQuery.trim().toLowerCase();
  const initialList = filteredList();
  const frequentList = frequentProcedures(4);

  const yesterdayStr = toDateStr(addDays(dateObj, -1));
  const yesterdayLog = Store.getLog(yesterdayStr);
  const canDuplicate = log.entries.length === 0 && yesterdayLog && yesterdayLog.entries.length > 0;

  const dailyTotal = log.entries.reduce((s, e) => s + e.subtotal, 0);
  const hasItems = log.entries.length > 0;

  root.innerHTML = `
    <div class="date-row">
      <button class="btn btn-ghost btn-sm" id="btn-prev-day">‹</button>
      <input type="date" class="date-input" id="date-picker" value="${UI.entryDate}">
      <button class="btn btn-ghost btn-sm" id="btn-next-day">›</button>
      <button class="btn btn-secondary btn-sm" id="btn-today">วันนี้</button>
      ${canDuplicate ? '<button class="btn btn-ghost btn-sm" id="btn-duplicate">ทำซ้ำเมื่อวาน</button>' : ''}
    </div>
    <div style="font-size:13px;color:var(--c-brown);margin-bottom:10px">${thaiDateLabel(dateObj)}</div>

    <div class="entry-layout">
      <section>
        <input class="search-field" id="search-proc" placeholder="ค้นหาหัตถการ" value="${escapeHtml(UI.entryQuery)}" autocomplete="off">
        ${frequentList.length > 0 ? `
        <div id="freq-section" class="${initialQ ? 'hidden' : ''}">
          <div class="section-label" style="margin-top:14px">ใช้บ่อย</div>
          <div class="proc-list">
            ${frequentList.map(procRowHtml).join('')}
          </div>
        </div>` : ''}
        <div class="cat-tabs">
          ${CATEGORIES.map(c => `<button class="pill${(!initialQ && c.key === UI.entryCat) ? ' active' : ''}" data-cat="${c.key}">${c.th}</button>`).join('')}
        </div>
        <div class="section-label" id="proc-section-label">${initialQ ? `ผลการค้นหา · ${initialList.length} รายการ` : (CATEGORIES.find(c => c.key === UI.entryCat).th + ' · เลือกหัตถการ')}</div>
        <div class="proc-list" id="main-proc-list">
          ${initialList.length === 0 ? '<div class="empty-state">ไม่พบหัตถการ</div>' : initialList.map(procRowHtml).join('')}
        </div>
      </section>

      <aside class="entry-aside">
        <div class="card">
          <div class="tier-head" style="margin-bottom:6px">
            <div style="font-family:var(--font-heading-en),var(--font-th);font-size:18px;color:var(--c-dark)">รายการวันนี้</div>
          </div>
          ${!hasItems ? '<div class="ledger-empty">ยังไม่มีรายการ<br>เลือกหัตถการที่ทำวันนี้เพื่อเริ่มบันทึก</div>' : log.entries.map(e => {
            const p = procIndex[e.procId]; if (!p) return '';
            const b = entryBuckets(e);
            // หนึ่งบรรทัดต่อหนึ่งแบบราคา (เต็มราคา / ครึ่งราคา) บอกจำนวนกับเงินของบรรทัดนั้นชัดๆ แก้แยกกันได้
            const unit = e.feeSnapshot / (p.isHourly ? 60 : 1);
            const bucketRow = (isHalf, amt) => `
              <div class="bucket-row">
                <div class="bucket-info">
                  <span class="bucket-tag${isHalf ? ' half' : ''}">${isHalf ? 'ครึ่งราคา' : 'เต็มราคา'}</span>
                  <span class="ledger-detail" data-qty="${p.id}" data-half="${isHalf ? 1 : 0}" style="cursor:pointer;text-decoration:underline;text-decoration-style:dotted" title="แตะเพื่อพิมพ์จำนวนเอง">${entryAmountText(p, amt)}</span>
                  <span class="bucket-money">${fmtMoney(amt * unit * (isHalf ? 0.5 : 1))}</span>
                </div>
                <div class="ledger-controls">
                  <button data-dec="${p.id}" data-half="${isHalf ? 1 : 0}">−</button>
                  <button class="plus" data-inc="${p.id}" data-half="${isHalf ? 1 : 0}">+</button>
                </div>
              </div>`;
            return `
              <div class="ledger-item ledger-multi">
                <div class="ledger-head">
                  <div class="ledger-name">${escapeHtml(p.name)}</div>
                </div>
                ${b.full > 0 ? bucketRow(false, b.full) : ''}
                ${b.half > 0 ? bucketRow(true, b.half) : ''}
                ${b.half === 0 ? `<button class="bucket-add" data-add="${p.id}" data-half="1">+ เพิ่มแบบครึ่งราคา</button>` : ''}
                ${b.full === 0 ? `<button class="bucket-add" data-add="${p.id}" data-half="0">+ เพิ่มแบบเต็มราคา</button>` : ''}
              </div>`;
          }).join('')}
          <div class="ledger-total-row">
            <span style="font-size:13px;color:var(--c-brown)">รวมวันนี้</span>
            <span class="amount">${moneySpan('entry-total', dailyTotal)}</span>
          </div>
          <button class="btn btn-primary btn-block" id="btn-save-day" style="margin-top:14px" ${!hasItems ? 'disabled' : ''}>บันทึกวันนี้</button>
        </div>
      </aside>
    </div>
  `;

  function stepValue(procId, delta, half) {
    const p = procIndex[procId];
    const e = log.entries.find(x => x.procId === procId);
    const b = e ? entryBuckets(e) : { full: 0, half: 0 };
    const cur = half ? b.half : b.full;
    const next = Math.max(0, roundQty(cur + delta * (p.isHourly ? 30 : 1)));
    Store.setEntryBucket(UI.entryDate, procId, !!half, next);
    rerender();
  }

  bindStepperEvents(root);

  document.getElementById('search-proc').addEventListener('input', (e) => {
    UI.entryQuery = e.target.value;
    refreshProcList();
  });
  root.querySelectorAll('[data-cat]').forEach(b => b.addEventListener('click', () => {
    UI.entryCat = b.getAttribute('data-cat');
    UI.entryQuery = '';
    const searchEl = document.getElementById('search-proc');
    if (searchEl) searchEl.value = '';
    refreshProcList();
  }));
  document.getElementById('date-picker').addEventListener('change', (e) => { UI.entryDate = e.target.value; rerender(); });
  document.getElementById('btn-prev-day').addEventListener('click', () => { UI.entryDate = toDateStr(addDays(dateObj, -1)); rerender(); });
  document.getElementById('btn-next-day').addEventListener('click', () => { UI.entryDate = toDateStr(addDays(dateObj, 1)); rerender(); });
  document.getElementById('btn-today').addEventListener('click', () => { UI.entryDate = toDateStr(new Date()); rerender(); });
  const dupBtn = document.getElementById('btn-duplicate');
  if (dupBtn) dupBtn.addEventListener('click', () => {
    for (const e of yesterdayLog.entries) Store.setEntry(UI.entryDate, e.procId, e.quantity, e.minutes, entryBuckets(e).half);
    showToast('ทำซ้ำเมื่อวานแล้ว');
    rerender();
  });
  const saveBtn = document.getElementById('btn-save-day');
  if (hasItems) saveBtn.addEventListener('click', () => { showToast('✓ บันทึกแล้ว'); navigate('dashboard'); });
}

// ข้อความปริมาณแบบอ่านง่าย เช่น "2 เคส", "1 ชม. 30 นาที", "2.5 cc" (ราคาต่อหน่วยดูได้ที่แถวหัตถการ ยอดรวมอยู่ด้านขวา จึงไม่โชว์สูตรคูณ)
function entryAmountText(p, amt) {
  if (p.isHourly) {
    const m = Math.round(amt), h = Math.floor(m / 60), r = m % 60;
    return (h ? `${h} ชม.` : '') + (h && r ? ' ' : '') + (r || !h ? `${r} นาที` : '');
  }
  const unit = String(p.unit || '').replace(/^\s*1\s*/, '').trim();
  return `${roundQty(amt)}${unit ? ' ' + unit : ''}`;
}

// ข้อความรายละเอียดของรายการในประวัติ — ถ้ามีส่วนที่คิดครึ่งราคาจะต่อท้ายด้วยป้าย (ครึ่งทั้งหมด หรือระบุจำนวนที่ครึ่ง)
function entryDetailHtml(e, p) {
  const b = entryBuckets(e);
  let badge = '';
  if (b.half > 0) badge = b.half >= b.total
    ? ' <span class="half-badge">ครึ่งราคา</span>'
    : ` <span class="half-badge">ครึ่งราคา ${entryAmountText(p, b.half)}</span>`;
  return entryAmountText(p, b.total) + badge;
}

function roundQty(n) { return Math.round(n * 100) / 100; }

// ---------- History / Calendar ----------
function weekGroupsOfMonth(year, month, logs) {
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const groups = [];
  for (let start = 1; start <= daysInMonth; start += 7) {
    const end = Math.min(start + 6, daysInMonth);
    const s = new Date(year, month, start), e = new Date(year, month, end);
    groups.push({ label: `สัปดาห์ที่ ${groups.length + 1} (วันที่ ${start}-${end})`, total: sumRange(logs, s, e) });
  }
  return groups;
}

function renderHistory(root, user) {
  const logs = Store.getAllLogs();
  const year = UI.historyYear, month = UI.historyMonth;
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const leadOffset = first.getDay();
  const todayStr = toDateStr(new Date());

  let cells = '';
  for (let i = 0; i < leadOffset; i++) cells += '<div class="cal-day empty"></div>';
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = toDateStr(new Date(year, month, d));
    const log = logs[ds];
    const total = log ? log.entries.reduce((s, e) => s + e.subtotal, 0) : 0;
    const cls = ['cal-day'];
    if (total > 0) cls.push('has-data');
    if (ds === todayStr) cls.push('today');
    if (ds === UI.historySelectedDay) cls.push('active');
    cells += `<div class="${cls.join(' ')}" data-day="${ds}"><span class="d-num">${d}</span>${total > 0 ? `<span class="d-amt">${fmtMoney(total)}</span>` : ''}</div>`;
  }

  const weeks = weekGroupsOfMonth(year, month, logs);
  const historyMonthTotal = sumRange(logs, new Date(year, month, 1), new Date(year, month + 1, 0));
  const selected = UI.historySelectedDay;
  const selectedLog = Store.getLog(selected) || (function () {
    const u = Store.getActiveUser(); return u.logs[selected] || { entries: [] };
  })();
  const procIndex = proceduresIndex(user);
  const selectedTotal = selectedLog.entries.reduce((s, e) => s + e.subtotal, 0);

  root.innerHTML = `
    <div class="calendar-container">
      <div class="month-nav">
        <button id="btn-prev-month">‹</button>
        <div class="month-label">${THAI_MONTHS[month]} ${year + 543}</div>
        <button id="btn-next-month">›</button>
      </div>
      <div class="calendar-grid">
        ${THAI_DAYS_SHORT.map(d => `<div class="cal-dow">${d}</div>`).join('')}
        ${cells}
      </div>
    </div>

    <div class="calendar-container">
      <details class="disclosure">
        <summary class="card disclosure-summary-row">
          <div class="section-label" style="margin:0;flex:1">สรุปรายสัปดาห์</div>
          ${CHEVRON_ICON}
        </summary>
        <div class="weekly-summary-list disclosure-body">
          ${weeks.map((w, idx) => {
            const pct = historyMonthTotal > 0 ? (w.total / historyMonthTotal) * 100 : 0;
            return `
              <div class="weekly-summary-item">
                <div class="weekly-badge w${idx + 1}">W${idx + 1}</div>
                <div class="weekly-info">
                  <div class="weekly-title">${w.label}</div>
                  <div class="weekly-progress-track">
                    <div class="weekly-progress-fill" style="width:${pct}%"></div>
                  </div>
                </div>
                <div class="weekly-amount">${fmtMoney(w.total)}</div>
              </div>
            `;
          }).join('')}
        </div>
      </details>

      <div class="section-label">${thaiDateLabel(parseDateStr(selected))}</div>
      <div class="day-detail-list">
        ${selectedLog.entries.length === 0 ? '<div class="ledger-empty">ไม่มีรายการในวันนี้</div>' : selectedLog.entries.map(e => {
          const p = procIndex[e.procId]; if (!p) return '';
          const detail = entryDetailHtml(e, p);
          return `
            <div class="day-detail-item">
              <div style="min-width:0;flex:1">
                <div class="ledger-name">${escapeHtml(p.name)}</div>
                <div class="ledger-detail">${detail}</div>
              </div>
              <div class="ledger-controls" style="align-items:center;">
                <span class="ledger-sub" style="font-weight:700;">${fmtMoney(e.subtotal)}</span>
                <button class="btn-remove-day-item" data-remove="${e.procId}">✕</button>
              </div>
            </div>`;
        }).join('')}
        <div class="day-detail-total">
          <span style="font-size:13.5px;color:var(--c-brown)">รวมวันนี้</span>
          <span class="amount">${fmtMoney(selectedTotal)}</span>
        </div>
        <button class="btn btn-secondary btn-block" id="btn-edit-day" style="margin-top:16px">แก้ไขในหน้าบันทึกงาน</button>
      </div>
    </div>
  `;

  root.querySelectorAll('[data-day]').forEach(el => el.addEventListener('click', () => { UI.historySelectedDay = el.getAttribute('data-day'); rerender(); }));
  document.getElementById('btn-prev-month').addEventListener('click', () => {
    UI.historyMonth--; if (UI.historyMonth < 0) { UI.historyMonth = 11; UI.historyYear--; } rerender();
  });
  document.getElementById('btn-next-month').addEventListener('click', () => {
    UI.historyMonth++; if (UI.historyMonth > 11) { UI.historyMonth = 0; UI.historyYear++; } rerender();
  });
  root.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => {
    Store.setEntry(selected, b.getAttribute('data-remove'), 0, 0); rerender();
  }));
  document.getElementById('btn-edit-day').addEventListener('click', () => { UI.entryDate = selected; navigate('entry'); });
}

// ---------- Reports ----------
function renderReports(root, user) {
  const logs = Store.getAllLogs();
  const year = UI.reportsYear, month = UI.reportsMonth;
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  const procIndex = proceduresIndex(user);

  const monthTotal = sumRange(logs, monthStart, monthEnd);
  const series = dailySeries(logs, monthStart, monthEnd);
  const activeDays = series.filter(d => d.count > 0).length;
  const avgPerActiveDay = activeDays ? monthTotal / activeDays : 0;

  // เฉลี่ยตามวันในสัปดาห์ เพื่อดูว่าวันไหนทำรายได้ดีที่สุด
  const byWeekday = Array.from({ length: 7 }, () => ({ sum: 0, count: 0 }));
  for (const d of series) { if (d.count > 0) { byWeekday[d.date.getDay()].sum += d.total; byWeekday[d.date.getDay()].count++; } }
  let bestWeekday = -1, bestAvg = -1;
  byWeekday.forEach((w, i) => { const avg = w.count ? w.sum / w.count : 0; if (avg > bestAvg) { bestAvg = avg; bestWeekday = i; } });

  const catTotals = categoryBreakdown(logs, monthStart, monthEnd, procIndex);
  const catList = CATEGORIES.map(c => ({ ...c, total: catTotals[c.key] || 0 })).sort((a, b) => b.total - a.total);
  const maxCat = Math.max(1, ...catList.map(c => c.total));

  const weeks = weekGroupsOfMonth(year, month, logs);
  const maxWeeklyTotal = Math.max(1, ...weeks.map(w => w.total));

  const CATEGORY_COLORS = {
    Laser: '#D28B72',      // Rose Gold
    Injection: '#D9B382',  // Warm Gold/Amber
    Treatment: '#87BFA2',  // Soft Sage Green
    'Pre-op': '#8CA0E2',   // Soft Blue
    OR: '#B295C5',         // Soft Purple
    Other: '#B29A8A',      // Warm Muted Gray
  };

  const insights = [];
  if (bestAvg > 0) insights.push(`วัน${THAI_DAYS[bestWeekday]}เป็นวันที่คุณทำรายได้เฉลี่ยดีที่สุด (${fmtMoney(bestAvg)}/วัน)`);
  if (catList[0] && catList[0].total > 0) insights.push(`หมวดที่ทำเงินให้มากที่สุดเดือนนี้คือ “${catList[0].th}” (${fmtMoney(catList[0].total)}, ${Math.round(catList[0].total / (monthTotal || 1) * 100)}% ของยอดรวม)`);
  const nonZeroWeeks = weeks.filter(w => w.total > 0);
  if (nonZeroWeeks.length >= 2) {
    const last = weeks[weeks.length - 1], prev = weeks[weeks.length - 2];
    if (prev.total > 0) {
      const diff = Math.round((last.total - prev.total) / prev.total * 100);
      insights.push(`${last.label} ${diff >= 0 ? 'ทำได้มากกว่า' : 'ทำได้น้อยกว่า'}${prev.label} ${Math.abs(diff)}%`);
    }
  }
  // หาหัตถการที่ทำแล้วให้ค่ามือ/ครั้งสูงสุดในเดือนนี้ เพื่อแนะนำว่าเลือกทำเพิ่มจะได้เงินไวขึ้น
  const usedProcFees = {};
  for (const d of series) {
    const log = logs[d.dateStr]; if (!log) continue;
    for (const e of log.entries) { const p = procIndex[e.procId]; if (p && !p.isHourly) usedProcFees[p.id] = p; }
  }
  const topFeeProc = Object.values(usedProcFees).sort((a, b) => b.fee - a.fee)[0];
  if (topFeeProc) insights.push(`ถ้าอยากได้ค่ามือเพิ่มไว ลองรับเคส “${topFeeProc.name}” เพิ่ม (<span class="baht">฿</span>${topFeeProc.fee} · ${topFeeProc.unit})`);

  root.innerHTML = `
    <div class="month-nav" style="margin-bottom:24px">
      <button id="btn-prev-month">‹</button>
      <div class="month-label">${THAI_MONTHS[month]} ${year + 543}</div>
      <button id="btn-next-month">›</button>
    </div>

    <div class="stat-row">
      <div class="card stat-card">
        <div class="kicker">ยอดรวมเดือนนี้</div>
        <div class="value">${moneySpan('reports-total', monthTotal)}</div>
      </div>
      <div class="card stat-card">
        <div class="kicker">เฉลี่ย/วันที่ทำงาน</div>
        <div class="value">${moneySpan('reports-avg', avgPerActiveDay)}</div>
        <div class="sub">${activeDays} วันที่บันทึกเคส</div>
      </div>
    </div>

    <div class="card chart-card">
      <div style="font-family:var(--font-heading-en),var(--font-th);font-size:17px;color:var(--c-dark);font-weight:700">รายได้รายสัปดาห์</div>
      <div class="chart-container">
        <div class="chart-y-axis">
          <span>${fmtMoney(maxWeeklyTotal)}</span>
          <span>${fmtMoney(maxWeeklyTotal / 2)}</span>
          <span><span class="baht">฿</span>0</span>
        </div>
        <div class="chart-bars">
          ${weeks.map((w, i) => {
            const pct = maxWeeklyTotal > 0 ? (w.total / maxWeeklyTotal) * 100 : 0;
            const barHeight = Math.max(4, pct);
            const isNonZero = w.total > 0;
            return `
              <div class="chart-bar-wrapper">
                <div class="chart-bar-fill-val" style="color:${isNonZero ? 'var(--c-dark)' : 'var(--c-accent)'}">${isNonZero ? fmtMoney(w.total) : '—'}</div>
                <div class="chart-bar-track">
                  <div class="chart-bar-fill" style="height:${barHeight}%; background:${isNonZero ? 'linear-gradient(180deg, var(--c-accent) 0%, var(--c-brown) 100%)' : 'rgba(110, 89, 75, 0.08)'}"></div>
                </div>
                <div class="chart-bar-label">W${i + 1}</div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div style="font-family:var(--font-heading-en),var(--font-th);font-size:17px;color:var(--c-dark);margin-bottom:12px;font-weight:700">สัดส่วนตามหมวด</div>
        ${catList.map(c => {
          const barPct = Math.round(c.total / maxCat * 100);
          const pctOfTotal = monthTotal > 0 ? Math.round(c.total / monthTotal * 100) : 0;
          const color = CATEGORY_COLORS[c.key] || '#B89C82';
          return `
            <div class="bar-row">
              <div class="bar-label">
                <span class="bar-color-dot" style="background:${color}"></span>
                <span>${c.th}</span>
              </div>
              <div class="bar-track">
                <div class="bar-fill" style="width:${barPct}%; background:linear-gradient(90deg, ${color} 0%, rgba(255,255,255,0.4) 100%)"></div>
              </div>
              <div class="bar-value">
                <span>${fmtMoney(c.total)}</span>
                <span style="font-size:10px;color:var(--c-brown);margin-left:4px;font-weight:500;">(${pctOfTotal}%)</span>
              </div>
            </div>`;
        }).join('')}
      </div>

      <div class="card">
        <div style="font-family:var(--font-heading-en),var(--font-th);font-size:17px;color:var(--c-dark);margin-bottom:12px;font-weight:700">สรุปรายสัปดาห์</div>
        <div class="weekly-list">
          ${weeks.map((w, i) => {
            const weekPct = monthTotal > 0 ? Math.round(w.total / monthTotal * 100) : 0;
            const weekRange = w.label.substring(w.label.indexOf('('));
            return `
              <div class="weekly-item-row">
                <div class="week-badge">W${i + 1}</div>
                <div class="week-info">
                  <div class="label">${w.label.split(' (')[0]}</div>
                  <div class="pct">${weekRange} · ${weekPct}% ของทั้งเดือน</div>
                </div>
                <div class="week-contribution-track">
                  <div class="week-contribution-fill" style="width:${weekPct}%; background:${weekPct > 0 ? 'var(--c-brown)' : 'transparent'}"></div>
                </div>
                <div class="value">${fmtMoney(w.total)}</div>
              </div>`;
          }).join('')}
        </div>
      </div>
    </div>

    <div class="section-label" style="margin-top:28px">ข้อสังเกต</div>
    <div class="insight-list">
      ${insights.length === 0 
        ? '<div class="insight-item">ยังไม่มีข้อมูลเพียงพอสำหรับการสรุปวิเคราะห์รายเดือน</div>' 
        : insights.map(i => `<div class="insight-item">${i}</div>`).join('')}
    </div>

    <div class="section-label" style="margin-top:28px">ส่งออกรายงาน</div>
    <div style="display:flex;gap:12px;flex-wrap:wrap;margin-bottom:12px">
      <button class="btn btn-secondary" id="btn-export-csv">ส่งออก CSV</button>
      <button class="btn btn-ghost" id="btn-print">พิมพ์ / บันทึกเป็น PDF</button>
    </div>
  `;

  document.getElementById('btn-prev-month').addEventListener('click', () => {
    UI.reportsMonth--; if (UI.reportsMonth < 0) { UI.reportsMonth = 11; UI.reportsYear--; } rerender();
  });
  document.getElementById('btn-next-month').addEventListener('click', () => {
    UI.reportsMonth++; if (UI.reportsMonth > 11) { UI.reportsMonth = 0; UI.reportsYear++; } rerender();
  });
  document.getElementById('btn-print').addEventListener('click', () => window.print());
  document.getElementById('btn-export-csv').addEventListener('click', () => exportMonthCsv(year, month, logs, procIndex));
}

function exportMonthCsv(year, month, logs, procIndex) {
  const monthStart = new Date(year, month, 1), monthEnd = new Date(year, month + 1, 0);
  const rows = [['วันที่', 'หมวด', 'หัตถการ', 'จำนวน', 'นาที', 'ค่ามือ/หน่วย', 'ส่วนที่คิดครึ่งราคา', 'รวม']];
  let cur = new Date(monthStart);
  while (cur <= monthEnd) {
    const log = logs[toDateStr(cur)];
    if (log) for (const e of log.entries) {
      const p = procIndex[e.procId];
      rows.push([toDateStr(cur), p ? p.categoryKey : '', p ? p.name : e.procId, e.quantity, e.minutes, e.feeSnapshot, entryBuckets(e).half, e.subtotal]);
    }
    cur = addDays(cur, 1);
  }
  const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `ค่ามือ-${year}-${String(month + 1).padStart(2, '0')}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- Team (Admin/Super Admin) ----------
// โหมด Firebase: ดึงข้อมูลทุกคนในทีมจาก Firestore จริง (ดูได้จากล็อกอินของแอดมินคนเดียว ไม่ต้องใช้เครื่องเดียวกัน)
// โหมดเดโม (ไม่เชื่อม Firebase): รวมเฉพาะผู้ใช้ที่เคยล็อกอินบนเครื่องนี้
const TeamState = { loading: false, rows: null, error: null };

function fetchTeamData() {
  TeamState.loading = true;
  TeamState.error = null;
  Store.fetchTeamFromCloud()
    .then(rows => { TeamState.rows = rows; TeamState.loading = false; rerender(); })
    .catch(err => { TeamState.error = err.message || 'โหลดข้อมูลทีมไม่สำเร็จ'; TeamState.loading = false; rerender(); });
}

function renderTeam(root, user) {
  if (user.role !== 'admin' && user.role !== 'super_admin') { navigate('dashboard'); return; }

  // ดึงข้อมูลทีมใหม่ทุกครั้งที่ "เข้าหน้านี้ใหม่" (ไม่ใช่แค่ครั้งแรกที่เคยเปิดในเซสชันนี้) กันแอดมินเห็นข้อมูลค้างเก่า
  // ทั้งที่ลูกทีมกรอกเพิ่มไปแล้วจริงๆ — เมื่อก่อนต้องกด "รีเฟรช" เองทุกครั้งถึงจะเห็นของใหม่
  if (Store.isFirebase && !TeamState.loading && (TeamState.rows === null || viewJustChanged)) fetchTeamData();

  const today = new Date();
  const todayStr = toDateStr(today);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const monthEnd = new Date(today.getFullYear(), today.getMonth() + 1, 0);

  const source = Store.isFirebase ? (TeamState.rows || []) : Object.values(Store._db.users);
  const rows = source.map(u => {
    const monthTotal = sumRange(u.logs || {}, monthStart, monthEnd);
    const todayLog = (u.logs || {})[todayStr];
    const todayTotal = todayLog ? todayLog.entries.reduce((s, e) => s + e.subtotal, 0) : 0;
    const count = Object.values(u.logs || {}).reduce((s, l) => s + l.entries.length, 0);
    // รายละเอียดค่ามือรายวันของเดือนนี้ — ให้แอดมินเปิดดูได้ว่าแต่ละคนได้เท่าไรวันไหนบ้าง ไม่ใช่แค่ยอดรวม
    const dailyThisMonth = dailySeries(u.logs || {}, monthStart, today).filter(d => d.count > 0).reverse();
    return { ...u, monthTotal, todayTotal, entryCount: count, dailyThisMonth };
  }).sort((a, b) => b.todayTotal - a.todayTotal || b.monthTotal - a.monthTotal);

  const descLabel = Store.isFirebase
    ? 'ดึงยอดของทุกคนในทีมจากระบบคลาวด์แบบเรียลไทม์ ไม่ต้องล็อกอินเครื่องเดียวกัน'
    : 'โหมดทดลองใช้งาน (ยังไม่เชื่อมต่อคลาวด์) — แสดงเฉพาะผู้ใช้ที่เคยล็อกอินบนเครื่องนี้';

  root.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px">
        <div>
          <div style="font-family:var(--font-heading-en),var(--font-th);font-size:18px;color:var(--c-dark)">ภาพรวมทีม · วันนี้</div>
          <div style="font-size:12.5px;color:var(--c-brown);margin-top:4px">${descLabel}</div>
        </div>
        ${Store.isFirebase ? `<button class="btn btn-ghost btn-sm" id="btn-refresh-team" ${TeamState.loading ? 'disabled' : ''}>รีเฟรช</button>` : ''}
      </div>
    </div>
    ${TeamState.error ? `<div class="card" style="margin-bottom:10px;color:#B3453B">${escapeHtml(TeamState.error)}</div>` : ''}
    ${Store.isFirebase && TeamState.loading && !TeamState.rows ? '<div class="card" style="text-align:center;padding:30px;color:var(--c-brown)">กำลังโหลดข้อมูลทีม...</div>' : ''}
    ${Store.isFirebase && !TeamState.loading && TeamState.rows && TeamState.rows.length === 0
      ? '<div class="card" style="text-align:center;padding:30px;color:var(--c-brown)">ยังไม่มีใครในทีมล็อกอินเข้าใช้งาน ระบบจะแสดงรายชื่ออัตโนมัติเมื่อมีคนล็อกอินครั้งแรก</div>' : ''}
    ${rows.map(r => `
      <details class="disclosure" style="margin-bottom:10px">
        <summary class="card disclosure-summary-row" style="align-items:flex-start">
          <div style="flex:1;min-width:0">
            <div class="ledger-item" style="border:none;padding:0">
              <div class="ledger-name">${roleBadgeHtml(r.role)} ${escapeHtml(r.displayName)}</div>
              <div class="ledger-sub">${fmtMoney(r.todayTotal)}<span style="font-size:11px;color:var(--c-brown);font-weight:500"> วันนี้</span></div>
            </div>
            <div style="font-size:12px;color:var(--c-brown);margin-top:4px">เดือนนี้ ${fmtMoney(r.monthTotal)} · ${r.entryCount} รายการสะสมทั้งหมด</div>
          </div>
          ${CHEVRON_ICON}
        </summary>
        <div class="card disclosure-body">
          <div class="section-label" style="margin:0 0 8px">ค่ามือรายวัน · เดือนนี้</div>
          ${r.dailyThisMonth.length === 0 ? '<div class="empty-state" style="padding:16px">ยังไม่มีรายการเดือนนี้</div>' : r.dailyThisMonth.map(d => `
            <div class="ledger-item">
              <div class="ledger-name">${THAI_DAYS_SHORT[d.date.getDay()]} ${d.date.getDate()} ${THAI_MONTHS[d.date.getMonth()]}${d.dateStr === todayStr ? ' · วันนี้' : ''}</div>
              <div class="ledger-sub">${fmtMoney(d.total)}</div>
            </div>`).join('')}
        </div>
      </details>`).join('')}
  `;

  const refreshBtn = document.getElementById('btn-refresh-team');
  if (refreshBtn) refreshBtn.addEventListener('click', () => { TeamState.rows = null; fetchTeamData(); rerender(); });
}

// ---------- Settings ----------
function renderSettings(root, user) {
  const procs = Store.getProcedures();
  const grouped = CATEGORIES.map(c => ({ ...c, items: procs.filter(p => p.categoryKey === c.key) }));

  root.innerHTML = `
    <div class="card" style="margin-bottom:16px">
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px">
        <div>
          <div style="font-family:var(--font-heading-en),var(--font-th);font-size:20px;color:var(--c-dark)">${escapeHtml(user.displayName)}</div>
          ${roleBadgeHtml(user.role)}
        </div>
      </div>
      ${Store.isFirebase ? `
        <div style="font-size:12px;color:var(--c-brown);margin-top:10px;display:flex;flex-direction:column;gap:4px">
          <span>เชื่อมต่อ Cloud Firestore แล้ว</span>
          <span style="opacity:0.8">อีเมล: ${escapeHtml(user.email || '')}</span>
        </div>
      ` : `
        <div style="font-size:12px;color:var(--c-brown);margin-top:10px">ตอนนี้เข้าสู่ระบบแบบเดโม (ยังไม่เชื่อม Google) — บันทึกข้อมูลบนเครื่องนี้เท่านั้น</div>
      `}
    </div>

    <div class="card" style="margin-bottom:16px">
      <div class="settings-row"><span class="label">เป้าหมายรายเดือน (บาท)</span><input class="fee-input" style="width:110px" id="input-goal" type="number" min="0" value="${user.settings.monthlyGoal || ''}" placeholder="ไม่กำหนด"></div>
      <div class="settings-row">
        <span class="label">วันเริ่มต้นสัปดาห์</span>
        <select class="fee-input" style="width:110px;text-align:left" id="input-weekstart">
          <option value="mon" ${user.settings.weekStart === 'mon' ? 'selected' : ''}>วันจันทร์</option>
          <option value="sun" ${user.settings.weekStart === 'sun' ? 'selected' : ''}>วันอาทิตย์</option>
        </select>
      </div>
    </div>

    <div class="section-label">อัตราค่ามือของฉัน · แก้ไขได้</div>
    ${grouped.map(g => `
      <div class="card" style="margin-bottom:10px">
        <div style="font-size:13px;font-weight:600;color:var(--c-brown);margin-bottom:6px">${g.th}</div>
        ${g.items.map(p => `
          <div class="settings-row">
            <span class="label">${escapeHtml(p.name)} <span style="color:var(--c-accent)">(${p.unit})</span></span>
            <input class="fee-input" type="number" min="0" step="0.01" data-fee="${p.id}" value="${p.fee}">
          </div>`).join('')}
      </div>`).join('')}

    <div class="section-label">บัญชี</div>
    <div class="card" style="display:flex;flex-direction:column;gap:10px">
      <button class="btn btn-ghost btn-block" id="btn-add-profile">+ เพิ่มผู้ใช้ใหม่ในเครื่องนี้</button>
      <button class="btn btn-ghost btn-block" id="btn-logout">ออกจากระบบ</button>
    </div>
  `;

  document.getElementById('input-goal').addEventListener('change', (e) => {
    Store.setSettings({ monthlyGoal: e.target.value ? parseFloat(e.target.value) : null }); showToast('บันทึกแล้ว');
  });
  document.getElementById('input-weekstart').addEventListener('change', (e) => { Store.setSettings({ weekStart: e.target.value }); showToast('บันทึกแล้ว'); });
  root.querySelectorAll('[data-fee]').forEach(inp => inp.addEventListener('change', () => {
    const val = parseFloat(inp.value); if (isNaN(val) || val < 0) return;
    Store.updateProcedureFee(inp.getAttribute('data-fee'), val); showToast('อัปเดตค่ามือแล้ว');
  }));
  document.getElementById('btn-add-profile').addEventListener('click', () => {
    Store.logout(); document.getElementById('name-modal').classList.remove('hidden'); boot();
  });
  document.getElementById('btn-logout').addEventListener('click', () => { Store.logout(); boot(); });
}
