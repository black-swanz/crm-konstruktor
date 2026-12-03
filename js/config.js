/* Настройки конструктора.
   SHEET_URL — адрес веб-приложения Google Apps Script (Развернуть → Новое развертывание → Веб-приложение).
   Выглядит как https://script.google.com/macros/s/AKfy.../exec
   Пока пусто — форма работает, но «Сохранить в таблицу» покажет, что таблица не подключена. */
window.KONSTRUKTOR_CONFIG = {
  SHEET_URL: 'https://script.google.com/macros/s/AKfycbzo-9S-fguZkxJcqBz8QHj_kprEIE1709qvVdDIiYl7ojl8BMDRFQHkmV67eOGD0ce_/exec',

  /* Функционалы для шага 2 — тот же список, что в онбординге LMS «Королевство Лучи». */
  FUNCS: ['Первая линия', 'Вторая линия', 'Ночь', 'Телемед', 'Звонки', 'ВИП', 'Врачи', 'Консультанты']
};
