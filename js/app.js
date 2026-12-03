/* Конструктор клиентов CRM «Лучи»: карточка + информация + чат → ловушка → строка в Google-таблице. */
(function () {
  'use strict';
  const CFG = window.KONSTRUKTOR_CONFIG || {};
  const DRAFT_KEY = 'crm-konstruktor-draft-v1';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Справочники ---------- */
  const COLORS = { 'Зелёный': 'c-green', 'Оранжевый': 'c-orange', 'Красный': 'c-red', 'Серый': 'c-grey', 'Синий': 'c-blue' };

  const INCLUDES = [
    { k: 'poly', t: 'Поликлиника', svg: '<path d="M6 3v5a4 4 0 0 0 8 0V3M10 12v2a3 3 0 0 0 6 0v-2" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="16" cy="10.5" r="1.6" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
    { k: 'stoma', t: 'Стоматология', svg: '<path d="M5 4c2-1.5 3.5 0 5 0s3-1.5 5 0c1.6 1.3 1 4.5 0 7l-1 6c-.3 1.2-1.6 1.2-1.8 0L11 13H9l-1.2 4c-.2 1.2-1.5 1.2-1.8 0l-1-6c-1-2.5-1.6-5.7 0-7z" fill="none" stroke="currentColor" stroke-width="1.5"/>' },
    { k: 'home', t: 'Помощь на дому', svg: '<path d="M3 10l7-6 7 6M5 8.5V17h10V8.5M8.5 17v-4.5h3V17" fill="none" stroke="currentColor" stroke-width="1.6"/>' },
    { k: 'ambulance', t: 'Скорая помощь', svg: '<path d="M2 6h10v8H2zM12 9h3.5l2.5 3v2h-6" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="5.5" cy="15" r="1.5" fill="currentColor"/><circle cx="14.5" cy="15" r="1.5" fill="currentColor"/><path d="M7 8v4M5 10h4" stroke="currentColor" stroke-width="1.4"/>' },
    { k: 'hosp', t: 'Плановая госпитализация', svg: '<rect x="3" y="5" width="14" height="12" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 9h14M7 3v4M13 3v4" stroke="currentColor" stroke-width="1.5"/>' },
    { k: 'emergency', t: 'Экстренная госпитализация', svg: '<path d="M6 16V10a4 4 0 0 1 8 0v6M4 16h12M10 2v2M3.5 5l1.4 1.4M16.5 5l-1.4 1.4" fill="none" stroke="currentColor" stroke-width="1.5"/>' },
    { k: 'abroad', t: 'За рубежом', svg: '<circle cx="10" cy="10" r="7" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 10h14M10 3c2.2 2 2.2 12 0 14M10 3c-2.2 2-2.2 12 0 14" fill="none" stroke="currentColor" stroke-width="1.3"/>' }
  ];

  /* Вкладки «Информации о пациенте» — колонки как в реальной CRM. */
  const TABS = [
    { k: 'gp', t: 'Гарантийные письма', cols: ['Номер', 'Статус', 'Дата отправки', 'Получатель', 'Клиника', 'Услуги', 'Ответственный', 'Создатель'] },
    { k: 'agr', t: 'Услуги и согласования', cols: ['Номер', 'Дата', 'Клиника', 'Услуги', 'Создатель'] },
    { k: 'visits', t: 'Записи', cols: ['Номер', 'Создан', 'Клиника', 'Услуга', 'Согл. дата и время', 'Статус', 'Владелец'] },
    { k: 'tm', t: 'Телемед. заключения', cols: ['Номер', 'Дата', 'Пациент', 'Диагноз', 'Диагноз на подозрение', 'Специальность', 'Владелец', 'Резюме', 'Статус резюме', 'Дата повторной консультации'] },
    { k: 'docs', t: 'Документы', cols: ['Название', 'Комментарий', 'Тип', 'Дата', 'Создан', 'Удалён у пациента', 'Добавлен пациентом', 'Вложения'] },
    { k: 'changes', t: 'История изменений', cols: ['Дата', 'Кто изменил', 'Что изменено'] }
  ];

  const FROM = { client: 'Клиент', operator: 'Оператор', bot: 'Бот', system: 'Система' };

  /* Порядок и названия колонок таблицы. ID клиента и дату добавления ставит скрипт таблицы. */
  const COLUMNS = [
    ['fio', 'ФИО'], ['crmId', 'ID в CRM'], ['color', 'Цвет карточки'], ['regNote', 'Пометки под ФИО'],
    ['priority', 'Приоритет'], ['tags', 'Теги'], ['phone', 'Телефон'], ['address', 'Адрес факт. прож.'],
    ['patientComment', 'Комментарий к пациенту'],
    ['email', 'Почта пациента'], ['birth', 'Дата рождения'], ['passport', 'Последние 4 цифры паспорта'], ['vzr', 'Полис ВЗР'],
    ['extraProducts', 'Доп. продукты'], ['programOptions', 'Программы-опции'],
    ['programTitle', 'Название программы'], ['fronter', 'Фронтёр'], ['fronterPolicy', 'Номер полиса фронтёра'],
    ['company', 'Компания'], ['companyNote', 'Компания (серая пометка)'], ['position', 'Должность'], ['account', 'Аккаунт'],
    ['curator', 'Врач куратор'], ['programComment', 'Комментарий к программе'],
    ['contractType', 'Тип договора'], ['period', 'Период обслуживания пациента'], ['servedBy', 'Обслуживается'],
    ['programName', 'Программа'], ['city', 'Город'], ['@includes', 'Что входит в программу'],
    ['clinics', 'Клиники в программе'],
    ['@tab:gp', 'Гарантийные письма'], ['@tab:agr', 'Услуги и согласования'], ['@tab:visits', 'Записи'],
    ['@tab:tm', 'Телемед. заключения'], ['@tab:docs', 'Документы'], ['@tab:changes', 'История изменений'],
    ['@chat', 'Чат'],
    ['trap', 'Ловушка клиента'], ['@funcs', 'Для какого функционала'],
    ['@json', 'JSON (для сборки тренажёра)']
  ];
  window.KONSTRUKTOR_COLUMNS = COLUMNS;

  /* ---------- Состояние ---------- */
  const blank = () => ({ fields: {}, includes: [], tables: Object.fromEntries(TABS.map(t => [t.k, []])), chat: [], funcs: [], tab: 'gp', from: 'client' });
  let S = load();

  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (d && d.fields) { const b = blank(); return Object.assign(b, d, { tables: Object.assign(b.tables, d.tables || {}) }); }
    } catch (e) { /* пусто */ }
    return blank();
  }
  function save() {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(S)); } catch (e) { /* приватный режим — черновик не сохраняется */ }
  }

  /* ---------- Поля ---------- */
  function bindFields() {
    $$('[data-k]').forEach(el => {
      const k = el.dataset.k;
      el.value = S.fields[k] || '';
      const h = () => { S.fields[k] = el.value; onField(k); autoGrow(el); save(); };
      el.addEventListener('input', h);
      el.addEventListener('change', h);
      autoGrow(el);
      onField(k);
    });
  }
  function autoGrow(el) {
    if (el.tagName !== 'TEXTAREA' || el.classList.contains('big') || !el.offsetParent) return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 2 + 'px';
  }
  function onField(k) {
    if (k === 'fio') {
      const v = (S.fields.fio || '').trim();
      $('#chatName').textContent = v || 'Введите ФИО';
      $('#chatName').classList.toggle('ph', !v);
      $('.f-name').classList.remove('bad');
    }
    if (k === 'color') {
      const w = $('#nameWrap');
      Object.values(COLORS).forEach(c => w.classList.remove(c));
      if (COLORS[S.fields.color]) w.classList.add(COLORS[S.fields.color]);
      $('#colorSelect').classList.toggle('chosen', !!S.fields.color);
    }
    if (k === 'trap') $('[data-k="trap"]').classList.remove('bad');
  }

  /* ---------- Что входит в программу ---------- */
  function renderIncludes() {
    $('#includes').innerHTML = INCLUDES.map(i =>
      `<button type="button" class="inc ${S.includes.includes(i.k) ? 'on' : ''}" data-inc="${i.k}" title="${i.t}"><svg viewBox="0 0 20 20" width="18" height="18">${i.svg}</svg></button>`
    ).join('') + `<span class="inc-hint">${S.includes.length ? esc(INCLUDES.filter(i => S.includes.includes(i.k)).map(i => i.t).join(', ')) : 'нажмите на иконки, чтобы включить'}</span>`;
  }
  $('#includes').addEventListener('click', e => {
    const b = e.target.closest('[data-inc]'); if (!b) return;
    const k = b.dataset.inc;
    S.includes = S.includes.includes(k) ? S.includes.filter(x => x !== k) : INCLUDES.map(i => i.k).filter(x => x === k || S.includes.includes(x));
    renderIncludes(); save();
  });

  /* ---------- Вкладки ---------- */
  function renderTabs() {
    $('#tabs').innerHTML = TABS.map(t => {
      const n = S.tables[t.k].length;
      return `<button type="button" class="tab ${S.tab === t.k ? 'on' : ''}" data-tab="${t.k}">${t.t}${n ? ` <b>${n}</b>` : ''}</button>`;
    }).join('');
    const t = TABS.find(x => x.k === S.tab) || TABS[0];
    const rows = S.tables[t.k];
    let h = `<div class="tbl-wrap"><table class="tbl"><thead><tr>${t.cols.map(c => `<th>${c}</th>`).join('')}<th class="x"></th></tr></thead><tbody>`;
    if (!rows.length) h += `<tr class="empty"><td colspan="${t.cols.length + 1}">Нет данных</td></tr>`;
    rows.forEach((r, ri) => {
      h += '<tr>' + t.cols.map((c, ci) => `<td><textarea rows="1" class="cell" data-r="${ri}" data-c="${ci}" placeholder="${esc(c)}">${esc(r[ci] || '')}</textarea></td>`).join('') +
        `<td class="x"><button type="button" class="del" data-delrow="${ri}" title="Удалить строку">×</button></td></tr>`;
    });
    h += `</tbody></table></div>
      <div class="tbl-foot"><button type="button" class="btn-add" data-addrow>＋ Добавить строку</button>
      <span class="pager">Строк на странице: <span class="pg-box">20 ⌄</span> «  ‹  1 / 1  ›  »</span></div>`;
    $('#tabBody').innerHTML = h;
    $$('.cell', $('#tabBody')).forEach(autoGrow);
  }
  $('#tabs').addEventListener('click', e => {
    const b = e.target.closest('[data-tab]'); if (!b) return;
    S.tab = b.dataset.tab; renderTabs(); save();
  });
  $('#tabBody').addEventListener('click', e => {
    const t = TABS.find(x => x.k === S.tab);
    if (e.target.closest('[data-addrow]')) {
      S.tables[t.k].push(t.cols.map(() => ''));
      renderTabs(); save();
      const last = $$('#tabBody tbody tr').pop(); const c = last && $('.cell', last); if (c) c.focus();
    }
    const d = e.target.closest('[data-delrow]');
    if (d) { S.tables[t.k].splice(+d.dataset.delrow, 1); renderTabs(); save(); }
  });
  $('#tabBody').addEventListener('input', e => {
    const c = e.target.closest('.cell'); if (!c) return;
    S.tables[S.tab][+c.dataset.r][+c.dataset.c] = c.value;
    autoGrow(c); save();
  });

  /* ---------- Чат ---------- */
  const AV = {
    operator: '<span class="av av-op"><svg viewBox="0 0 20 20" width="16" height="16"><circle cx="10" cy="7" r="3.2" fill="#fff"/><path d="M4 17c1-3.3 3.3-5 6-5s5 1.7 6 5" fill="#fff"/></svg></span>',
    bot: '<span class="av av-bot"><svg viewBox="0 0 20 20" width="16" height="16"><rect x="4" y="6" width="12" height="9" rx="3" fill="#fff"/><circle cx="8" cy="10.5" r="1.2" fill="#e07a7a"/><circle cx="12" cy="10.5" r="1.2" fill="#e07a7a"/><path d="M10 3v3" stroke="#fff" stroke-width="1.6"/></svg></span>'
  };
  function renderChat() {
    const f = $('#chatFeed');
    if (!S.chat.length) {
      f.innerHTML = '<div class="chat-empty">Пока нет сообщений.<br>Выберите, от кого сообщение, введите текст и нажмите «Отправить».<br>Текст и время можно поправить прямо в пузыре.</div>';
      return;
    }
    f.innerHTML = S.chat.map((m, i) => {
      const tools = `<span class="m-tools"><button type="button" data-mup="${i}" title="Выше">↑</button><button type="button" data-mdel="${i}" title="Удалить">×</button></span>`;
      const body = `<div class="m-text" contenteditable="true" data-mi="${i}" data-mf="text">${esc(m.text)}</div>
                    <div class="m-time" contenteditable="true" data-mi="${i}" data-mf="time" data-ph="время">${esc(m.time)}</div>`;
      if (m.from === 'system') return `<div class="msg sys">${tools}<div class="bubble">${body}</div></div>`;
      const side = m.from === 'client' ? 'left' : 'right';
      return `<div class="msg ${side} ${m.from}">${tools}<div class="bubble">${m.from !== 'client' ? `<div class="m-who">${FROM[m.from]}</div>` : ''}${body}</div>${AV[m.from] || ''}</div>`;
    }).join('');
  }
  function setFrom(fr) {
    S.from = fr;
    $$('#fromSeg button').forEach(b => b.classList.toggle('on', b.dataset.from === fr));
    $('#msgText').placeholder = { client: 'Введите сообщение от лица клиента', operator: 'Введите ответ оператора', bot: 'Введите сообщение бота', system: 'Например: Chat assigned to Ольга Мелехова. Reason — API/script.' }[fr];
    save();
  }
  $('#fromSeg').addEventListener('click', e => { const b = e.target.closest('[data-from]'); if (b) setFrom(b.dataset.from); });
  function send() {
    const t = $('#msgText').value.trim();
    if (!t) { $('#msgText').focus(); return; }
    S.chat.push({ from: S.from, text: t, time: $('#msgTime').value.trim() });
    $('#msgText').value = '';
    renderChat(); save();
    const f = $('#chatFeed'); f.scrollTop = f.scrollHeight;
  }
  $('#btnSend').addEventListener('click', send);
  $('#msgText').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } });
  $('#chatFeed').addEventListener('click', e => {
    const d = e.target.closest('[data-mdel]');
    if (d) { S.chat.splice(+d.dataset.mdel, 1); renderChat(); save(); return; }
    const u = e.target.closest('[data-mup]');
    if (u) { const i = +u.dataset.mup; if (i > 0) { [S.chat[i - 1], S.chat[i]] = [S.chat[i], S.chat[i - 1]]; renderChat(); save(); } }
  });
  $('#chatFeed').addEventListener('input', e => {
    const el = e.target.closest('[data-mi]'); if (!el) return;
    S.chat[+el.dataset.mi][el.dataset.mf] = el.innerText.replace(/\n$/, '');
    save();
  });

  /* ---------- Шаг 2: функционал ---------- */
  function renderFuncs() {
    $('#funcChips').innerHTML = (CFG.FUNCS || []).map(f =>
      `<button type="button" class="chip ${S.funcs.includes(f) ? 'on' : ''}" data-func="${esc(f)}">${esc(f)}</button>`).join('');
  }
  $('#funcChips').addEventListener('click', e => {
    const b = e.target.closest('[data-func]'); if (!b) return;
    const f = b.dataset.func;
    S.funcs = S.funcs.includes(f) ? S.funcs.filter(x => x !== f) : (CFG.FUNCS || []).filter(x => x === f || S.funcs.includes(x));
    $('#funcChips').classList.remove('bad');
    renderFuncs(); save();
  });

  /* ---------- Навигация ---------- */
  function go(n) {
    $('#toast').hidden = true;
    $$('.step-view').forEach(s => { s.hidden = s.id !== 'step' + n; });
    $$('[data-step-dot]').forEach(d => d.classList.toggle('on', +d.dataset.stepDot === Math.min(n, 2)));
    if (n === 2) {
      const f = S.fields;
      $('#p2Client').innerHTML = `<span class="p2-name ${COLORS[f.color] || ''}">${esc(f.fio || '')}${f.crmId ? ` <span class="f-id-ro">${esc(f.crmId)}</span>` : ''}</span>` +
        `<span class="muted">${esc(f.programTitle || '')}</span>`;
    }
    if (n === 1) $$('#step1 textarea').forEach(autoGrow);
    window.scrollTo(0, 0);
    if (location.hash !== '#' + n) history.replaceState(null, '', n === 1 ? location.pathname + location.search : '#' + n);
  }
  function next() {
    if (!(S.fields.fio || '').trim()) {
      $('.f-name').classList.add('bad'); $('.f-name').focus();
      toast('Введите ФИО клиента — без него карточку не сохранить');
      return;
    }
    go(2);
  }
  $('#btnNext1').addEventListener('click', next);
  $('#btnNext2').addEventListener('click', next);
  $('#btnBack').addEventListener('click', () => go(1));
  $('#btnClear').addEventListener('click', () => {
    if (!confirm('Очистить все поля, вкладки и чат?')) return;
    S = blank(); try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* */ }
    renderAll();
  });
  $('#btnNew').addEventListener('click', () => {
    S = blank(); try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* */ }
    renderAll(); go(1); pingSheet();
  });

  /* ---------- Строка для таблицы ---------- */
  function tabText(k) {
    const t = TABS.find(x => x.k === k);
    return S.tables[k]
      .filter(r => r.some(v => (v || '').trim()))
      .map(r => t.cols.map((c, i) => (r[i] || '').trim() ? `${c}: ${r[i].trim()}` : '').filter(Boolean).join('; '))
      .join('\n');
  }
  function buildRow() {
    return COLUMNS.map(([k, h]) => {
      let v;
      if (k === '@includes') v = INCLUDES.filter(i => S.includes.includes(i.k)).map(i => i.t).join(', ');
      else if (k.startsWith('@tab:')) v = tabText(k.slice(5));
      else if (k === '@chat') v = S.chat.map(m => `${m.time ? '[' + m.time + '] ' : ''}${FROM[m.from]}: ${m.text}`).join('\n');
      else if (k === '@funcs') v = S.funcs.join(', ');
      else if (k === '@json') v = JSON.stringify({ fields: S.fields, includes: S.includes, tables: S.tables, chat: S.chat, funcs: S.funcs });
      else v = (S.fields[k] || '').trim();
      return [h, v];
    });
  }
  window.KONSTRUKTOR_BUILD_ROW = buildRow;

  /* ---------- Отправка ---------- */
  async function saveToSheet() {
    const err = $('#saveErr'); err.hidden = true;
    let bad = false;
    if (!(S.fields.trap || '').trim()) { $('[data-k="trap"]').classList.add('bad'); bad = true; }
    if (!S.funcs.length) { $('#funcChips').classList.add('bad'); bad = true; }
    if (bad) { toast('Заполните ловушку и выберите функционал'); return; }
    if (!CFG.SHEET_URL) {
      err.hidden = false;
      err.textContent = 'Таблица не подключена: в js/config.js не указан SHEET_URL (см. README). Черновик сохранён в браузере, ничего не потеряно.';
      return;
    }
    const btn = $('#btnSave'); btn.disabled = true; btn.textContent = 'Сохраняю…';
    try {
      const r = await fetch(CFG.SHEET_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ row: buildRow() }) });
      const j = await r.json();
      if (!j.ok) throw new Error(j.error || 'таблица вернула ошибку');
      $('#doneId').textContent = j.id;
      $('#doneName').textContent = S.fields.fio || '';
      S = blank(); try { localStorage.removeItem(DRAFT_KEY); } catch (e) { /* */ }
      renderAll();
      go(3);
      pingSheet();
    } catch (e) {
      err.hidden = false;
      err.textContent = 'Не получилось сохранить: ' + e.message + '. Черновик на месте — попробуйте ещё раз.';
    } finally {
      btn.disabled = false; btn.textContent = 'Сохранить в таблицу';
    }
  }
  $('#btnSave').addEventListener('click', saveToSheet);

  async function pingSheet() {
    const el = $('#sheetStatus');
    if (!CFG.SHEET_URL) { el.textContent = 'Таблица не подключена'; el.className = 'sheet-status off'; return; }
    try {
      const j = await (await fetch(CFG.SHEET_URL + '?action=ping')).json();
      el.textContent = j.ok ? `Таблица подключена · следующий ID ${j.next}` : 'Таблица: ошибка';
      el.className = 'sheet-status ' + (j.ok ? 'ok' : 'off');
    } catch (e) { el.textContent = 'Таблица недоступна'; el.className = 'sheet-status off'; }
  }

  /* ---------- Прочее ---------- */
  let toastT;
  function toast(t) {
    const el = $('#toast'); el.textContent = t; el.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { el.hidden = true; }, 3200);
  }
  function renderAll() {
    bindFieldsValues();
    renderIncludes(); renderTabs(); renderChat(); renderFuncs(); setFrom(S.from || 'client');
  }
  function bindFieldsValues() {
    $$('[data-k]').forEach(el => { el.value = S.fields[el.dataset.k] || ''; autoGrow(el); onField(el.dataset.k); });
  }

  bindFields();
  renderAll();
  go(location.hash === '#2' && (S.fields.fio || '').trim() ? 2 : 1);
  pingSheet();
})();
