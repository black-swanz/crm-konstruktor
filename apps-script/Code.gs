/**
 * Конструктор клиентов CRM «Лучи» → Google-таблица.
 *
 * Куда вставлять: открыть таблицу → Расширения → Apps Script → заменить всё содержимое Code.gs этим файлом.
 * Развернуть: Начать развертывание → Новое развертывание → тип «Веб-приложение»,
 *   «Выполнять как» — Я, «У кого есть доступ» — Все. Скопировать URL (…/exec) в js/config.js сайта.
 *
 * Что делает:
 *  - POST {row: [[заголовок, значение], …]} — добавляет строку на лист «Клиенты»,
 *    сам выдаёт ID клиента K0001, K0002, … и ставит дату добавления.
 *    Если сайт прислал колонку, которой нет в шапке, — колонка добавится в конец (менять скрипт не нужно).
 *  - GET ?action=ping — проверка связи, возвращает следующий ID.
 */

const SHEET_NAME = 'Клиенты';
const ID_HEADER = 'ID клиента';
const DATE_HEADER = 'Добавлено';
const ID_PREFIX = 'K';
const ID_DIGITS = 4;

function doGet(e) {
  const sh = getSheet_();
  return json_({ ok: true, next: nextId_(sh) });
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000); // два коуча нажали одновременно — ID не задвоится
  try {
    const data = JSON.parse(e.postData.contents);
    if (!data || !Array.isArray(data.row)) throw new Error('нет данных row');

    const sh = getSheet_();
    const headers = ensureHeaders_(sh, data.row.map(function (p) { return String(p[0]); }));
    const id = nextId_(sh);

    const values = {};
    values[ID_HEADER] = id;
    values[DATE_HEADER] = new Date();
    data.row.forEach(function (p) { values[String(p[0])] = clean_(p[1]); });

    const line = headers.map(function (h) { return values.hasOwnProperty(h) ? values[h] : ''; });
    sh.appendRow(line);
    sh.getRange(sh.getLastRow(), 2).setNumberFormat('dd.MM.yyyy HH:mm');

    return json_({ ok: true, id: id });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  } finally {
    lock.releaseLock();
  }
}

/* ---------- служебное ---------- */

function getSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (sh) return sh;
  // лист с шапкой «ID клиента» уже есть (например, таблицу создали заранее) — пишем в него
  sh = ss.getSheets().filter(function (s) { return s.getRange(1, 1).getValue() === ID_HEADER; })[0];
  if (sh) return sh;
  return ss.insertSheet(SHEET_NAME);
}

/** Шапка: ID клиента, Добавлено, затем поля сайта. Недостающие колонки дописываются в конец. */
function ensureHeaders_(sh, incoming) {
  const lastCol = sh.getLastColumn();
  let headers = lastCol ? sh.getRange(1, 1, 1, lastCol).getValues()[0].map(String) : [];
  while (headers.length && headers[headers.length - 1] === '') headers.pop();
  const fresh = !headers.length;
  if (fresh) headers = [ID_HEADER, DATE_HEADER];

  const missing = incoming.filter(function (h) { return headers.indexOf(h) === -1; });
  if (missing.length || fresh) {
    headers = headers.concat(missing);
    sh.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setBackground('#eef1f5').setWrap(true).setVerticalAlignment('middle');
    sh.setFrozenRows(1);
    sh.setFrozenColumns(3);
  }
  return headers;
}

/** Следующий ID: максимальный K#### в первой колонке + 1. Удалённые строки номер не освобождают. */
function nextId_(sh) {
  let max = 0;
  const last = sh.getLastRow();
  if (last > 1) {
    sh.getRange(2, 1, last - 1, 1).getValues().forEach(function (r) {
      const m = String(r[0]).match(/^K(\d+)$/i);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    });
  }
  return ID_PREFIX + String(max + 1).padStart(ID_DIGITS, '0');
}

/** Значения, начинающиеся с = + - @, таблица посчитает формулой — экранируем апострофом. */
function clean_(v) {
  const s = v == null ? '' : String(v);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
