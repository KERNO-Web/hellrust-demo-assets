/* XRAY RUST — скрипт поверх стандартного шаблона GameStores.
   Вставляется в «Внешний вид → Продвинутая конфигурация → JavaScript». Стили — custom.css в поле CSS.
   Всё, что клиент может захотеть поменять, лежит в XR ниже. */
(function () {
  var XR = {
    // картинки: лого (квадрат), баннер на ПК (широкий) и на телефоне (4:3).
    // Чтобы поменять: загрузите картинку куда угодно (например, в Discord или на imgbb.com), скопируйте прямую ссылку и вставьте между кавычками
    logo: 'https://cdn.jsdelivr.net/gh/KERNO-Web/hellrust-demo-assets@3305970/xray/boloto/logo.webp',
    banner: 'https://cdn.jsdelivr.net/gh/KERNO-Web/hellrust-demo-assets@3305970/xray/boloto/banner-wide.webp',
    bannerMobile: 'https://cdn.jsdelivr.net/gh/KERNO-Web/hellrust-demo-assets@3305970/xray/boloto/banner-mobile.webp',

    // заглушка XRAY (атом) у услуг без своей картинки — показываем вместо неё лого
    oldArt: /\/xray\/privilege\.webp$/,

    // подпись под названием магазина в шапке
    tagline: 'Игровой магазин',

    // надпись на кнопке входа
    loginText: 'Авторизация',

    // табличка «Бонус к пополнению». Сами бонусы начисляет панель GameStores (раздел «Бонусы»),
    // поэтому меняете бонус в панели — поменяйте и здесь, чтобы сайт не обещал другое. Пусто [] = таблички нет
    bonuses: [['от 250 ₽', '+5%'], ['от 500 ₽', '+10%'], ['от 1000 ₽', '+15%'], ['от 2500 ₽', '+20%']],

    // промокод на плашке под бонусами. Сам код создаётся в панели GameStores (раздел «Промокоды»),
    // здесь только плашка с объяснением. code: '' = плашки нет
    promo: {
      code: 'XSTART',
      what: 'Скидка 10% на товары',
      when: '1 раз за вайп',
      steps: ['Войди через Steam: кнопка «Авторизация»', 'Открой профиль, блок «Использование промокода»', 'Вставь код и подтверди. Скидка применится к покупке']
    },

    // соцсети: порядок = порядок на сайте. Пустой url = плитка видна, но не кликается.
    // discordInvite: код приглашения (из discord.gg/КОД) — по нему показываем, сколько людей в сети
    social: [
      { net: 'ds', name: 'Discord', hint: 'Чат, поддержка, вайпы', url: 'https://discord.gg/xrayrust', discordInvite: 'xrayrust' },
      { net: 'vk', name: 'ВКонтакте', short: 'ВК', hint: 'Новости и розыгрыши', url: 'https://vk.ru/xrayrust_dev' },
      { net: 'tg', name: 'Telegram', hint: 'Анонсы вайпов первыми', url: 'https://t.me/xrayrust_dev' }
    ],

    // разделы «Статистика» и «Баны» в меню под «Поддержкой», адреса /#stats и /#bans.
    // url: адрес JSON от плагина сервера (с заголовком CORS). Пусто = пример данных с пометкой.
    // stats: [{ name, steamid, kills, deaths, hours, farm }]
    // bans:  [{ name, steamid, reason, admin, at: '2026-11-03 18:20', until: '2026-12-03 18:20' или '' (навсегда) }], время по Москве
    pages: {
      stats: { title: 'Статистика', url: '' },
      // rustapp: ПУБЛИЧНЫЙ ключ RustApp (панель RustApp → Web API). Приватный сюда НЕ вставлять: его увидит любой посетитель.
      // Сервер тот же, что у Sky Rust, поэтому и ключ тот же
      bans: { title: 'Баны', url: '', rustapp: '263261e7-55c1-4235-8e72-fa3da126b7c1' }
    },

    // сколько делений у шкалы уровня привилегии (Уровень: N в описании товара)
    levels: 4,

    // картинка на плитке категории: по умолчанию первая картинка товара из категории.
    // Свою можно задать по имени категории как в админке: { 'ОРУЖИЕ': 'https://.../ak.png' }
    categoryIcons: {},

    // какую картинку ставить на плитку «Все»: имя товара как в админке
    allIcon: 'Large Wood Box'
  };

  // ---------- мелочи ----------
  function el(html) { var d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // иконки: контур Tabler и значки соцсетей, рисуются маской (цвет от текста)
  var S = 'fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var ICONS = {
    cart: '<path ' + S + ' d="M6 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17 17h-11v-14h-2M6 5l14 1l-1 7h-13"/>',
    support: '<path ' + S + ' d="M8 9h8M8 13h6M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1 -3 3h-5l-5 3v-3h-2a3 3 0 0 1 -3 -3v-8a3 3 0 0 1 3 -3h12z"/>',
    world: '<path ' + S + ' d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18"/>',
    book: '<path ' + S + ' d="M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6l0 13M12 6l0 13M21 6l0 13"/>',
    link: '<path ' + S + ' d="M9 15l6 -6M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463"/>',
    login: '<path ' + S + ' d="M15 8v-2a2 2 0 0 0 -2 -2h-7a2 2 0 0 0 -2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2 -2v-2M21 12h-13l3 -3M11 15l-3 -3"/>',
    user: '<path ' + S + ' d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2"/>',
    users: '<path ' + S + ' d="M9 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0 -3 -3.85"/>',
    join: '<path ' + S + ' d="M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0M6 21v-2a4 4 0 0 1 4 -4h4M16 19h6M19 16v6"/>',
    copy: '<path ' + S + ' d="M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667zM4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1"/>',
    chart: '<path ' + S + ' d="M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM4 20h14"/>',
    ban: '<path ' + S + ' d="M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M5.7 5.7l12.6 12.6"/>',
    search: '<path ' + S + ' d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M21 21l-6 -6"/>',
    check: '<path ' + S + ' d="M5 12l5 5l10 -10"/>',
    ext: '<path ' + S + ' d="M12 6h-6a2 2 0 0 0 -2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-6M11 13l9 -9M15 4h5v5"/>',
    chevL: '<path ' + S + ' d="M15 6l-6 6l6 6"/>',
    chevR: '<path ' + S + ' d="M9 6l6 6l-6 6"/>',
    arrow: '<path ' + S + ' d="M5 12l14 0M13 18l6 -6M13 6l6 6"/>',
    box: '<path ' + S + ' d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5M12 12l8 -4.5M12 12l0 9M12 12l-8 -4.5"/>',
    x: '<path ' + S + ' d="M18 6l-12 12M6 6l12 12"/>',
    rad: '<path d="M10.30 9.06L6.75 2.91A10.5 10.5 0 0 1 17.25 2.91L13.70 9.06A3.4 3.4 0 0 0 10.30 9.06ZM15.40 12.00L22.50 12.00A10.5 10.5 0 0 1 17.25 21.09L13.70 14.94A3.4 3.4 0 0 0 15.40 12.00ZM10.30 14.94L6.75 21.09A10.5 10.5 0 0 1 1.50 12.00L8.60 12.00A3.4 3.4 0 0 0 10.30 14.94ZM12 10.1a1.9 1.9 0 1 0 0 3.8a1.9 1.9 0 1 0 0-3.8Z"/>',
    ds: '<path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>',
    vk: '<path d="M13.162 18.994c.609 0 .858-.406.851-.915-.031-1.917.714-2.949 2.059-1.604 1.488 1.488 1.796 2.519 3.603 2.519h3.2c.808 0 1.126-.26 1.126-.668 0-.863-1.421-2.386-2.625-3.504-1.686-1.565-1.765-1.602-.313-3.486 1.801-2.339 4.157-5.336 2.073-5.336h-3.981c-.772 0-.828.435-1.103 1.083-.995 2.347-2.886 5.387-3.604 4.922-.751-.485-.407-2.406-.35-5.261.015-.754.011-1.271-1.141-1.539-.629-.145-1.241-.205-1.809-.205-2.273 0-3.841.953-2.95 1.119 1.571.293 1.42 3.692 1.054 5.16-.638 2.556-3.036-2.024-4.035-4.305-.241-.548-.315-.974-1.175-.974H.959c-.495 0-.659.24-.604.499.074.34 1.482 3.567 3.244 6.502 2.218 3.693 5.019 6.034 8.044 6.034h1.519z"/>',
    tg: '<path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>'
  };
  (function iconStyles() {
    if (document.getElementById('xr-icons')) return;
    var css = Object.keys(ICONS).map(function (k) {
      var url = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + ICONS[k] + '</svg>') + '")';
      return '.xr-i--' + k + ',[data-xr-ico="' + k + '"]::before{--m:' + url + '}';
    }).join('');
    var st = document.createElement('style'); st.id = 'xr-icons'; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
  })();
  function icon(name) { return '<i class="xr-i xr-i--' + name + '" aria-hidden="true"></i>'; }

  function toast(text) {
    var t = document.querySelector('.xr-toast');
    if (!t) { t = el('<div class="xr-toast" role="status" aria-live="polite"></div>'); document.body.appendChild(t); }
    t.textContent = text; t.classList.add('is-on');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('is-on'); }, 3000);
  }
  function plural(n, one, few, many) {
    var a = n % 10, b = n % 100;
    return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
  }
  function num(v) {
    var m = String(v).replace(/[\s ]/g, '').match(/^(\d+)(?:[.,](\d+))?$/);
    if (!m) return null;
    var i = m[1].length > 4 ? m[1].replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : m[1];
    return m[2] && /[1-9]/.test(m[2]) ? i + ',' + m[2] : i;
  }
  function copy(text, ok, fail) {
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, fail);
    else {
      var ta = el('<textarea style="position:fixed;opacity:0"></textarea>'); ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? ok() : fail(); } catch (e) { fail(); }
      ta.remove();
    }
  }
  // светлый цвет (белый, жёлтый) — на нём тёмный текст
  // цвет привилегии из описания; пусто — значит штатный белый
  function ownColor(c) { return c && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c) ? c : ''; }
  // очень тёмный цвет (чёрный): текст этим цветом, но со светлым ореолом, а рамка и свечение остаются фирменными
  function isDark(hex) {
    var h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 40;
  }
  function isLight(hex) {
    var h = hex.replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    var r = parseInt(h.substr(0, 2), 16), g = parseInt(h.substr(2, 2), 16), b = parseInt(h.substr(4, 2), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 > 160;
  }

  // ---------- каталог: тот же API, что читает шаблон ----------
  var CAT = null;
  function loadCatalog() {
    if (CAT || loadCatalog.busy) return;
    loadCatalog.busy = true;
    fetch('/api/v1/products.list', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      var d = j.data || {}, c = { prod: {}, byKey: {}, byName: {}, catImg: {}, catName: {} };
      (d.categories || []).forEach(function (k) { c.catName[k.id] = k.name; });
      (d.products || []).forEach(function (p) {
        p.meta = parseAbout(p.about);
        c.prod[p.id] = p;
        c.byKey[p.name.trim() + '|' + (p.img || '')] = p;
        if (!c.byName[p.name.trim().toLowerCase()]) c.byName[p.name.trim().toLowerCase()] = p;
        var cn = c.catName[p.categoryId];
        if (cn && !c.catImg[cn] && p.img) c.catImg[cn] = p.img;
      });
      CAT = c; apply();
    }).catch(function () { loadCatalog.busy = false; });
  }
  function art(u) { return u && XR.oldArt.test(u) ? XR.logo : u; }
  function swapArt(root) {
    (root || document).querySelectorAll('img').forEach(function (im) {
      var s = im.getAttribute('src');
      if (s && XR.oldArt.test(s)) { im.setAttribute('data-xr-orig', s); im.setAttribute('src', XR.logo); im.removeAttribute('srcset'); }
    });
  }
  function productOf(card) {
    if (!CAT) return null;
    var n = card.querySelector('.Product-module__name'), im = card.querySelector('.Product-module__img');
    var name = n ? n.textContent.trim() : '';
    return CAT.byKey[name + '|' + (im ? im.getAttribute('data-xr-orig') || im.getAttribute('src') : '')] || CAT.byName[name.toLowerCase()] || null;
  }

  // описание товара из админки. Строки:
  //   Цвет: #9dff2e            — цвет метки на плитке и в окне (если строки нет — цвет первой плюшки с #цветом в конце)
  //   Срок: 30 дней            — срок на метке и в заголовке окна
  //   Уровень: 3               — шкала «излучения» на карточке и в окне (из XR.levels делений)
  //   Плюшка | подпись | значение     (подпись можно пропустить: Плюшка | значение; без значения: Плюшка | подпись |)
  //   > Строка | значение      — под плюшкой: появится кнопка «Подробнее» с этим списком (или ссылка на картинку)
  //   # Набор | Откат 24 часа  — дальше предметы набора: Wood x25000
  function parseAbout(html) {
    if (!html || !/[|#:]/.test(html)) return null;
    var d = document.createElement('div');
    d.innerHTML = String(html).replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|div|li|h\d)>/gi, '\n');
    var out = { color: '', term: '', level: 0, perks: [], kits: [] }, kit = null, last = null;
    d.textContent.split('\n').forEach(function (raw) {
      var l = raw.replace(/ /g, ' ').trim(), m;
      if (!l) return;
      if ((m = l.match(/^цвет\s*:\s*(#[0-9a-f]{3,6})\s*$/i))) { out.color = m[1]; return; }
      if ((m = l.match(/^срок\s*:\s*(.+)$/i))) { out.term = m[1].trim(); return; }
      if ((m = l.match(/^уровень\s*:\s*(\d+)\s*$/i))) { out.level = +m[1]; return; }
      if (l.charAt(0) === '#') {
        var h = l.replace(/^#+\s*/, '').split('|');
        kit = { name: h[0].trim(), every: (h[1] || '').trim(), items: [] }; out.kits.push(kit); return;
      }
      if (kit) {
        m = l.replace(/\s*шт\.?$/i, '').match(/^(.+?)\s*(?:\||[x×х*])\s*(\d[\d\s]*)$/i) || l.match(/^(.+?)\s+(\d+)$/);
        kit.items.push(m ? [m[1].trim(), +m[2].replace(/\s/g, '')] : [l, 1]); return;
      }
      if (l.charAt(0) === '>' && last) {
        var x = l.replace(/^>\s*/, '').split('|').map(function (s) { return s.trim(); });
        last.more.push(x); return;
      }
      if (l.indexOf('|') >= 0) {
        var c = l.split('|').map(function (s) { return s.trim(); });
        last = c.length >= 3 ? { name: c[0], note: c[1], val: c.slice(2).join(' | '), more: [] } : { name: c[0], note: '', val: c[1], more: [] };
        out.perks.push(last);
      }
    });
    // нет строки «Цвет:» — берём цвет первой плюшки, у которой в конце стоит #цвет (так оформлены привилегии Sky Rust)
    if (!out.color) out.perks.some(function (p) { var m = String(p.val).match(/#([0-9a-f]{6}|[0-9a-f]{3})\s*$/i); if (m) out.color = '#' + m[1]; return !!m; });
    return out.perks.length || out.kits.length || out.color || out.term ? out : null;
  }

  // ---------- раскладка: шапка, обложка на всю ширину, под ней три колонки: сервер, витрина, соцсети + бонусы ----------
  function mark() {
    var root = document.documentElement;
    if (!root.classList.contains('xr-on')) root.classList.add('xr-on');
    var h = document.querySelector('.Header-module__wrapper'), b = document.querySelector('.Banner-module__img');
    if (h && h.parentElement && !h.parentElement.classList.contains('xr-top')) h.parentElement.classList.add('xr-top');
    if (b && b.parentElement && !b.parentElement.classList.contains('xr-hero')) b.parentElement.classList.add('xr-hero');
  }
  function setVars() {
    var r = document.documentElement, want = 'url("' + XR.logo + '")';
    if (r.style.getPropertyValue('--xr-logo') !== want) r.style.setProperty('--xr-logo', want);
    var fav = document.querySelector('link[rel~="icon"]');
    if (fav && fav.getAttribute('href') !== XR.logo) fav.setAttribute('href', XR.logo);
  }
  var MOB = window.matchMedia('(max-width: 767px)');
  // блок попал на экран — один раз ставим data-xr-seen (на телефоне от этого запускаются эффекты прокрутки)
  var IO = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      IO.unobserve(e.target); e.target.setAttribute('data-xr-seen', '');
      if (e.target.classList.contains('xr-dose')) fillBars();
    });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  function watch(n) { if (!n || n.__xrw) return; n.__xrw = 1; if (IO) IO.observe(n); else n.setAttribute('data-xr-seen', ''); }
  function fillBars() { document.querySelectorAll('.xr-bar__val[data-v]').forEach(function (b) { b.style.width = b.getAttribute('data-v') + '%'; }); }
  function hero() {
    var img = document.querySelector('.Banner-module__img');
    if (!img) return;
    var want = MOB.matches ? XR.bannerMobile : XR.banner, box = img.parentElement;
    // наша копия обложки поверх картинки шаблона: неподвижная, со свечением у знака
    var bfx = box.querySelector('.xr-bfx');
    if (!bfx) { bfx = el('<div class="xr-bfx" aria-hidden="true"><div class="xr-bfx__img"></div><div class="xr-bfx__glow"></div></div>'); box.appendChild(bfx); }
    var bg = 'url("' + want + '")';
    if (bfx.style.getPropertyValue('--xr-banner') !== bg) bfx.style.setProperty('--xr-banner', bg);
    if (img.getAttribute('src') !== want) { img.removeAttribute('data-xr-ready'); img.setAttribute('src', want); img.removeAttribute('srcset'); }
    if (img.getAttribute('alt') !== '') img.setAttribute('alt', '');
    if (!img.hasAttribute('data-xr-ready')) {
      bfx.classList.remove('is-on');
      var ready = function () { if (img.getAttribute('src') === want) { img.setAttribute('data-xr-ready', ''); bfx.classList.add('is-on'); } };
      if (img.complete && img.naturalWidth) ready(); else img.addEventListener('load', ready, { once: true });
    } else bfx.classList.add('is-on');
  }
  // колонки у витрины. На компьютере слева шапка-колонка с соцсетями (их кладёт nav), справа сервер и бонусы.
  // На планшете и телефоне колонки «растворяются» (display: contents): соцсети, сервер и бонусы встают над витриной.
  // Левая колонка здесь — копия соцсетей для узких экранов, на компьютере она спрятана
  function sides() {
    // и на витрине, и на странице поддержки: сервер и бонусы справа одинаковые
    var main = document.querySelector('.Index-module__wrapper, .Support-module__wrapper');
    if (!main) return;
    var L = main.querySelector(':scope > .xr-side--l'), R = main.querySelector(':scope > .xr-side--r');
    if (!L) { L = el('<aside class="xr-side xr-side--l" aria-label="Сообщество"></aside>'); main.insertBefore(L, main.firstChild); }
    if (!R) { R = el('<aside class="xr-side xr-side--r" aria-label="Сервер и бонусы"></aside>'); main.appendChild(R); }
    var box = L;
    if (!box.querySelector('.xr-soc')) { box.appendChild(el('<div class="xr-soc">' + socialTiles() + '</div>')); loadDiscord(); }
    box = R;
    if (!box.querySelector('.xr-dose')) {
      box.appendChild(el('<section class="xr-dose" aria-label="Серверы"><div class="xr-dose__head"><h2 class="xr-dose__title">Наши серверы</h2>' +
        '<span class="xr-dose__total"><i class="xr-live" aria-hidden="true"></i>Онлайн: <b class="xr-mon__total">…</b></span></div><div class="xr-mon__list"></div></section>'));
      watch(box.querySelector('.xr-dose'));
      if (MON) renderMon(); else loadMon();
      if (!hero.t) hero.t = setInterval(function () { if (!document.hidden) loadMon(); }, 30e3);
    }
    if (XR.bonuses.length && !box.querySelector('.xr-bonus')) {
      var top = XR.bonuses.length;
      // пробирки: чем больше бонус, тем выше налито
      box.appendChild(el('<section class="xr-bonus" aria-label="Бонусы при пополнении"><h2 class="xr-bonus__title">Бонус к пополнению</h2><ol class="xr-bonus__list">' +
        XR.bonuses.map(function (b, i) {
          var h = Math.round(30 + 70 * (i + 1) / top);
          return '<li class="xr-bonus__step" style="--h:' + h + '%;--hp:' + Math.round(66 * h / 100) + 'px;--d:' + (i * .18) + 's">' +
            '<div class="xr-tube" aria-hidden="true"><div class="xr-tube__liq"><i class="xr-tube__b"></i><i class="xr-tube__b"></i><i class="xr-tube__b"></i></div></div>' +
            '<b>' + esc(b[1]) + '</b><span>' + esc(b[0]) + '</span></li>';
        }).join('') + '</ol></section>'));
      watch(box.querySelector('.xr-bonus'));
    }
    if (XR.promo && XR.promo.code && !box.querySelector('.xr-promo')) {
      var P = XR.promo;
      var pr = el('<section class="xr-promo" aria-label="Промокод">' +
        '<div class="xr-promo__head"><h2 class="xr-promo__title">Промокод</h2>' + (P.when ? '<span class="xr-promo__when">' + esc(P.when) + '</span>' : '') + '</div>' +
        '<button type="button" class="xr-promo__code" aria-label="Скопировать промокод ' + esc(P.code) + '"><b>' + esc(P.code) + '</b><span class="xr-promo__copy">' + icon('copy') + '<span>Копировать</span></span></button>' +
        (P.what ? '<p class="xr-promo__what">' + esc(P.what) + '</p>' : '') +
        (P.steps && P.steps.length ? '<ol class="xr-promo__steps">' + P.steps.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' : '') +
        '<a class="xr-promo__go" href="/profile">Ввести в профиле' + icon('arrow') + '</a></section>');
      var pb = pr.querySelector('.xr-promo__code'), pc = pb.querySelector('.xr-promo__copy');
      pb.addEventListener('click', function () {
        copy(P.code, function () {
          pb.setAttribute('data-state', 'copied'); pc.innerHTML = icon('check') + '<span>Готово</span>';
          setTimeout(function () { pb.removeAttribute('data-state'); pc.innerHTML = icon('copy') + '<span>Копировать</span>'; }, 1800);
        }, function () { toast('Промокод: ' + P.code); });
      });
      box.appendChild(pr);
      watch(pr);
    }
  }
  // пункты меню: значки по смыслу ссылки (видны в шторке на телефоне)
  var HIDE = /вики|wiki|гайд|сайт|site|форум|forum|discord|вконтакте|telegram/;
  function nav() {
    // у XRAY нет своего сайта и вики: такие пункты меню прячем (соцсети уже есть плитками). «Поддержка» — тикеты GameStores, её оставляем
    document.querySelectorAll('.HeaderNav-module__wrapper').forEach(function (w) {
      var links = [].slice.call(w.querySelectorAll('.HeaderNav-module__link, .SupportLink-module__link'));
      var ours = Object.keys(XR.pages).map(function (k) { return XR.pages[k].title.trim().toLowerCase(); });
      links.forEach(function (a) {
        var t = (a.textContent || '').trim().toLowerCase();
        if (!a.classList.contains('SupportLink-module__link') && !a.hasAttribute('data-xr-tab') && (HIDE.test(t) || ours.indexOf(t) >= 0)) { if (!a.hasAttribute('data-xr-hide')) a.setAttribute('data-xr-hide', ''); }
      });
      Object.keys(XR.pages).forEach(function (k) {
        if (!w.querySelector('[data-xr-tab="' + k + '"]')) w.appendChild(el('<a class="HeaderNav-module__link xr-tab" data-xr-tab="' + k + '" href="/#' + k + '">' + esc(XR.pages[k].title) + '</a>'));
      });
    });
    // подсветка открытого раздела по адресу: на /support горит «Поддержка», а не «Магазин»
    var path = location.pathname.replace(/\/+$/, '') || '/', pg = pageNow();
    document.querySelectorAll('.HeaderNav-module__link, .SupportLink-module__link').forEach(function (a) {
      var h = (a.getAttribute('href') || '').replace(/\/+$/, '') || '/', tab = a.getAttribute('data-xr-tab');
      var on = tab ? tab === pg : h === path && !(pg && h === '/');
      if (on !== a.hasAttribute('data-xr-cur')) a.toggleAttribute('data-xr-cur', on);
    });
    document.querySelectorAll('.xr-top .PlayerMenu-module__loginLink, .PlayerMenuMobile-module__loginLink, .ModalLayout-module__modal .Button-module__accent').forEach(function (b) {
      if (!b.hasAttribute('data-xr-liquid')) b.setAttribute('data-xr-liquid', '');
    });
    document.querySelectorAll('.HeaderNav-module__link, .SupportLink-module__link, .PlayerMenu-module__loginLink, .PlayerMenuMobile-module__loginLink').forEach(function (a) {
      var t = (a.textContent || '').trim().toLowerCase(), href = a.getAttribute('href') || '', ico = 'link';
      if (a.classList.contains('SupportLink-module__link') || /поддерж|support|тикет/.test(t)) ico = 'support';
      else if (a.getAttribute('data-xr-tab') === 'stats') ico = 'chart';
      else if (a.getAttribute('data-xr-tab') === 'bans') ico = 'ban';
      else if (/логин|login|войти|автор|sign/.test(t) || /loginLink/.test(a.className)) ico = /профил|profile/.test(t) ? 'user' : 'login';
      else if (href === '/' || /магазин|shop|store/.test(t)) ico = 'cart';
      else if (/вики|wiki|гайд/.test(t)) ico = 'book';
      else if (/сайт|site|форум/.test(t)) ico = 'world';
      if (a.getAttribute('data-xr-ico') !== ico) a.setAttribute('data-xr-ico', ico);
    });
    // выбора языка нет (CSS), кнопка входа — одна большая плашка «Авторизация». Меняем только текст, ссылку шаблона не трогаем
    document.querySelectorAll('.PlayerMenu-module__loginLink, .PlayerMenuMobile-module__loginLink').forEach(function (a) {
      var t = [].filter.call(a.childNodes, function (n) { return n.nodeType === 3 && n.nodeValue.trim(); })[0];
      if (t && t.nodeValue !== XR.loginText) t.nodeValue = XR.loginText;
    });
    var logo = document.querySelector('.Header-module__logo');
    if (logo && XR.tagline && !logo.querySelector('.xr-brand-sub')) {
      // текст названия в отдельной обёртке, чтобы подпись встала под ним
      var t = logo.lastChild && logo.lastChild.nodeType === 3 ? logo.lastChild : null;
      if (t) { var w = el('<span class="xr-brand"></span>'); logo.insertBefore(w, t); w.appendChild(t); w.appendChild(el('<span class="xr-brand-sub">' + esc(XR.tagline) + '</span>')); }
    }
    var menu = document.querySelector('.xr-top .PlayerMenu-module__wrapper');
    if (menu && !menu.parentNode.querySelector('.xr-top-social')) menu.parentNode.insertBefore(el('<div class="xr-top-social">' + XR.social.map(function (s) {
      return s.url ? '<a class="xr-mini" data-net="' + s.net + '" href="' + esc(s.url) + '" target="_blank" rel="noopener" aria-label="' + esc(s.name) + '">' + icon(s.net) + '</a>'
        : '<span class="xr-mini" data-net="' + s.net + '" role="img" aria-label="' + esc(s.name) + '">' + icon(s.net) + '</span>';
    }).join('') + '</div>'), menu);
    // компьютер: под шапкой-колонкой слева — крупные плитки соцсетей
    var top = document.querySelector('.xr-top');
    if (top && !top.querySelector('.xr-nav-soc')) { top.appendChild(el('<div class="xr-soc xr-nav-soc">' + socialTiles() + '</div>')); loadDiscord(); }
  }

  // страница поддержки (тикеты GameStores). Без входа шаблон пишет только «Необходимо авторизоваться» —
  // ставим рядом понятное объяснение и кнопку входа, она жмёт штатную «Войти» шаблона
  function support() {
    // переписка: первое сообщение всегда от игрока (он открыл обращение), чужие ответы — админа, их ставим слева
    document.querySelectorAll('.TicketModal-module__messagesWrapper').forEach(function (w) {
      var first = w.querySelector('.TicketModal-module__messageAuthor'), me = first && first.textContent.trim();
      w.querySelectorAll('.TicketModal-module__messageWrapper').forEach(function (m) {
        var au = m.querySelector('.TicketModal-module__messageAuthor'), staff = !!au && au.textContent.trim() !== me;
        if (staff !== m.hasAttribute('data-xr-staff')) m.toggleAttribute('data-xr-staff', staff);
      });
    });
    // в форме нового обращения шаблон подписывает поле сообщения «Тема»
    document.querySelectorAll('.NewTicketModal-module__formGroup .TicketMessageTextArea-module__label').forEach(function (l) {
      if (l.textContent !== 'Сообщение') l.textContent = 'Сообщение';
    });
    var body = document.querySelector('.SupportContent-module__wrapper > .boxBody');
    var cta = document.querySelector('.xr-sup-auth');
    var need = body && body.querySelector(':scope > .errorMessage');
    if (!need) { if (cta) cta.remove(); return; }
    if (cta && cta.parentNode === body) return;
    if (cta) cta.remove();
    cta = el('<div class="xr-sup-auth"><span class="xr-sup-auth__ico" aria-hidden="true">' + icon('support') + '</span>' +
      '<p class="xr-sup-auth__t">Поможем с покупкой</p>' +
      '<p class="xr-sup-auth__d">Не пришла привилегия, ошибка оплаты или другой вопрос — создай обращение, админ ответит здесь же. Сначала войди через Steam.</p>' +
      '<button type="button" class="xr-sup-auth__btn" data-xr-liquid>' + icon('login') + '<span>Войти через Steam</span></button></div>');
    cta.querySelector('button').addEventListener('click', function () {
      var a = document.querySelector('.PlayerMenu-module__loginLink, .PlayerMenuMobile-module__loginLink');
      if (a) a.click();
    });
    body.appendChild(cta);
  }

  // ---------- дозиметр: онлайн серверов и коннект ----------
  var MON = null;
  function loadMon() {
    fetch('/api/v1/widgets.monitoring', { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(function (j) {
      MON = j.data || null; renderMon();
    }).catch(function () { MON = MON || { servers: [] }; renderMon(); });
  }
  function renderMon() {
    var box = document.querySelector('.xr-dose');
    if (!box || !MON) return;
    var list = MON.servers || [], tot = MON.total || {};
    box.querySelector('.xr-mon__total').textContent = String(tot.players != null ? tot.players : list.reduce(function (a, s) { return a + (s.players || 0); }, 0));
    var body = box.querySelector('.xr-mon__list');
    if (!list.length) { body.innerHTML = '<p class="xr-empty">Серверы появятся, когда их добавят в панели магазина.</p>'; return; }
    var first = !renderMon.done; renderMon.done = true;
    box.querySelector('.xr-dose__title').textContent = list.length === 1 ? 'Наш сервер' : 'Наши серверы';
    // как у Time Rust: имя, «N из M игроков», «Подключаются», полоса заполнения, кнопка коннекта
    body.innerHTML = list.map(function (s, i) {
      var max = s.playersMax || 0, on = s.players || 0, pct = max ? Math.min(100, on / max * 100) : 0;
      var join = (s.playersJoining || 0) + (s.playersInQueue || 0);
      // «XRAY RUST #1 [ MAX 4 ]»: то, что в квадратных скобках, — меткой рядом с именем
      var nm = String(s.name || '').match(/^(.*?)\s*\[\s*([^\]]+?)\s*\]\s*$/);
      return '<div class="xr-srv"><p class="xr-srv__name"><img class="xr-srv__ico" src="' + esc(XR.logo) + '" alt=""><span>' + esc(nm ? nm[1] : s.name) + (nm ? ' <span class="xr-srv__mx">[' + esc(nm[2]) + ']</span>' : '') + '</span></p>' +
        '<p class="xr-srv__row">' + icon('users') + '<b class="xr-srv__on">' + on + '</b><span>из ' + max + ' ' + plural(max, 'игрока', 'игроков', 'игроков') + '</span></p>' +
        '<p class="xr-srv__row">' + icon('join') + '<span class="xr-srv__q">Подключаются — ' + join + '</span></p>' +
        '<div class="xr-bar" aria-hidden="true"><i class="xr-bar__val" data-v="' + pct.toFixed(1) + '"' + (first ? '' : ' style="width:' + pct.toFixed(1) + '%"') + '></i></div>' +
        '<button type="button" class="xr-copy" data-i="' + i + '"><span>Скопировать коннект</span>' + icon('copy') + '</button></div>';
    }).join('');
    // полоса наливается, когда блок сервера виден на экране
    if (first && box.hasAttribute('data-xr-seen')) requestAnimationFrame(function () { requestAnimationFrame(fillBars); });
    body.querySelectorAll('.xr-copy').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = list[+b.getAttribute('data-i')], txt = s.connect || ('connect ' + s.ip + ':' + s.port);
        copy(txt, function () {
          b.setAttribute('data-state', 'copied'); b.innerHTML = '<span>Скопировано, вставь в F1</span>' + icon('check');
          setTimeout(function () { b.removeAttribute('data-state'); b.innerHTML = '<span>Скопировать коннект</span>' + icon('copy'); }, 2200);
        }, function () { toast('Не получилось скопировать: ' + txt); });
      });
    });
  }

  // ---------- сообщество ----------
  var DS = {};
  function dsHint() { return '<b>' + DS.online.toLocaleString('ru-RU') + '</b> в сети · ' + DS.members.toLocaleString('ru-RU') + ' ' + plural(DS.members, 'участник', 'участника', 'участников'); }
  function socialTiles() {
    return XR.social.map(function (s, i) {
      var tag = s.url ? 'a' : 'span', attrs = s.url ? ' href="' + esc(s.url) + '" target="_blank" rel="noopener"' : ' aria-disabled="true"';
      var hint = s.net === 'ds' && DS.online != null ? dsHint() : esc(s.hint || '');
      return '<' + tag + ' class="xr-soc__a" data-net="' + s.net + '" style="--d:' + (i * .45) + 's"' + attrs + '>' +
        '<span class="xr-soc__row"><span class="xr-soc__ico">' + icon(s.net) + '</span>' +
        '<span class="xr-soc__txt"><span class="xr-soc__name"><span class="xr-soc__full">' + esc(s.name) + '</span><span class="xr-soc__short">' + esc(s.short || s.name) + '</span></span>' +
        '<span class="xr-soc__hint" data-net="' + s.net + '">' + hint + '</span></span></span>' +
        '<span class="xr-soc__go">' + (s.url ? 'Перейти' : 'Скоро') + icon('arrow') + '</span></' + tag + '>';
    }).join('');
  }
  function loadDiscord() {
    var s = XR.social.filter(function (x) { return x.net === 'ds' && x.discordInvite; })[0];
    if (!s || loadDiscord.done) return;
    loadDiscord.done = true;
    fetch('https://discord.com/api/v9/invites/' + encodeURIComponent(s.discordInvite) + '?with_counts=true').then(function (r) { return r.json(); }).then(function (j) {
      if (j.approximate_member_count == null) return;
      DS = { members: j.approximate_member_count, online: j.approximate_presence_count };
      document.querySelectorAll('.xr-soc__hint[data-net="ds"]').forEach(function (h) { h.innerHTML = dsHint(); });
    }).catch(function () {});
  }

  // ---------- витрина ----------
  function prices() {
    document.querySelectorAll('.Product-module__price span, .Product-module__price, .Product-module__count, .TotalSum-module__currency').forEach(function (n) {
      if (n.children.length) return;
      var t = n.textContent, r = t, p = t.match(/^\s*([\d.,\s ]+?)\s*(RUB|₽)?\s*$/), c = t.match(/^\s*[x×]\s*([\d\s ]+)\s*$/);
      if (/^\s*RUB\s*$/.test(t)) r = '₽';
      else if (c && num(c[1])) r = '×' + num(c[1]);
      else if (p && num(p[1])) r = num(p[1]) + (p[2] ? ' ₽' : '');
      if (r !== t) n.textContent = r;
    });
  }
  // шкала «излучения»: деления, закрашено по уровню привилегии
  function meter(level) {
    var n = Math.max(1, XR.levels || 4), out = '';
    for (var i = 0; i < n; i++) out += '<i' + (i < level ? ' class="on"' : '') + '></i>';
    return '<span class="xr-meter" role="img" aria-label="Уровень ' + level + ' из ' + n + '">' + out + '</span>';
  }
  function bareName(p) {
    var title = p.name, term = p.meta && p.meta.term;
    if (term && title.toLowerCase().indexOf(term.toLowerCase()) > 0) title = title.slice(0, title.toLowerCase().lastIndexOf(term.toLowerCase())).replace(/\s+на\s*$/i, '').trim();
    return title;
  }
  function cards() {
    if (!CAT) return;
    var n = 0, k = 0;
    document.querySelectorAll('.Product-module__wrapper').forEach(function (card) {
      watch(card);
      card.style.setProperty('--j', String(k++ % 2));
      var p = productOf(card);
      // во вкладке «Все» товары идут по категориям в порядке вкладок
      var ord = p && CAT.catName[p.categoryId] != null ? catOrder(CAT.catName[p.categoryId]) : 999;
      if (card.style.order !== String(ord)) card.style.order = String(ord);
      var key = p ? String(p.id) : '';
      if (card.getAttribute('data-xr-id') === key && (!p || !p.meta || card.querySelector('.xr-pc'))) return;
      if (card.getAttribute('data-xr-id') !== key) {
        // новая карточка проявляется, как снимок; соседние — по очереди
        card.removeAttribute('data-xr-in'); void card.offsetWidth;
        card.style.setProperty('--i', String(Math.min(n++, 14))); card.setAttribute('data-xr-in', '');
      }
      card.setAttribute('data-xr-id', key);
      var kind = p && p.type !== 'item' && !/cdn\.gamestores\.app\/img\/games\//.test(p.img || '') ? 'priv' : 'item';
      card.setAttribute('data-xr-kind', kind);
      var m = p && p.meta, old = card.querySelector('.xr-pc'), oldD = card.querySelector('.xr-days');
      if (old) old.remove();
      if (oldD) oldD.remove();
      card.removeAttribute('data-level'); card.removeAttribute('data-top'); card.removeAttribute('data-xr-plain'); card.removeAttribute('data-xr-dark');
      card.removeAttribute('data-xr-bare');
      card.style.removeProperty('--c'); card.style.removeProperty('--ink'); card.style.removeProperty('--own');
      if (kind !== 'priv' || !p) return;
      // своего цвета нет — название белое, свечение и рамка остаются фирменными
      var own = ownColor(m && m.color), dark = own && isDark(own), c = own && !dark ? own : '#12e89a', lvl = (m && m.level) || 0;
      card.style.setProperty('--c', c);
      if (!own) card.setAttribute('data-xr-plain', '');
      if (dark) { card.setAttribute('data-xr-dark', ''); card.style.setProperty('--own', own); }
      if (isLight(c)) card.style.setProperty('--ink', '#0c1404');
      if (lvl) card.setAttribute('data-level', String(lvl));
      if (lvl && lvl >= (XR.levels || 4)) card.setAttribute('data-top', ''); else card.removeAttribute('data-top');
      // у привилегий (свой цвет или срок) названия на плитке нет, как у Time Rust; у услуг остаётся
      var bare = own || (m && m.term);
      if (bare) card.setAttribute('data-xr-bare', ''); else card.removeAttribute('data-xr-bare');
      card.appendChild(el('<div class="xr-pc" aria-hidden="true">' + (lvl ? meter(lvl) : '') +
        (bare ? '' : '<span class="xr-pc__name"' + (bareName(p).length > 9 ? ' data-long' : '') + '>' + esc(bareName(p)) + '</span>') +
        '<span class="xr-pc__more">Что внутри' + icon('arrow') + '</span></div>'));
      // справа сверху — полоска, при наведении «На 7 дней»
      if (m && m.term) card.appendChild(el('<span class="xr-days" aria-hidden="true"><span>' + esc(/^\d/.test(m.term) ? 'На ' + m.term : m.term) + '</span></span>'));
    });
  }
  var CATORD = null;
  function catOrder(name) {
    if (!CATORD) {
      var tabs = document.querySelectorAll('.Categories-module__category');
      if (!tabs.length) return 999;
      CATORD = {};
      tabs.forEach(function (b, i) { CATORD[(b.textContent || '').trim().toLowerCase()] = i; });
    }
    var i = CATORD[String(name).trim().toLowerCase()];
    return i == null ? 999 : i;
  }
  function cats() {
    if (!CAT) return;
    document.querySelectorAll('.Categories-module__category').forEach(function (b, i) {
      var name = (b.textContent || '').trim(), src = XR.categoryIcons[name] || '';
      if (!src && i === 0) {
        var a = CAT.byName[String(XR.allIcon || '').toLowerCase()];
        if (!a) Object.keys(CAT.prod).some(function (id) { var q = CAT.prod[id]; if (q.type === 'item' && q.img) { a = q; return true; } return false; });
        src = a ? a.img : '';
      }
      if (!src) {
        var key = Object.keys(CAT.catImg).filter(function (k) { return k.trim().toLowerCase() === name.toLowerCase(); })[0];
        src = key ? CAT.catImg[key] : '';
      }
      var want = src ? 'url("' + src + '")' : '';
      if (b.style.getPropertyValue('--xr-cat') !== want) { if (want) b.style.setProperty('--xr-cat', want); else b.style.removeProperty('--xr-cat'); }
    });
  }

  // ---------- окно привилегии: шапка, плюшки, «Подробнее» и наборы ----------
  // английское имя предмета Rust → id (из открытых каталогов GameStores); картинка лежит на cdn.gamestores.app по id
  var ITEMS = {"12 Gauge Buckshot":-1685290200,"12 Gauge Incendiary Shell":-1036635990,"12 Gauge Slug":-727717969,"16x Zoom Scope":174866732,"40mm HE Grenade":349762871,"5.56 Rifle Ammo":-1211166256,"8x Zoom Scope":567235583,"AND Switch":1171735914,"Animal Fat":-1018587433,"Anti-Radiation Pills":-1432674913,"Apple":1548091822,"Armored Door":1353298668,"Armored Double Door":1221063409,"Assault Rifle":1545779598,"Auto Turret":-2139580305,"Bandage":-2072273936,"Barbed Wooden Barricade":1382263453,"Beancan Grenade":1840822026,"Bear Meat Cooked":1873897110,"Bed":-1273339005,"Birthday Cake":1973165031,"Black Raspberries":1931713481,"Blocker":-690968985,"Blue Keycard":-484206264,"Blueberries":-586342290,"Bolt Action Rifle":1588298435,"Bone Arrow":215754713,"Boots":-1549739227,"Bucket Helmet":850280505,"CCTV Camera":634478325,"Cable Tunnel":1835946060,"Ceiling Light":1142993169,"Chainsaw":1104520648,"Chair":1534542921,"Charcoal":-1938052175,"Clatter Helmet":968019378,"Cloth":-858312878,"Coffee Can Helmet":-803263829,"Coffin":573676040,"Combat Knife":2040726127,"Concrete Barricade":-1950721390,"Cooked Chicken":-1848736516,"Cooked Fish":1668129151,"Cooked Wolf Meat":813023040,"Counter":-216999575,"Crossbow":1965232394,"Crude Oil":-321733511,"Custom SMG":1796682209,"Diesel Fuel":1568388703,"Diving Fins":296519935,"Diving Mask":-113413047,"Diving Tank":-2022172587,"Door Controller":-502177121,"Double Barrel Shotgun":-765183617,"Electric Fuse":-629028935,"Electrical Branch":-1448252298,"Empty Propane Tank":-1673693549,"Explosive 5.56 Rifle Ammo":-1321651331,"Explosives":-592016202,"F1 Grenade":143803535,"Fire Arrow":14241751,"Flame Thrower":-1215753368,"Flame Turret":528668503,"Garage Door":-148794216,"Gears":479143914,"Ghost Costume":-1043618880,"Glowing Eyes":-690276911,"Granola Bar":-746030907,"Green Keycard":37122747,"Gun Powder":-265876753,"HV 5.56 Rifle Ammo":1712070256,"HV Pistol Ammo":-1691396643,"Handmade Shell":588596902,"Hatchet":-1252059217,"Hazmat Suit":1266491000,"Heavy Plate Helmet":1181207482,"Heavy Plate Jacket":-1102429027,"Heavy Plate Pants":-1778159885,"High External Stone Gate":-691113464,"High External Stone Wall":-967648160,"High External Wooden Gate":-335089230,"High External Wooden Wall":99588025,"High Quality Metal":317398316,"High Quality Metal Ore":-1982036270,"High Velocity Arrow":-1023065463,"High Velocity Rocket":-1841918730,"Holosight":442289265,"Hoodie":1751045826,"Hunting Bow":1443579727,"Improvised Balaclava":-2012470695,"Incendiary 5.56 Rifle Ammo":605467368,"Incendiary Pistol Bullet":51984655,"Incendiary Rocket":1638322904,"Jack O Lantern Angry":1242482355,"Jack O Lantern Happy":-1824943010,"Jacket":-1163532624,"Jackhammer":1488979457,"L96 Rifle":-778367295,"LR-300 Assault Rifle":-1812555177,"Ladder Hatch":1948067030,"Large Furnace":-1992717673,"Large Medkit":254522515,"Large Planter Box":1581210395,"Large Rechargable Battery":553270375,"Large Solar Panel":2090395347,"Laser Detector":-798293154,"Leather":1381010055,"Locker":-110921842,"Longsword":-1469578201,"Low Grade Fuel":-946369541,"M249":-2069578888,"M39 Rifle":28201841,"M92 Pistol":-852563019,"MLRS Aiming Module":343045591,"MLRS Rocket":-1843426638,"MP5A4":1318558775,"Mace":-1966748496,"Machete":-1137865085,"Medical Syringe":1079279582,"Memory Cell":-746647361,"Metal Barricade":1655650836,"Metal Blade":1882709339,"Metal Chest Plate":1110385766,"Metal Facemask":-194953424,"Metal Fragments":69511070,"Metal Ore":-4031221,"Metal Pipe":95950017,"Metal Spring":-1021495308,"Metal Vertical embrasure":-1199897172,"Metal horizontal embrasure":-1199897169,"Mining Quarry":-1411620422,"Muzzle Boost":-1405508498,"Muzzle Brake":1478091698,"Nailgun":1953903201,"Netting":1516985844,"Night Vision Goggles":-1518883088,"OR Switch":-1286302544,"Pants":237239288,"Pick Axe":-1302129395,"Pistol Bullet":785728077,"Pressure Pad":-2049214035,"Pump Shotgun":795371088,"Pure Max Health Tea":1712261904,"Pure Ore Tea":1729374708,"Pure Wood Tea":-557539629,"Python Revolver":1373971859,"Red Keycard":-1880870149,"Reinforced Window Bars":671706427,"Repair Bench":803222026,"Research Table":-1861522751,"Revolver":649912614,"Rifle Body":176787552,"Riot Helmet":671063303,"Road Sign Jacket":-2002277461,"Road Sign Kilt":1850456855,"Road Signs":1199391518,"Roadsign Gloves":-699558439,"Rocket":-742865266,"Rocket Launcher":442886268,"Root Combiner":-458565393,"Rope":1414245522,"Rug":-1985799200,"Rug Bear Skin":-1104881824,"SAM Ammo":-384243979,"SAM Site":-1009359066,"SMG Body":1230323789,"Salvaged Axe":-262590403,"Salvaged Cleaver":-1978999529,"Salvaged Hammer":-1506397857,"Salvaged Icepick":-1780802565,"Salvaged Shelves":1950721418,"Salvaged Sword":1326180354,"Sandbag Barricade":-559599960,"Satchel Charge":-1878475007,"Scrap":-932201673,"Semi Automatic Body":573926264,"Semi-Automatic Pistol":818877484,"Semi-Automatic Rifle":-904863145,"Sewing Kit":1234880403,"Sheet Metal":-1994909036,"Shirt":-2025184684,"Shorts":-1695367501,"Shotgun Trap":352499047,"Silencer":-1850571427,"Simple Handmade Sight":-855748505,"Simple Light":-282113991,"Small Generator":1849887541,"Small Oil Refinery":-1293296287,"Small Planter Box":1903654061,"Small Rechargable Battery":-692338819,"Snow Jacket - Red":-48090175,"Spas-12 Shotgun":-41440462,"Splitter":-563624462,"Stone Barricade":15388698,"Stones":-2099697608,"Sulfur":-1581843485,"Sulfur Ore":-1157596551,"Supply Signal":1397052267,"Surgeon Scrubs":-1785231475,"Survey Charge":1975934948,"Switch":1951603367,"Table":593465182,"Tactical Gloves":-1108136649,"Tank Top":1608640313,"Targeting Computer":1523195708,"Tarp":2019042823,"Tech Trash":73681876,"Test Generator":-295829489,"Thompson":-1758372725,"Timed Explosive Charge":1248356124,"Timer":665332906,"Triangle Ladder Hatch":2041899972,"Water Barrel":-1863559151,"Water Bucket":1424075905,"Waterpipe Shotgun":-1367281941,"Weapon Flashlight":952603248,"Weapon Lasersight":-132516482,"Wetsuit":-1101924344,"Wind Turbine":-1819763926,"Wood":-151838493,"Wood Shutters":-1023374709,"Wooden Arrow":-1234735557,"Wooden Ladder":-316250604,"Work Bench Level 1":1524187186,"Work Bench Level 2":-41896755,"Work Bench Level 3":-1607980696,"XOR Switch":1293102274};
  var ITEMS_LC = null;
  function itemImg(name) {
    var n = String(name).trim();
    if (/^https?:\/\//.test(n)) return n;
    if (/^-?\d+$/.test(n)) return 'https://cdn.gamestores.app/img/games/rust/' + n + '.webp';
    var p = CAT && CAT.byName[n.toLowerCase()];
    if (p && p.img) return p.img;
    if (!ITEMS_LC) { ITEMS_LC = {}; Object.keys(ITEMS).forEach(function (k) { ITEMS_LC[k.toLowerCase()] = ITEMS[k]; }); }
    var id = ITEMS_LC[n.toLowerCase()];
    return id != null ? 'https://cdn.gamestores.app/img/games/rust/' + id + '.webp' : '';
  }
  var DLG = null;
  function dialog(title, html) {
    if (!DLG) {
      DLG = el('<dialog class="xr-dlg" aria-labelledby="xr-dlg-t"><div class="xr-dlg__head"><h3 class="xr-dlg__title" id="xr-dlg-t"></h3>' +
        '<button type="button" class="xr-dlg__x" aria-label="Закрыть">' + icon('x') + '</button></div><div class="xr-dlg__body"></div></dialog>');
      document.body.appendChild(DLG);
      DLG.querySelector('.xr-dlg__x').addEventListener('click', function () { DLG.close(); });
      DLG.addEventListener('click', function (e) { if (e.target === DLG) DLG.close(); });
      // Esc закрывает только наше окно, окно товара под ним остаётся
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && DLG.open) { e.stopImmediatePropagation(); e.preventDefault(); DLG.close(); }
      }, true);
    }
    DLG.querySelector('.xr-dlg__title').textContent = title;
    DLG.querySelector('.xr-dlg__body').innerHTML = html;
    if (DLG.showModal) { if (!DLG.open) DLG.showModal(); } else DLG.setAttribute('open', '');
  }
  function kitsHtml(kits) {
    return kits.map(function (k) {
      var j = 0;
      return '<div class="xr-kit"><div class="xr-kit__head"><span class="xr-kit__name">' + esc(k.name) + '</span>' +
        (k.every ? '<span class="xr-kit__every">' + esc(k.every) + '</span>' : '') + '</div><ul class="xr-kit__grid">' +
        k.items.map(function (it) {
          var src = itemImg(it[0]), label = /^https?:/.test(String(it[0])) ? '' : String(it[0]);
          return '<li class="xr-kit__item" style="--i:' + (j++) + '" title="' + esc(label) + '">' + (src ? '<img src="' + esc(src) + '" alt="' + esc(label) + '" loading="lazy">' : '<span class="xr-kit__noimg">' + esc(label) + '</span>') +
            '<span class="xr-kit__qty">×' + (num(it[1]) || it[1]) + '</span></li>';
        }).join('') + '</ul></div>';
    }).join('');
  }
  function moreHtml(rows) {
    return '<ul class="xr-more">' + rows.map(function (r) {
      if (r.length === 1 && /^https?:\/\/\S+\.(png|jpe?g|webp|gif)(\?\S*)?$/i.test(r[0])) return '</ul><img src="' + esc(r[0]) + '" alt=""><ul class="xr-more">';
      return '<li><span>' + esc(r[0]) + '</span>' + (r[1] ? '<b>' + esc(r.slice(1).join(' | ')) + '</b>' : '') + '</li>';
    }).join('') + '</ul>';
  }
  function perkVal(v) {
    var m = String(v).match(/^(.*?)\s+(#[0-9a-f]{6}|#[0-9a-f]{3})$/i);
    var c = m && ownColor(m[2]);
    return m ? '<span class="xr-perk__val' + (c ? ' is-own' : '') + (c && isDark(c) ? ' is-dark' : '') + '"' + (c ? ' style="color:' + c + '"' : '') + '>' + esc(m[1]) + '</span>' : '<span class="xr-perk__val">' + esc(v) + '</span>';
  }
  // у товара один сервер — выбор сервера в окне не показываем
  function oneServer() {
    var m = document.querySelector('[data-modalproductid]');
    if (!m || !CAT) return;
    var p = CAT.prod[m.getAttribute('data-modalproductid')];
    if (!p || (p.possibleServers || []).length > 1) return;
    m.querySelectorAll('.productModalFormRow').forEach(function (r) {
      if (r.querySelector('.Selector-module__dropDownWrapper') && !r.querySelector('input') && !r.hasAttribute('data-xr-hide')) r.setAttribute('data-xr-hide', '');
    });
  }
  function perksModal() {
    var m = document.querySelector('[data-modalproductid]');
    if (!m || !CAT) return;
    var id = m.getAttribute('data-modalproductid'), p = CAT.prod[id], meta = p && p.meta;
    var has = !!(meta && (meta.perks.length || meta.kits.length));
    var body = m.querySelector('.boxBody');
    if (!body) return;
    var mine = body.querySelector('.xr-phead');
    if (mine && m.getAttribute('data-xr-perks') === id) return;
    body.querySelectorAll('.xr-phead, .xr-perks-wrap').forEach(function (n) { n.remove(); });
    m.classList.toggle('xr-modal-perks', has);
    if (!has) { m.removeAttribute('data-xr-perks'); return; }
    m.setAttribute('data-xr-perks', id);
    var own = ownColor(meta.color), dark = own && isDark(own), c = own && !dark ? own : '#12e89a';
    var head = el('<div class="xr-phead"' + (own ? '' : ' data-xr-plain') + (dark ? ' data-xr-dark' : '') + ' style="--c:' + esc(c) + (dark ? ';--own:' + esc(own) : '') + (isLight(c) ? ';--ink:#0c1404' : '') + '">' +
      '<img class="xr-phead__img" src="' + esc(art(p.img) || XR.logo) + '" alt="">' +
      '<div class="xr-phead__info">' + (meta.level ? meter(meta.level) : '') +
      '<h2 class="xr-phead__title"' + (bareName(p).length > 9 ? ' data-long' : '') + '>' + esc(bareName(p)) + '</h2>' +
      '<div class="xr-phead__row">' + (meta.term ? '<span class="xr-chip">' + esc(meta.term) + '</span>' : '') +
      (meta.kits.length ? '<button type="button" class="xr-kits-btn" data-xr-liquid>' + icon('box') + 'Наборы (' + meta.kits.length + ')</button>' : '') + '</div></div></div>');
    body.insertBefore(head, body.firstChild);
    if (meta.perks.length) {
      var list = el('<section class="xr-perks-wrap"><h3 class="xr-perks__title">Что даёт <span>' + meta.perks.length + '</span></h3><ul class="xr-perks">' + meta.perks.map(function (r, i) {
        var right = r.more.length || /^подробнее$/i.test(r.val) ? '<button type="button" class="xr-perk__more" data-i="' + i + '">Подробнее</button>' : (r.val ? perkVal(r.val) : '');
        return '<li class="xr-perk" style="--i:' + i + '"><span class="xr-perk__txt"><span class="xr-perk__name">' + esc(r.name) + '</span>' + (r.note ? '<span class="xr-perk__note">' + esc(r.note) + '</span>' : '') + '</span>' + right + '</li>';
      }).join('') + '</ul></section>');
      head.parentNode.insertBefore(list, head.nextSibling);
      list.querySelectorAll('.xr-perk__more').forEach(function (b) {
        b.addEventListener('click', function () { var r = meta.perks[+b.getAttribute('data-i')]; dialog(r.name, r.more.length ? moreHtml(r.more) : '<p class="xr-empty">Подробности скоро появятся.</p>'); });
      });
    }
    var kb = head.querySelector('.xr-kits-btn');
    if (kb) kb.addEventListener('click', function () { dialog('Наборы: ' + bareName(p) + (meta.term ? ', ' + meta.term : ''), kitsHtml(meta.kits)); });
  }

  // ---------- живой фон: пыль, знак радиации, искры (canvas под страницей) ----------
  var RM = window.matchMedia('(prefers-reduced-motion: reduce)');
  var COARSE = window.matchMedia('(hover: none)');
  var FX = (function () {
    var cv, g, W = 0, H = 0, motes = [], sparks = [], P = { x: -1e4, y: -1e4 }, hot = null, raf = 0;
    var LIME = '18,232,154', BRASS = '240,194,90', MINT = '143,232,160';
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function mote(any) {
      var k = Math.random();
      return { x: rnd(0, W), y: any ? rnd(0, H) : H + 8, r: rnd(.6, 2.2), vx: rnd(-.07, .07), vy: -rnd(.05, .3), ph: rnd(0, 6.3), c: k < .14 ? BRASS : k < .3 ? MINT : LIME };
    }
    function size() {
      // холст не больше ~2 млн точек: на 4K и ретине пыль чуть мягче, зато каждый кадр в 2–4 раза дешевле
      W = window.innerWidth; H = window.innerHeight;
      var d = Math.min(window.devicePixelRatio || 1, 1.25, Math.sqrt(2.1e6 / Math.max(1, W * H)));
      cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
      var want = Math.round(Math.min(120, W * H / (COARSE.matches ? 22000 : 15000)));
      while (motes.length < want) motes.push(mote(true));
      motes.length = want;
      if (RM.matches) draw(0);
    }
    // огромный знак радиации водяным знаком: медленно вращается и уезжает вверх при прокрутке
    function trefoil(t) {
      var R = Math.max(W, H) * .3, x = W * .86, y = H * .32 - (window.scrollY || 0) * .12;
      if (y < -R * 1.2) return;
      g.save(); g.translate(x, y); g.rotate(t * .00004);
      g.strokeStyle = 'rgba(' + LIME + ',.06)'; g.fillStyle = 'rgba(' + LIME + ',.018)'; g.lineWidth = 1.5;
      for (var k = 0; k < 3; k++) {
        var a = (k * 120 - 120) * Math.PI / 180, b = a + Math.PI / 3;
        g.beginPath(); g.arc(0, 0, R, a, b); g.arc(0, 0, R * .3, b, a, true); g.closePath(); g.fill(); g.stroke();
      }
      g.beginPath(); g.arc(0, 0, R * .18, 0, 6.2832); g.fill(); g.stroke();
      g.setLineDash([2, 12]); g.beginPath(); g.arc(0, 0, R * 1.1, 0, 6.2832); g.stroke(); g.setLineDash([]);
      g.restore();
    }
    function emit() {
      if (!hot || !hot.el.isConnected || Math.random() > .55) return;
      var r = hot.el.getBoundingClientRect(), side = Math.random() * 4 | 0, x, y, nx = 0, ny = 0;
      if (side === 0) { x = rnd(r.left, r.right); y = r.top; ny = -1; }
      else if (side === 1) { x = r.right; y = rnd(r.top, r.bottom); nx = 1; }
      else if (side === 2) { x = rnd(r.left, r.right); y = r.bottom; ny = 1; }
      else { x = r.left; y = rnd(r.top, r.bottom); nx = -1; }
      var v = rnd(.8, 2.6);
      sparks.push({ x: x, y: y, vx: nx * v + rnd(-.6, .6), vy: ny * v + rnd(-.6, .6), l: 1, d: rnd(.015, .03), c: hot.c });
    }
    function draw(t) {
      g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      var near = P.x > -1e3;
      if (near) {
        var rg = g.createRadialGradient(P.x, P.y, 0, P.x, P.y, 220);
        rg.addColorStop(0, 'rgba(' + LIME + ',.07)'); rg.addColorStop(1, 'rgba(' + LIME + ',0)');
        g.fillStyle = rg; g.fillRect(P.x - 220, P.y - 220, 440, 440);
      }
      for (var i = 0; i < motes.length; i++) {
        var m = motes[i], dx = P.x - m.x, dy = P.y - m.y, d = near ? Math.sqrt(dx * dx + dy * dy) : 1e9, k = d < 170 ? 1 - d / 170 : 0;
        if (t) {
          m.ph += .025;
          // возле курсора пылинки встают на орбиты, как электроны вокруг ядра
          m.x += m.vx + (-dy * .011 + dx * .0025) * k; m.y += m.vy + (dx * .011 + dy * .0025) * k;
          if (m.y < -10 || m.x < -10 || m.x > W + 10) { motes[i] = mote(false); continue; }
        }
        var a = .2 + .3 * (.5 + .5 * Math.sin(m.ph)) + k * .6, r = m.r * (1 + k * .8);
        g.fillStyle = 'rgba(' + m.c + ',' + a.toFixed(3) + ')';
        g.beginPath(); g.arc(m.x, m.y, r, 0, 6.2832); g.fill();
        if (m.r > 1.6) { g.fillStyle = 'rgba(' + m.c + ',' + (a * .16).toFixed(3) + ')'; g.beginPath(); g.arc(m.x, m.y, r * 4, 0, 6.2832); g.fill(); }
      }
      // искры — следы частиц, как в камере Вильсона
      g.lineCap = 'round';
      for (var j = sparks.length - 1; j >= 0; j--) {
        var s = sparks[j];
        s.x += s.vx; s.y += s.vy; s.vx *= .965; s.vy *= .965; s.l -= s.d;
        if (s.l <= 0) { sparks.splice(j, 1); continue; }
        g.strokeStyle = 'rgba(' + s.c + ',' + (s.l * .9).toFixed(3) + ')'; g.lineWidth = 1.6 * s.l + .4;
        g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 4, s.y - s.vy * 4); g.stroke();
      }
      g.globalCompositeOperation = 'source-over';
    }
    // на телефоне и во время прокрутки рисуем каждый второй кадр (30 в секунду): прокрутке достаётся больше времени
    var odd = false, scrollAt = 0;
    window.addEventListener('scroll', function () { scrollAt = performance.now(); }, { passive: true });
    function loop(t) {
      raf = 0; if (document.hidden) return;
      odd = !odd;
      var busy = COARSE.matches || (t || 0) - scrollAt < 200;
      if (!busy || odd || (sparks.length && !COARSE.matches)) { emit(); draw(t || 1); }
      raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && !RM.matches && !document.hidden) raf = requestAnimationFrame(loop); }
    return {
      init: function () {
        if (cv && cv.isConnected) return;
        cv = document.createElement('canvas'); cv.className = 'xr-fx'; cv.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(cv, document.body.firstChild); g = cv.getContext('2d');
        if (!g) return;
        size(); window.addEventListener('resize', size);
        // мышь — пылинки кружат у курсора; палец — пока держишь его на экране
        var at = function (e) { P.x = e.clientX; P.y = e.clientY; };
        window.addEventListener('pointermove', at, { passive: true });
        window.addEventListener('pointerdown', at, { passive: true });
        var off = function (e) { if (e.pointerType === 'touch') { P.x = P.y = -1e4; } };
        window.addEventListener('pointerup', off); window.addEventListener('pointercancel', off);
        document.addEventListener('pointerout', function (e) { if (!e.relatedTarget) { P.x = P.y = -1e4; } });
        document.addEventListener('visibilitychange', start);
        if (RM.addEventListener) RM.addEventListener('change', function () { if (RM.matches) draw(0); else start(); });
        if (RM.matches) draw(0); else start();
      },
      hot: function (node, color) { hot = node ? { el: node, c: color } : null; },
      burst: function (x, y, color, n) {
        if (RM.matches || !g) return;
        for (var i = 0; i < n; i++) { var a = rnd(0, 6.2832), v = rnd(2, 10); sparks.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, d: rnd(.012, .024), c: color }); }
        start();
      }
    };
  })();
  function rgb(hex) {
    var h = String(hex || '').replace('#', ''); if (h.length === 3) h = h.replace(/./g, '$&$&');
    return /^[0-9a-f]{6}$/i.test(h) ? [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }).join(',') : '18,232,154';
  }

  // ---------- курсор: наклон и блик привилегий, заливка соцсетей ----------
  var FINE = window.matchMedia('(hover: hover) and (pointer: fine)');
  var tiltCard = null, hotNode = null;
  function untilt(c) { if (!c) return; c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); c.removeAttribute('data-xr-tilt'); }
  function pointer(e) {
    if (e.pointerType === 'touch' || !FINE.matches) return;
    var t = e.target && e.target.closest ? e.target : null;
    var card = t && t.closest('.Product-module__wrapper[data-xr-kind="priv"]'), soc = t && t.closest('.xr-soc__a');
    if (card !== tiltCard) { untilt(tiltCard); tiltCard = card; }
    var node = card || soc || null;
    if (node !== hotNode) {
      hotNode = node;
      FX.hot(node, node ? rgb(card ? card.style.getPropertyValue('--c') : { ds: '#5865f2', vk: '#0077ff', tg: '#2aabee' }[soc.getAttribute('data-net')]) : null);
    }
    if (card) {
      var r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      if (!RM.matches) {
        card.style.setProperty('--rx', ((px - .5) * 10).toFixed(2) + 'deg'); card.style.setProperty('--ry', ((.5 - py) * 8).toFixed(2) + 'deg');
        if (!card.hasAttribute('data-xr-tilt')) card.setAttribute('data-xr-tilt', '');
      }
    }
    if (soc) { var q = soc.getBoundingClientRect(); soc.style.setProperty('--mx', (e.clientX - q.left) + 'px'); soc.style.setProperty('--my', (e.clientY - q.top) + 'px'); }
  }
  // после «Купить» от кнопки разлетается сноп искр
  function wave(x, y) {
    if (RM.matches) return;
    FX.burst(x, y, '18,232,154', 70);
  }
  function press(e) {
    var t = e.target && e.target.closest ? e.target : null;
    var buy = t && t.closest('.ModalLayout-module__modal .Button-module__accent');
    var main = buy && !(buy.previousElementSibling && buy.previousElementSibling.classList.contains('Button-module__accent'));
    if (main) wave(e.clientX, e.clientY);
    if (!t || FINE.matches) return;
    // телефон: короткая отдача на кнопки
    if ((main || t.closest('.xr-copy')) && navigator.vibrate) { try { navigator.vibrate(10); } catch (x) {} }
    // касание карточки или соцсети: вспышка из точки касания, рентген, искры
    var card = t.closest('.Product-module__wrapper'), soc = t.closest('.xr-soc__a'), node = card || soc;
    if (node) {
      var q = node.getBoundingClientRect();
      node.style.setProperty('--tx', (e.clientX - q.left) + 'px'); node.style.setProperty('--ty', (e.clientY - q.top) + 'px');
      if (soc) { node.style.setProperty('--mx', (e.clientX - q.left) + 'px'); node.style.setProperty('--my', (e.clientY - q.top) + 'px'); }
      node.removeAttribute('data-xr-tap'); void node.offsetWidth; node.setAttribute('data-xr-tap', '');
      clearTimeout(node.__xrt); node.__xrt = setTimeout(function () { node.removeAttribute('data-xr-tap'); }, 900);
      FX.burst(e.clientX, e.clientY, card ? rgb(card.style.getPropertyValue('--c')) : rgb({ ds: '#5865f2', vk: '#0077ff', tg: '#2aabee' }[soc.getAttribute('data-net')]), 16);
    }
    // категория, на которую нажали, выезжает в центр ленты
    var cat = t.closest('.Categories-module__category');
    if (cat && cat.scrollIntoView) setTimeout(function () { cat.scrollIntoView({ block: 'nearest', inline: 'center', behavior: RM.matches ? 'auto' : 'smooth' }); }, 60);
  }
  // прокрутка: шапка становится плотнее
  var scT = 0;
  function onScroll() {
    if (scT) return;
    scT = requestAnimationFrame(function () {
      scT = 0;
      var y = window.scrollY || 0, r = document.documentElement;
      if ((y > 8) !== r.hasAttribute('data-xr-scrolled')) { if (y > 8) r.setAttribute('data-xr-scrolled', ''); else r.removeAttribute('data-xr-scrolled'); }
    });
  }

  // ---------- разделы «Статистика» и «Баны» ----------
  // Шаблон про них не знает: живут на главной по адресу /#stats и /#bans, витрина прячется, на её месте наш раздел.
  // Шаблон при загрузке переписывает адрес и срезает #stats — запоминаем, с чем открыли, и возвращаем
  var BOOT = { hash: location.hash, t: Date.now() };
  var PER = 25; // строк на странице
  var PG = { stats: { q: '', sort: 'kills', page: 1 }, bans: { q: '', only: 'all', page: 1 }, data: {}, busy: {} };
  var STAT_COLS = [['kills', 'Убийства'], ['deaths', 'Смерти'], ['kd', 'K/D'], ['farm', 'Добыто'], ['hours', 'В игре']];
  var STAT_SORTS = [['kills', 'Убийства'], ['kd', 'K/D'], ['farm', 'Добыча'], ['hours', 'Время']];
  var MON3 = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
  function pageNow() {
    var m = /^#(stats|bans)$/.exec(location.hash);
    return m && XR.pages[m[1]] && document.querySelector('.Index-module__wrapper') ? m[1] : '';
  }
  function fmtN(n) { return Math.round(n).toLocaleString('ru-RU').replace(/\s/g, ' '); }
  function two(v) { return (v < 10 ? '0' : '') + v; }
  // время у плагинов по Москве: '2026-11-03 18:20'
  function parseMsk(s) {
    var a = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)/);
    return a ? new Date(Date.UTC(+a[1], +a[2] - 1, +a[3], +a[4] - 3, +a[5])) : null;
  }
  function mskIso(ms) { var m = new Date(ms + 3 * 3600e3); return m.getUTCFullYear() + '-' + two(m.getUTCMonth() + 1) + '-' + two(m.getUTCDate()) + ' ' + two(m.getUTCHours()) + ':' + two(m.getUTCMinutes()); }
  function shortDate(d) { var m = new Date(d.getTime() + 3 * 3600e3); return m.getUTCDate() + ' ' + MON3[m.getUTCMonth()] + ', ' + two(m.getUTCHours()) + ':' + two(m.getUTCMinutes()); }

  // пример данных, пока плагин статистики не подключён: числа одни и те же при каждом открытии
  function demoData(k) {
    var seed = 7, rnd = function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    var sid = function () { var t = '7656119'; for (var i = 0; i < 10; i++) t += Math.floor(rnd() * 10); return t; };
    var nicks = ['NightRaider', 'Шрам', 'dimon_krsk', 'ZERG', 'Kasper', 'tor4ok', 'Sanya_Rock', 'Hazard', 'm1ner', 'Volk',
      'Rekt', 'Lizzy', 'oldman', 'Карась', 'Gorilla', 'RaidBoss', 'Tolyan', 'PvPshnik', 'Kirpich', 'ghostik',
      'Ferrum', 'nomad', 'Белый', 'Junkyard', 'Медведь', 'Fox', 'Bandit', 'krot', 'Сварщик', 'Viper',
      'Mamont', 'roof_camper', 'Ezh', 'Barsik', 'Salo', 'HeliHunter', 'Grom', 'Тихий', 'Scrapper', 'Lynx'];
    if (k === 'stats') return nicks.map(function (n) {
      var hours = 4 + Math.floor(Math.pow(rnd(), 1.6) * 260), skill = .3 + rnd() * 2.6;
      var deaths = 2 + Math.floor(hours * (.5 + rnd() * 1.4)), kills = Math.floor(deaths * skill * (.6 + rnd() * .8));
      return { name: n, steamid: sid(), kills: kills, deaths: deaths, hours: hours, farm: Math.floor(hours * (600 + rnd() * 2600)) };
    });
    var reasons = ['Читы: аимбот', 'Макросы на отдачу', 'Тим больше лимита', 'Обход бана', 'Багоюз: текстуры', 'Оскорбления администрации'];
    var lens = [0, 30, 7, 0, 14, 3], now = Date.now();
    return reasons.map(function (r, i) {
      var at = now - (i * 26 + 3) * 3600e3;
      return { name: nicks[(i * 7 + 3) % nicks.length], steamid: sid(), reason: r, at: mskIso(at), until: lens[i] ? mskIso(at + lens[i] * 864e5) : '' };
    });
  }
  // баны из RustApp Web API (court.rustapp.io, публичный ключ, только чтение), до 20 страниц
  function rustappBans(key) {
    var out = [];
    var page = function (n) {
      return fetch('https://court.rustapp.io/public/simplified-bans?sort_by=created&exclude_stale=false&page=' + n, { headers: { 'x-public-api-key': key } })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
          var res = j.results || [];
          res.forEach(function (b) {
            var end = b.unban_time || b.expired_at || 0;
            out.push({ name: (b.player && b.player.steam_name) || b.steam_id, steamid: b.steam_id, avatar: b.player && b.player.steam_avatar, reason: b.reason || '',
              at: b.created_at ? mskIso(b.created_at) : '', until: end ? mskIso(end) : (b.computed_is_active === false ? mskIso(b.created_at || Date.now()) : '') });
          });
          return res.length && res.length >= (j.limit || res.length) && n < 19 ? page(n + 1) : out;
        });
    };
    return page(0);
  }
  function loadPage(k) {
    if (PG.data[k] || PG.busy[k]) return;
    var P = XR.pages[k];
    if (!P.url && !P.rustapp) { PG.data[k] = { rows: demoData(k), demo: true }; return; }
    PG.busy[k] = true;
    (P.rustapp ? rustappBans(P.rustapp) : fetch(P.url).then(function (r) { if (!r.ok) throw 0; return r.json(); })).then(function (j) {
      PG.data[k] = { rows: Array.isArray(j) ? j : (j.rows || j.items || []) };
    }).catch(function () { PG.data[k] = { rows: [], error: true }; }).then(function () {
      PG.busy[k] = false;
      var b = document.querySelector('.xr-page[data-page="' + k + '"]');
      if (b) renderPage(k, b);
      if (PROF.sid) renderProfile();
    });
  }
  function buildPage(k) {
    var P = XR.pages[k], st = PG[k];
    var opts = k === 'stats' ? STAT_SORTS : [['all', 'Все'], ['active', 'Действуют'], ['over', 'Истекли']], cur = k === 'stats' ? st.sort : st.only;
    var box = el('<section class="xr-page" data-page="' + k + '" aria-labelledby="xr-page-h">' +
      '<div class="xr-page__head"><h1 class="xr-page__title" id="xr-page-h">' + icon(k === 'stats' ? 'chart' : 'ban') + esc(P.title) + '</h1><p class="xr-page__sub"></p></div>' +
      '<div class="xr-page__tools"><label class="xr-page__search">' + icon('search') + '<span class="xr-sr">Поиск</span>' +
        '<input type="search" autocomplete="off" spellcheck="false" placeholder="Ник или SteamID"></label>' +
        '<fieldset class="xr-seg"><legend class="xr-sr">' + (k === 'stats' ? 'Сортировка' : 'Какие баны показать') + '</legend>' + opts.map(function (o) {
          return '<label><input type="radio" name="xr-seg-' + k + '" value="' + o[0] + '"' + (cur === o[0] ? ' checked' : '') + '><span>' + o[1] + '</span></label>';
        }).join('') + '</fieldset></div>' +
      '<p class="xr-page__note" hidden></p><div class="xr-page__body"></div>' +
      '<nav class="xr-pager" aria-label="Страницы" hidden></nav></section>');
    var q = box.querySelector('input[type="search"]'), qt = 0;
    q.value = st.q;
    q.addEventListener('input', function () { clearTimeout(qt); qt = setTimeout(function () { st.q = q.value.trim(); st.page = 1; renderPage(k, box); }, 120); });
    box.querySelectorAll('.xr-seg input').forEach(function (r) {
      r.addEventListener('change', function () { if (k === 'stats') st.sort = r.value; else st.only = r.value; st.page = 1; renderPage(k, box); });
    });
    // страницы: листаем и поднимаемся к началу таблицы
    box.querySelector('.xr-pager').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-p]');
      if (!b || b.disabled) return;
      st.page = +b.getAttribute('data-p'); renderPage(k, box);
      var top = box.getBoundingClientRect().top + window.scrollY - 90;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: RM.matches ? 'auto' : 'smooth' });
    });
    // нажали на игрока — окно профиля
    box.querySelector('.xr-page__body').addEventListener('click', function (e) {
      var tr = e.target.closest('tr[data-sid]');
      if (tr) openProfile(tr.getAttribute('data-sid'));
    });
    box.querySelector('.xr-page__body').addEventListener('keydown', function (e) {
      var tr = e.target.closest('tr[data-sid]');
      if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openProfile(tr.getAttribute('data-sid')); }
    });
    return box;
  }
  function normStats(D) {
    if (D.norm) return D.norm;
    return (D.norm = D.rows.map(function (r) {
      var o = { name: String(r.name || '—'), steamid: String(r.steamid || ''), avatar: r.avatar || '', kills: +r.kills || 0, deaths: +r.deaths || 0, hours: +r.hours || 0, farm: +r.farm || 0 };
      o.kd = o.deaths ? o.kills / o.deaths : o.kills; return o;
    }));
  }
  function normBans(D) {
    if (D.norm) return D.norm;
    var now = Date.now();
    return (D.norm = D.rows.map(function (r) {
      var at = parseMsk(r.at), un = r.until ? parseMsk(r.until) : null;
      return { name: String(r.name || '—'), steamid: String(r.steamid || ''), avatar: r.avatar || '', reason: String(r.reason || ''), at: at, until: un, active: !un || un.getTime() > now };
    }).sort(function (a, b) { return (b.at ? b.at.getTime() : 0) - (a.at ? a.at.getTime() : 0); }));
  }
  function banTerm(r) { return !r.until ? 'Навсегда' : (r.active ? 'до ' : 'истёк ') + shortDate(r.until); }
  // номера страниц: первая, последняя, текущая и соседние, между ними «…»
  function pagerHtml(page, pages) {
    if (pages < 2) return '';
    var nums = [], add = function (n) { if (n >= 1 && n <= pages && nums.indexOf(n) < 0) nums.push(n); };
    add(1); add(page - 1); add(page); add(page + 1); add(pages);
    if (page <= 3) add(2), add(3), add(4);
    if (page >= pages - 2) add(pages - 1), add(pages - 2), add(pages - 3);
    nums.sort(function (a, b) { return a - b; });
    var h = '<button type="button" class="xr-pager__arr" data-p="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + ' aria-label="Предыдущая страница">' + icon('chevL') + '</button>';
    nums.forEach(function (n, i) {
      if (i && n - nums[i - 1] > 1) h += '<span class="xr-pager__gap" aria-hidden="true">…</span>';
      h += '<button type="button" class="xr-pager__n" data-p="' + n + '"' + (n === page ? ' aria-current="page"' : '') + ' aria-label="Страница ' + n + '">' + n + '</button>';
    });
    return h + '<button type="button" class="xr-pager__arr" data-p="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + ' aria-label="Следующая страница">' + icon('chevR') + '</button>';
  }
  function renderPage(k, box) {
    var D = PG.data[k], st = PG[k], body = box.querySelector('.xr-page__body');
    var sub = box.querySelector('.xr-page__sub'), more = box.querySelector('.xr-pager'), note = box.querySelector('.xr-page__note');
    if (!D) { body.innerHTML = '<p class="xr-page__empty">Загружаем…</p>'; more.hidden = true; return; }
    note.hidden = !D.demo;
    note.textContent = D.demo ? 'Здесь пример данных. Таблица заполнится с сервера, когда подключим плагин статистики.' : '';
    if (D.error) { body.innerHTML = '<p class="xr-page__empty">Не получилось загрузить данные. Обнови страницу через минуту.</p>'; more.hidden = true; sub.textContent = ''; return; }
    var q = st.q.toLowerCase(), hit = function (r) { return !q || r.name.toLowerCase().indexOf(q) > -1 || r.steamid.indexOf(q) > -1; };
    var who = function (r, rank) {
      return '<td class="xr-t-name">' + (rank ? '<span class="xr-t-rank">' + rank + '</span>' : '') +
        (r.avatar ? '<img class="xr-t-ava" src="' + esc(r.avatar) + '" alt="" loading="lazy">' : '') +
        '<span class="xr-t-who"><b>' + esc(r.name) + '</b><span>' + esc(r.steamid) + '</span></span></td>';
    };
    var tr = function (r, cls) { return '<tr data-sid="' + esc(r.steamid) + '" tabindex="0" aria-label="Профиль игрока ' + esc(r.name) + '"' + (cls || '') + '>'; };
    var html, list, from = function () { return (st.page - 1) * PER; };
    if (k === 'stats') {
      var all = normStats(D).slice().sort(function (a, b) { return b[st.sort] - a[st.sort] || b.kills - a.kills; });
      all.forEach(function (r, i) { r.rank = i + 1; });
      sub.textContent = all.length + ' ' + plural(all.length, 'игрок', 'игрока', 'игроков') + ' за текущий вайп';
      list = all.filter(hit);
      st.page = Math.max(1, Math.min(st.page, Math.ceil(list.length / PER) || 1));
      var cell = function (c, r) {
        var v = c[0] === 'kd' ? r.kd.toFixed(2).replace('.', ',') : c[0] === 'hours' ? fmtN(r.hours) + ' ч' : fmtN(r[c[0]]);
        return '<td class="xr-t-num' + (c[0] === st.sort ? ' is-on' : '') + '" data-label="' + c[1] + '">' + v + '</td>';
      };
      html = '<table class="xr-table xr-table--stats"><thead><tr><th scope="col">Игрок</th>' + STAT_COLS.map(function (c) {
          return '<th scope="col" class="xr-t-num' + (c[0] === st.sort ? ' is-on" aria-sort="descending' : '') + '">' + c[1] + '</th>';
        }).join('') + '</tr></thead><tbody>' + list.slice(from(), from() + PER).map(function (r) {
          return tr(r, r.rank <= 3 ? ' class="is-top" data-rank="' + r.rank + '"' : '') + who(r, r.rank) + STAT_COLS.map(function (c) { return cell(c, r); }).join('') + '</tr>';
        }).join('') + '</tbody></table>';
    } else {
      var rows = normBans(D);
      var act = rows.filter(function (r) { return r.active; }).length;
      sub.textContent = 'Действуют ' + act + ' из ' + rows.length;
      list = rows.filter(function (r) { return hit(r) && (st.only === 'all' || (st.only === 'active') === r.active); });
      st.page = Math.max(1, Math.min(st.page, Math.ceil(list.length / PER) || 1));
      html = '<table class="xr-table xr-table--bans"><thead><tr><th scope="col">Игрок</th><th scope="col">Причина</th><th scope="col">Срок</th><th scope="col">Выдан</th></tr></thead><tbody>' +
        list.slice(from(), from() + PER).map(function (r) {
          var term = banTerm(r);
          return tr(r, r.active ? '' : ' class="is-over"') + who(r) +
            '<td class="xr-t-reason">' + esc(r.reason || '—') + '</td>' +
            '<td class="xr-t-term' + (r.until ? '' : ' is-perm') + '"><span>' + term + '</span></td>' +
            '<td class="xr-t-at" data-label="Выдан">' + (r.at ? shortDate(r.at) : '—') + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    body.innerHTML = list.length ? html : '<p class="xr-page__empty">' + (st.q ? 'Никого не нашли по запросу «' + esc(st.q) + '».' : 'Пока пусто.') + '</p>';
    var pages = Math.ceil(list.length / PER);
    more.innerHTML = pagerHtml(st.page, pages);
    more.hidden = pages < 2;
  }

  // ---------- профиль игрока: окно поверх раздела ----------
  var PROF = { sid: '', dlg: null };
  function openProfile(sid) {
    if (!sid) return;
    PROF.sid = sid;
    if (!PROF.dlg) {
      PROF.dlg = el('<dialog class="xr-prof" aria-labelledby="xr-prof-h"><div class="xr-prof__in"></div></dialog>');
      document.body.appendChild(PROF.dlg);
      PROF.dlg.addEventListener('close', function () { PROF.sid = ''; document.documentElement.classList.remove('xr-prof-on'); });
      // клик по затемнению вокруг окна закрывает
      PROF.dlg.addEventListener('click', function (e) {
        if (e.target === PROF.dlg) PROF.dlg.close();
        if (e.target.closest('[data-xr-close]')) PROF.dlg.close();
        var c = e.target.closest('.xr-prof__sid');
        if (c) copy(PROF.sid, function () {
          c.setAttribute('data-state', 'copied'); c.querySelector('.xr-i').outerHTML = icon('check');
          setTimeout(function () { c.removeAttribute('data-state'); var i = c.querySelector('.xr-i'); if (i) i.outerHTML = icon('copy'); }, 1600);
        }, function () { toast('SteamID: ' + PROF.sid); });
      });
    }
    // баны нужны и на странице статистики: подгружаем, окно обновится само
    if (XR.pages.bans) loadPage('bans');
    renderProfile();
    if (!PROF.dlg.open) { document.documentElement.classList.add('xr-prof-on'); PROF.dlg.showModal(); }
  }
  function renderProfile() {
    var sid = PROF.sid, D = PROF.dlg && PROF.dlg.querySelector('.xr-prof__in');
    if (!sid || !D) return;
    var SD = PG.data.stats, BD = PG.data.bans;
    var stats = SD && !SD.error ? normStats(SD) : [], bans = BD && !BD.error ? normBans(BD) : [];
    var st = null, sorted = stats.slice().sort(function (a, b) { return b.kills - a.kills; });
    sorted.some(function (r, i) { if (r.steamid === sid) { st = r; st.place = i + 1; return true; } });
    var my = bans.filter(function (r) { return r.steamid === sid; });
    var base = st || my[0] || { name: sid, steamid: sid };
    var ava = base.avatar || (my[0] && my[0].avatar) || '';
    var act = my.filter(function (r) { return r.active; }).length;
    var status = !BD ? '' : act ? '<span class="xr-prof__st is-ban">' + icon('ban') + 'Забанен</span>' : '<span class="xr-prof__st is-ok">' + icon('check') + 'Банов нет</span>';
    if (BD && !act && my.length) status = '<span class="xr-prof__st is-was">' + icon('ban') + 'Баны истекли</span>';
    var h = '<header class="xr-prof__head">' +
        (ava ? '<img class="xr-prof__ava" src="' + esc(ava) + '" alt="">' : '<span class="xr-prof__ava xr-prof__ava--l" aria-hidden="true">' + esc((base.name || '?').charAt(0).toUpperCase()) + '</span>') +
        '<div class="xr-prof__id"><h2 class="xr-prof__name" id="xr-prof-h">' + esc(base.name) + '</h2>' +
        '<button type="button" class="xr-prof__sid" aria-label="Скопировать SteamID">' + esc(sid) + icon('copy') + '</button>' + status + '</div>' +
        '<button type="button" class="xr-prof__x" data-xr-close aria-label="Закрыть">' + icon('x') + '</button></header>';
    if (st) {
      var tiles = [['Место', '#' + st.place], ['Убийства', fmtN(st.kills)], ['Смерти', fmtN(st.deaths)], ['K/D', st.kd.toFixed(2).replace('.', ',')], ['Добыто', fmtN(st.farm)], ['В игре', fmtN(st.hours) + ' ч']];
      h += '<section class="xr-prof__sec"><h3 class="xr-prof__h">Статистика за вайп' + (SD.demo ? ' <small>пример данных</small>' : '') + '</h3><ul class="xr-prof__tiles">' +
        tiles.map(function (t) { return '<li><span>' + t[0] + '</span><b>' + t[1] + '</b></li>'; }).join('') + '</ul></section>';
    }
    if (XR.pages.bans) {
      h += '<section class="xr-prof__sec"><h3 class="xr-prof__h">Баны' + (my.length ? ' <small>' + my.length + '</small>' : '') + '</h3>';
      if (!BD) h += '<p class="xr-prof__empty">Загружаем…</p>';
      else if (BD.error) h += '<p class="xr-prof__empty">Не получилось загрузить баны.</p>';
      else if (!my.length) h += '<p class="xr-prof__empty">У игрока нет банов на сервере.</p>';
      else h += '<ul class="xr-prof__bans">' + my.map(function (r) {
        return '<li class="' + (r.active ? 'is-on' : 'is-over') + '"><b>' + esc(r.reason || 'Причина не указана') + '</b>' +
          '<span>' + banTerm(r) + (r.at ? ' · выдан ' + shortDate(r.at) : '') + '</span></li>';
      }).join('') + '</ul>';
      h += '</section>';
    }
    h += '<footer class="xr-prof__foot"><a class="xr-prof__steam" data-xr-liquid href="https://steamcommunity.com/profiles/' + encodeURIComponent(sid) + '" target="_blank" rel="noopener noreferrer">' +
      'Открыть профиль Steam' + icon('ext') + '</a><button type="button" class="xr-prof__close" data-xr-close>Закрыть</button></footer>';
    D.innerHTML = h;
  }
  function route() {
    var wrap = document.querySelector('.Index-module__wrapper');
    // шаблон срезал #stats при загрузке — возвращаем
    if (BOOT.hash && !location.hash && wrap && Date.now() - BOOT.t < 10000 && /^#(stats|bans)$/.test(BOOT.hash)) {
      history.replaceState(history.state, '', location.pathname + location.search + BOOT.hash); BOOT.hash = '';
      if (!route.boot) { route.boot = 1; setTimeout(function () { window.scrollTo(0, 0); }, 600); }
    }
    var k = pageNow(), root = document.documentElement, box = wrap && wrap.querySelector(':scope > .xr-page');
    if (!!k !== root.classList.contains('xr-page-on')) root.classList.toggle('xr-page-on', !!k);
    if (!k) {
      if (box) box.remove();
      if (PG.title0 && / — BOLOTO RUST$/.test(document.title)) document.title = PG.title0;
      return;
    }
    if (!box || box.getAttribute('data-page') !== k) {
      if (box) box.remove();
      box = buildPage(k); wrap.appendChild(box); loadPage(k); renderPage(k, box);
    }
    var t = XR.pages[k].title + ' — BOLOTO RUST';
    if (document.title !== t) { if (!/ — BOLOTO RUST$/.test(document.title)) PG.title0 = document.title; document.title = t; }
  }
  // переход по своему пункту меню: на главной меняем только адрес после #, с других страниц уходим на главную
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-xr-tab]');
    if (!a || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var close = document.querySelector('.PlayerMenuMobile-module__menu .PlayerMenuMobile-module__header button');
    if (close && close.offsetParent) close.click();
    if (!document.querySelector('.Index-module__wrapper')) return;
    e.preventDefault();
    var k = a.getAttribute('data-xr-tab');
    if (location.hash !== '#' + k) history.pushState(history.state, '', location.pathname + location.search + '#' + k);
    apply(); window.scrollTo({ top: 0, behavior: RM.matches ? 'auto' : 'smooth' });
  }, true);
  window.addEventListener('hashchange', function () { BOOT.hash = ''; apply(); });
  window.addEventListener('popstate', function () { setTimeout(apply, 0); });

  function apply() {
    FX.init();
    if (IO && !document.documentElement.classList.contains('xr-io')) document.documentElement.classList.add('xr-io');
    mark();
    setVars();
    hero();
    sides();
    nav();
    route();
    support();
    loadCatalog();
    swapArt();
    prices();
    cards();
    cats();
    perksModal();
    oneServer();
  }

  // шаблон на React перерисовывает блоки: следим и возвращаем свои
  var queued = false;
  function later() { if (queued) return; queued = true; setTimeout(function () { queued = false; apply(); }, 30); }
  new MutationObserver(later).observe(document.body, { childList: true, subtree: true, characterData: true });
  document.addEventListener('click', later, true);
  document.addEventListener('pointermove', pointer, { passive: true });
  document.addEventListener('pointerdown', press, true);
  window.addEventListener('scroll', onScroll, { passive: true });
  if (MOB.addEventListener) MOB.addEventListener('change', hero);
  apply();
})();
