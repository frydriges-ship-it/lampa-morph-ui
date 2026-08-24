(function () {
    'use strict';

    var PLUGIN_ID = 'morph_ui';
    var VERSION = '0.3.0-stylepacks';
    var STYLE_ID = 'morph-ui-style';
    var HERO_ID = 'morph-ui-hero';

    if (window.__morph_ui_lg_safe_loaded) return;
    window.__morph_ui_lg_safe_loaded = true;

    /* closest() polyfill for old webOS Chromium */
    if (window.Element && !Element.prototype.closest) {
        Element.prototype.closest = function (selector) {
            var el = this;
            while (el && el.nodeType === 1) {
                var matches = el.matches || el.msMatchesSelector || el.webkitMatchesSelector;
                if (matches && matches.call(el, selector)) return el;
                el = el.parentElement || el.parentNode;
            }
            return null;
        };
    }

    var state = {
        observer: null,
        timer: null,
        hero: null,
        lastCard: null
    };

    function log(msg) {
        try {
            console.log('[Morph UI ' + VERSION + '] ' + msg);
        } catch (e) {}
    }

    function removeNode(node) {
        if (node && node.parentNode) node.parentNode.removeChild(node);
    }

    function ready(fn) {
        if (window.Lampa && Lampa.Storage) {
            fn();
            return;
        }

        var count = 0;
        var timer = setInterval(function () {
            count++;
            if (window.Lampa && Lampa.Storage) {
                clearInterval(timer);
                fn();
            } else if (count > 100) {
                clearInterval(timer);
                log('Lampa API not found');
            }
        }, 200);
    }

    function get(name, fallback) {
        try {
            var value = Lampa.Storage.get(name, fallback);
            if (typeof value === 'undefined' || value === null) return fallback;
            return value;
        } catch (e) {
            return fallback;
        }
    }

    function set(name, value) {
        try {
            Lampa.Storage.set(name, value);
        } catch (e) {}
    }

    function yes(value) {
        return value === true || value === 'true' || value === 1 || value === '1';
    }

    function addClass(el, cls) {
        if (el && el.classList && cls) el.classList.add(cls);
    }

    function removeClass(el, cls) {
        if (el && el.classList && cls) el.classList.remove(cls);
    }

    function injectStyle() {
        var old = document.getElementById(STYLE_ID);
        if (old) removeNode(old);

        /* ES5 string concatenation only. No template literals, :has(), color-mix(), etc. */
        var css = [
            'body.morph-ui{',
            '--m-accent:#8fe7ff;',
            '--m-bg:#090b0f;',
            '--m-radius:.72em;',
            '--m-focus-scale:1.055;',
            '--m-hero-h:62vh;',
            '--m-content-top:38vh;',
            'background:#090b0f!important;',
            '}',

            'body.morph-ui,body.morph-ui #app,body.morph-ui .app{background:#090b0f!important;}',

            '#morph-ui-hero{',
            'position:fixed;z-index:0;left:0;top:0;width:100%;height:var(--m-hero-h);',
            'overflow:hidden;pointer-events:none;opacity:0;background:#090b0f;',
            'transition:opacity .28s ease;',
            '}',

            'body.morph-ui.morph-hero-active #morph-ui-hero{opacity:1;}',

            '#morph-ui-hero .morph-hero-image{',
            'position:absolute;left:-2%;top:-2%;width:104%;height:104%;',
            'background-position:center 24%;background-repeat:no-repeat;background-size:cover;',
            'opacity:1;transform:scale(1.02);',
            '}',

            '#morph-ui-hero .morph-hero-shade{',
            'position:absolute;left:0;top:0;right:0;bottom:0;',
            'background:linear-gradient(90deg,rgba(7,9,13,.95) 0%,rgba(7,9,13,.70) 30%,rgba(7,9,13,.15) 75%),',
            'linear-gradient(0deg,#090b0f 0%,rgba(9,11,15,.90) 8%,rgba(9,11,15,.15) 45%,rgba(9,11,15,0) 70%);',
            '}',

            '#morph-ui-hero .morph-hero-info{',
            'position:absolute;left:7em;bottom:9vh;width:48%;color:#fff;',
            'text-shadow:0 .15em .8em rgba(0,0,0,.45);',
            '}',

            '#morph-ui-hero .morph-hero-label{',
            'color:var(--m-accent);font-size:.85em;font-weight:bold;',
            'letter-spacing:.16em;text-transform:uppercase;margin-bottom:.7em;',
            '}',

            '#morph-ui-hero .morph-hero-title{',
            'font-size:3em;font-weight:bold;line-height:1.02;max-height:2.1em;overflow:hidden;',
            '}',

            '#morph-ui-hero .morph-hero-meta{',
            'margin-top:.9em;color:rgba(255,255,255,.72);font-size:1em;',
            '}',

            'body.morph-ui.morph-browse-page.morph-hero-active .activity__body{padding-top:var(--m-content-top);}',
            'body.morph-ui.morph-detail-page .activity__body{padding-top:0!important;}',
            'body.morph-ui.morph-overlay-open .menu{opacity:0!important;visibility:hidden!important;pointer-events:none!important;}',
            'body.morph-ui.morph-overlay-open #morph-ui-hero{opacity:0!important;}',
            'body.morph-ui.morph-overlay-open .activity__body{padding-top:0!important;}',

            '/* Native LAMPA settings/modal protection */',
            'body.morph-ui.settings--open #morph-ui-hero{opacity:0!important;visibility:hidden!important;}',
            'body.morph-ui.settings--open .activity__body{padding-top:0!important;}',
            'body.morph-ui.settings--open .settings{z-index:80!important;}',
            'body.morph-ui.settings--open .settings__layer{z-index:0!important;}',
            'body.morph-ui.settings--open .settings__content{',
            'height:100%!important;min-height:100%!important;max-height:100%!important;',
            'background:#262829!important;overflow:hidden!important;z-index:2!important;',
            '}',
            'body.morph-ui.settings--open .settings__body{',
            'min-height:0!important;height:auto!important;overflow:hidden!important;',
            '}',
            'body.morph-ui.settings--open .settings__body>.scroll{',
            'height:100%!important;max-height:100%!important;',
            '}',

            'body.morph-ui.selectbox--open #morph-ui-hero,',
            'body.morph-ui.modal--open #morph-ui-hero,',
            'body.morph-ui.keyboard-input--visible #morph-ui-hero{',
            'opacity:0!important;visibility:hidden!important;',
            '}',

            'body.morph-ui.selectbox--open .activity__body,',
            'body.morph-ui.modal--open .activity__body,',
            'body.morph-ui.keyboard-input--visible .activity__body{padding-top:0!important;}',

            'body.morph-ui.morph-browse-page .head{',
            'background:linear-gradient(180deg,rgba(7,9,13,.88),rgba(7,9,13,.30) 70%,rgba(7,9,13,0))!important;',
            '}',

            'body.morph-ui.morph-browse-page.morph-topbar-minimal .head{background:transparent!important;}',

            'body.morph-ui.morph-browse-page .menu{',
            'margin:.65em 0 .65em .65em;border-radius:1.05em;overflow:hidden;',
            'background:rgba(12,14,19,.92)!important;border:1px solid rgba(255,255,255,.07);',
            'box-shadow:0 1.5em 4em rgba(0,0,0,.30);',
            '}',

            'body.morph-ui.morph-browse-page .menu__item{',
            'margin:.12em .4em;border-radius:.7em!important;border:1px solid transparent;',
            'transition:background .18s ease,transform .18s ease!important;',
            '}',

            'body.morph-ui.morph-browse-page .menu__item.focus,body.morph-ui.morph-browse-page .menu__item.selector.focus{',
            'background:rgba(255,255,255,.12)!important;transform:translateX(.2em);',
            '}',

            'body.morph-ui.morph-browse-page.morph-menu-icons .menu__text{opacity:.22;}',
            'body.morph-ui.morph-browse-page.morph-menu-icons .menu__item.focus .menu__text{opacity:1;}',

            'body.morph-ui .card{transition:transform .18s ease!important;}',

            'body.morph-ui .card__view{',
            'overflow:hidden!important;border-radius:var(--m-radius)!important;',
            'background:#151820!important;border:1px solid rgba(255,255,255,.10);',
            'box-shadow:0 .4em 1.3em rgba(0,0,0,.20);',
            'transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease!important;',
            '}',

            'body.morph-ui .card.focus .card__view,',
            'body.morph-ui .card.selector.focus .card__view,',
            'body.morph-ui .selector.focus.card .card__view{',
            'transform:scale(var(--m-focus-scale));border-color:var(--m-accent);',
            'box-shadow:0 0 0 .12em var(--m-accent),0 1em 3em rgba(0,0,0,.48);',
            '}',

            'body.morph-ui.morph-focus-lift .card.focus{transform:translateY(-.3em);}',

            'body.morph-ui .card__img,body.morph-ui .card img{transition:transform .35s ease!important;}',
            'body.morph-ui .card.focus .card__img,body.morph-ui .card.focus img{transform:scale(1.025);}',

            'body.morph-ui .card__title{font-weight:600;margin-top:.55em;}',

            'body.morph-ui.morph-hide-captions .card:not(.focus) .card__title{opacity:0!important;}',

            'body.morph-ui .card__vote,body.morph-ui .card__age,body.morph-ui .card__type,body.morph-ui .card__quality{',
            'background:rgba(8,10,14,.70)!important;border:1px solid rgba(255,255,255,.10);',
            '}',

            'body.morph-ui .items-line__title{font-weight:bold;}',

            'body.morph-ui.morph-rowcaps .items-line__title{',
            'text-transform:uppercase;letter-spacing:.08em;font-size:.95em;opacity:.75;',
            '}',

            'body.morph-ui .full-start__background,body.morph-ui .full-start-new__background{',
            'filter:saturate(.88) contrast(1.04);',
            '}',

            'body.morph-ui .full-start__background:after,body.morph-ui .full-start-new__background:after{',
            'content:"";position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;',
            'background:linear-gradient(90deg,rgba(7,9,13,.95) 0%,rgba(7,9,13,.68) 35%,rgba(7,9,13,.12) 76%),',
            'linear-gradient(0deg,#090b0f 0%,rgba(9,11,15,.12) 48%,rgba(9,11,15,0));',
            '}',

            'body.morph-ui .simple-button,body.morph-ui .full-start__button,body.morph-ui .full-start-new__button{',
            'border-radius:.72em!important;border:1px solid rgba(255,255,255,.08);',
            '}',

            'body.morph-ui.morph-browse-page .settings-param{border-radius:.7em!important;}',

            'body.morph-ui.morph-layout-cinema{--m-hero-h:70vh;--m-content-top:45vh;--m-focus-scale:1.065;}',
            'body.morph-ui.morph-layout-compact{--m-hero-h:43vh;--m-content-top:18vh;--m-focus-scale:1.035;}',
            'body.morph-ui.morph-layout-compact .card__title{font-size:.92em!important;}',

            'body.morph-ui.morph-theme-minimal{--m-radius:.35em;}',
            'body.morph-ui.morph-theme-glass{--m-radius:1.15em;}',
            'body.morph-ui.morph-theme-neon{--m-radius:.95em;}',

            'body.morph-ui.morph-accent-ice{--m-accent:#8fe7ff;}',
            'body.morph-ui.morph-accent-violet{--m-accent:#9c8cff;}',
            'body.morph-ui.morph-accent-rose{--m-accent:#ff8fb8;}',
            'body.morph-ui.morph-accent-lime{--m-accent:#a8ef92;}',
            'body.morph-ui.morph-accent-amber{--m-accent:#ffc66d;}',
            'body.morph-ui.morph-accent-red{--m-accent:#ff6767;}',

            'body.morph-ui.morph-radius-square{--m-radius:.18em;}',
            'body.morph-ui.morph-radius-soft{--m-radius:.72em;}',
            'body.morph-ui.morph-radius-round{--m-radius:1.35em;}',

            'body.morph-ui.morph-hero-medium{--m-hero-h:52vh;--m-content-top:30vh;}',
            'body.morph-ui.morph-hero-large{--m-hero-h:62vh;--m-content-top:38vh;}',
            'body.morph-ui.morph-hero-huge{--m-hero-h:74vh;--m-content-top:48vh;}',

            'body.morph-ui.morph-backdrop-vivid .full-start__background,',
            'body.morph-ui.morph-backdrop-vivid .full-start-new__background{filter:saturate(1.2) contrast(1.04)!important;}',

            'body.morph-ui.morph-backdrop-soft .full-start__background,',
            'body.morph-ui.morph-backdrop-soft .full-start-new__background{filter:saturate(.7) brightness(.8)!important;}',

            'body.morph-ui.morph-no-motion *,',
            'body.morph-ui.morph-no-motion *:before,',
            'body.morph-ui.morph-no-motion *:after{',
            'transition-duration:.001ms!important;animation-duration:.001ms!important;',
            '}',

            '/* Card shape integrity: inner layers must follow outer radius exactly */',
            'body.morph-ui .card__view{overflow:hidden!important;}',
            'body.morph-ui .card__img,',
            'body.morph-ui .card__img img,',
            'body.morph-ui .card__view img,',
            'body.morph-ui .card__poster,',
            'body.morph-ui .card__poster img,',
            'body.morph-ui .card__preview,',
            'body.morph-ui .card__preview img{',
            'border-radius:inherit!important;',
            '-webkit-border-radius:inherit!important;',
            '}',

            'body.morph-ui .card__img,body.morph-ui .card__img img,body.morph-ui .card__view img{',
            'clip-path:inset(0 round var(--m-radius));',
            '}',

            '/* Profile: Binge (dense, cinematic, inspired by big binge platforms) */',
            'body.morph-ui.morph-profile-binge{--m-accent:#e84545;}',
            'body.morph-ui.morph-profile-binge .items-line__title{font-size:1.15em;font-weight:bold;letter-spacing:.01em;}',
            'body.morph-ui.morph-profile-binge .menu{background:rgba(10,10,12,.95)!important;}',
            'body.morph-ui.morph-profile-binge .card__view{box-shadow:0 .35em 1.5em rgba(0,0,0,.34);}',
            'body.morph-ui.morph-profile-binge .card.focus .card__view{box-shadow:0 0 0 .13em var(--m-accent),0 1.2em 3.5em rgba(0,0,0,.58);}',
            'body.morph-ui.morph-profile-binge #morph-ui-hero .morph-hero-title{font-size:3.15em;font-weight:bold;letter-spacing:-.02em;}',

            '/* Profile: Luxe (airy, glassy, expensive, inspired by premium TV shells) */',
            'body.morph-ui.morph-profile-luxe{--m-accent:#b7d7ff;--m-radius:1.18em;}',
            'body.morph-ui.morph-profile-luxe .menu{background:rgba(24,28,36,.72)!important;backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);}',
            'body.morph-ui.morph-profile-luxe .head{background:linear-gradient(180deg,rgba(18,21,28,.68),rgba(18,21,28,.12) 72%,rgba(18,21,28,0))!important;}',
            'body.morph-ui.morph-profile-luxe .card__view{border-color:rgba(255,255,255,.14);box-shadow:0 .35em 1.25em rgba(0,0,0,.22);}',
            'body.morph-ui.morph-profile-luxe .card.focus .card__view{box-shadow:0 0 0 .1em rgba(255,255,255,.22),0 1em 2.8em rgba(0,0,0,.36);}',
            'body.morph-ui.morph-profile-luxe #morph-ui-hero .morph-hero-title{font-size:3.05em;font-weight:600;}',
            'body.morph-ui.morph-profile-luxe .card__title{font-weight:500;}',

            '/* Profile: Family (bright, soft, friendly, inspired by family services) */',
            'body.morph-ui.morph-profile-family{--m-accent:#5ec8ff;--m-radius:1.28em;}',
            'body.morph-ui.morph-profile-family .menu{background:rgba(16,26,40,.88)!important;}',
            'body.morph-ui.morph-profile-family .card__view{border-color:rgba(255,255,255,.12);box-shadow:0 .42em 1.2em rgba(0,0,0,.20);}',
            'body.morph-ui.morph-profile-family .card.focus .card__view{box-shadow:0 0 0 .12em var(--m-accent),0 .95em 2.6em rgba(20,60,120,.24);}',
            'body.morph-ui.morph-profile-family #morph-ui-hero .morph-hero-title{font-size:2.95em;}',
            'body.morph-ui.morph-profile-family .items-line__title{font-size:1.08em;letter-spacing:.03em;}',

            '/* Profile: Prime (utility-first, content-heavy, inspired by big catalog layouts) */',
            'body.morph-ui.morph-profile-prime{--m-accent:#23b3e8;--m-radius:.62em;}',
            'body.morph-ui.morph-profile-prime .menu{background:rgba(15,19,24,.94)!important;}',
            'body.morph-ui.morph-profile-prime .card__view{box-shadow:none!important;border-color:rgba(255,255,255,.09);}',
            'body.morph-ui.morph-profile-prime .card.focus .card__view{box-shadow:0 0 0 .12em var(--m-accent),0 .7em 1.7em rgba(0,0,0,.28)!important;}',
            'body.morph-ui.morph-profile-prime #morph-ui-hero .morph-hero-title{font-size:2.75em;}',
            'body.morph-ui.morph-profile-prime .items-line__title{font-size:1em;font-weight:bold;}',

            '@media (max-height:760px){',
            '#morph-ui-hero .morph-hero-title{font-size:2.3em;}',
            '#morph-ui-hero .morph-hero-info{left:6em;bottom:7vh;}',
            '}'
        ].join('');

        var style = document.createElement('style');
        style.id = STYLE_ID;
        style.type = 'text/css';

        if (style.styleSheet) style.styleSheet.cssText = css;
        else style.appendChild(document.createTextNode(css));

        document.getElementsByTagName('head')[0].appendChild(style);
    }

    var managed = [
        'morph-ui','morph-hero-active','morph-detail-page','morph-browse-page','morph-overlay-open',
        'morph-theme-cinema','morph-theme-glass','morph-theme-minimal','morph-theme-neon',
        'morph-layout-streaming','morph-layout-cinema','morph-layout-compact',
        'morph-accent-ice','morph-accent-violet','morph-accent-rose','morph-accent-lime','morph-accent-amber','morph-accent-red',
        'morph-radius-square','morph-radius-soft','morph-radius-round',
        'morph-menu-clean','morph-menu-icons',
        'morph-backdrop-normal','morph-backdrop-vivid','morph-backdrop-soft',
        'morph-focus-clean','morph-focus-glow','morph-focus-lift',
        'morph-hero-medium','morph-hero-large','morph-hero-huge',
        'morph-topbar-glass','morph-topbar-minimal',
        'morph-hide-captions','morph-rowcaps','morph-no-motion','morph-profile-binge','morph-profile-luxe','morph-profile-family','morph-profile-prime'
    ];

    function clearClasses() {
        var i;
        if (!document.body) return;
        for (i = 0; i < managed.length; i++) removeClass(document.body, managed[i]);
    }

    function createHero() {
        var old = document.getElementById(HERO_ID);
        if (old) removeNode(old);

        var hero = document.createElement('div');
        hero.id = HERO_ID;
        hero.innerHTML =
            '<div class="morph-hero-image"></div>' +
            '<div class="morph-hero-shade"></div>' +
            '<div class="morph-hero-info">' +
                '<div class="morph-hero-label">Сейчас в фокусе</div>' +
                '<div class="morph-hero-title"></div>' +
                '<div class="morph-hero-meta">LAMPA · OK открыть</div>' +
            '</div>';

        document.body.insertBefore(hero, document.body.firstChild);
        state.hero = hero;
    }

    function findImage(card) {
        var selectors = ['.card__img img','.card__view img','.card__img','.card__view','img'];
        var i, el, src, bg, match;

        if (!card) return '';

        for (i = 0; i < selectors.length; i++) {
            el = card.querySelector(selectors[i]);
            if (!el) continue;

            if (el.getAttribute) {
                src = el.getAttribute('data-src') || el.getAttribute('data-original') || el.getAttribute('src');
                if (src && src.indexOf('data:image') !== 0) return src;
            }

            try {
                bg = window.getComputedStyle ? window.getComputedStyle(el).backgroundImage : '';
                if (bg && bg !== 'none') {
                    match = bg.match(/url\(["']?(.*?)["']?\)/);
                    if (match && match[1]) return match[1];
                }
            } catch (e) {}
        }

        return '';
    }

    function getTitle(card) {
        var selectors = ['.card__title','.card__name','.card__text'];
        var i, el, txt;

        for (i = 0; i < selectors.length; i++) {
            el = card.querySelector(selectors[i]);
            if (el) {
                txt = String(el.textContent || '').replace(/\s+/g,' ').replace(/^\s+|\s+$/g,'');
                if (txt) return txt;
            }
        }

        return card.getAttribute('title') || 'Выбранный материал';
    }

    function isDetailPage() {
        return !!document.querySelector('.full-start,.full-start-new');
    }

    function isOverlayOpen() {
        var body = document.body;
        var selectors = [
            '.settings-input',
            '.keyboard',
            '.dialog'
        ];
        var i, nodes, j, r;

        if (!body) return false;

        /* Prefer LAMPA's own state classes. */
        if (body.classList) {
            if (body.classList.contains('settings--open')) return true;
            if (body.classList.contains('selectbox--open')) return true;
            if (body.classList.contains('modal--open')) return true;
            if (body.classList.contains('keyboard-input--visible')) return true;
        }

        /* Fallback only for overlays without a reliable body state. */
        for (i = 0; i < selectors.length; i++) {
            nodes = document.querySelectorAll(selectors[i]);
            for (j = 0; j < nodes.length; j++) {
                try {
                    r = nodes[j].getBoundingClientRect();
                    if (r.width > 20 && r.height > 20 &&
                        r.right > 0 && r.bottom > 0 &&
                        r.left < window.innerWidth && r.top < window.innerHeight) {
                        return true;
                    }
                } catch (e) {}
            }
        }

        return false;
    }

    function isBrowsePage() {
        if (isDetailPage() || isOverlayOpen()) return false;

        var cards = document.querySelectorAll('.card');
        var i, r, visible = 0;

        for (i = 0; i < cards.length; i++) {
            try {
                r = cards[i].getBoundingClientRect();
                if (r.width > 20 && r.height > 20) {
                    visible++;
                    if (visible >= 2) return true;
                }
            } catch (e) {
                return cards.length >= 2;
            }
        }

        return false;
    }

    function updatePageMode() {
        if (!document.body) return;

        if (isOverlayOpen()) {
            addClass(document.body,'morph-overlay-open');
            removeClass(document.body,'morph-browse-page');
            hideHero();
            return;
        }

        removeClass(document.body,'morph-overlay-open');

        if (isBrowsePage()) addClass(document.body,'morph-browse-page');
        else removeClass(document.body,'morph-browse-page');
    }

    function hideHero() {
        removeClass(document.body,'morph-hero-active');
    }

    function updateHero(card) {
        var image, imageEl, titleEl;

        updatePageMode();

        if (!yes(get('morph_ui_enabled',true)) || !yes(get('morph_ui_hero',true)) || !isBrowsePage()) {
            hideHero();
            return;
        }

        if (isDetailPage()) {
            addClass(document.body,'morph-detail-page');
            hideHero();
            return;
        }

        removeClass(document.body,'morph-detail-page');

        if (!card) return;

        image = findImage(card);
        if (!image) return;

        if (!state.hero) createHero();

        imageEl = state.hero.querySelector('.morph-hero-image');
        titleEl = state.hero.querySelector('.morph-hero-title');

        if (imageEl) imageEl.style.backgroundImage = 'url("' + String(image).replace(/"/g,'%22') + '")';
        if (titleEl) titleEl.textContent = getTitle(card);

        state.lastCard = card;
        addClass(document.body,'morph-hero-active');
    }

    function focusedCard() {
        var list = document.querySelectorAll('.card.focus,.card.selector.focus,.selector.focus.card');
        var i, rect;

        for (i = 0; i < list.length; i++) {
            try {
                rect = list[i].getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) return list[i];
            } catch (e) {
                return list[i];
            }
        }

        return null;
    }

    function scan() {
        var card;

        if (state.timer) clearTimeout(state.timer);

        state.timer = setTimeout(function () {
            state.timer = null;

            updatePageMode();

            if (isOverlayOpen()) {
                hideHero();
                return;
            }

            if (isDetailPage()) {
                addClass(document.body,'morph-detail-page');
                hideHero();
                return;
            }

            removeClass(document.body,'morph-detail-page');

            if (!isBrowsePage()) {
                hideHero();
                return;
            }

            card = focusedCard();
            if (card) updateHero(card);
            else if (state.lastCard && document.documentElement.contains(state.lastCard)) updateHero(state.lastCard);
        }, 30);
    }

    function observe() {
        if (!window.MutationObserver) {
            /* Very old webOS fallback */
            setInterval(scan, 500);
            return;
        }

        try {
            state.observer = new MutationObserver(function (mutations) {
                var i, m, t;

                for (i = 0; i < mutations.length; i++) {
                    m = mutations[i];

                    if (m.type === 'childList') {
                        updatePageMode();
                        scan();
                        return;
                    }

                    if (m.type === 'attributes') {
                        t = m.target;
                        if (t && t.nodeType === 1) {
                            if (t === document.body) {
                                updatePageMode();
                                scan();
                                return;
                            }

                            if (t.classList && (
                                t.classList.contains('card') ||
                                t.classList.contains('activity') ||
                                t.classList.contains('focus') ||
                                t.classList.contains('settings__content') ||
                                t.classList.contains('selectbox') ||
                                t.classList.contains('modal')
                            )) {
                                updatePageMode();
                                scan();
                                return;
                            }
                        }
                    }
                }
            });

            state.observer.observe(document.body,{
                subtree:true,
                childList:true,
                attributes:true,
                attributeFilter:['class','src','style']
            });
        } catch (e) {
            setInterval(scan, 500);
        }
    }

    function apply() {
        var detail = isDetailPage();

        clearClasses();

        if (!yes(get('morph_ui_enabled',true))) {
            hideHero();
            return;
        }

        addClass(document.body,'morph-ui');
        addClass(document.body,'morph-theme-' + get('morph_ui_theme','cinema'));
        addClass(document.body,'morph-layout-' + get('morph_ui_layout','streaming'));
        addClass(document.body,'morph-accent-' + get('morph_ui_accent','ice'));
        addClass(document.body,'morph-radius-' + get('morph_ui_radius','soft'));
        addClass(document.body,'morph-menu-' + get('morph_ui_menu','clean'));
        addClass(document.body,'morph-backdrop-' + get('morph_ui_backdrop','normal'));
        addClass(document.body,'morph-focus-' + get('morph_ui_focus','glow'));
        addClass(document.body,'morph-hero-' + get('morph_ui_hero_size','large'));
        addClass(document.body,'morph-topbar-' + get('morph_ui_topbar','glass'));
        addClass(document.body,'morph-profile-' + get('morph_ui_profile','binge'));

        if (yes(get('morph_ui_hide_captions',false))) addClass(document.body,'morph-hide-captions');
        if (yes(get('morph_ui_rowcaps',false))) addClass(document.body,'morph-rowcaps');
        if (!yes(get('morph_ui_motion',true))) addClass(document.body,'morph-no-motion');

        updatePageMode();

        if (detail) {
            addClass(document.body,'morph-detail-page');
            hideHero();
        } else if (isBrowsePage()) {
            scan();
        } else {
            hideHero();
        }
    }

    function addParam(config) {
        try {
            if (Lampa.SettingsApi && Lampa.SettingsApi.addParam) Lampa.SettingsApi.addParam(config);
        } catch (e) {
            log('Settings param skipped: ' + ((config.param && config.param.name) || 'unknown'));
        }
    }

    function registerSettings() {
        if (!Lampa.SettingsApi || window.__morph_ui_lg_settings_added) return;
        window.__morph_ui_lg_settings_added = true;

        try {
            Lampa.SettingsApi.addComponent({
                component: PLUGIN_ID,
                name: 'Morph UI',
                icon: '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="7" width="36" height="34" rx="10" stroke="currentColor" stroke-width="3"/><path d="M13 31C19 21 27 17 36 13" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="32" r="3" fill="currentColor"/><circle cx="33" cy="15" r="3" fill="currentColor"/></svg>'
            });
        } catch (e) {}

        addParam({
            component:PLUGIN_ID,
            param:{name:'morph_ui_enabled',type:'trigger','default':true},
            field:{name:'Morph UI',description:'Включить или выключить модификацию.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_layout',
                type:'select',
                values:{streaming:'Streaming',cinema:'Cinema',compact:'Compact'},
                'default':'streaming'
            },
            field:{name:'Компоновка',description:'Три варианта главного экрана.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_profile',
                type:'select',
                values:{
                    binge:'Binge · плотный и кинематографичный',
                    luxe:'Luxe · дорогой и стеклянный',
                    family:'Family · мягкий и яркий',
                    prime:'Prime · практичный и контентный'
                },
                'default':'binge'
            },
            field:{name:'Стиль-пак',description:'Крупные визуальные профили, вдохновлённые большими стриминговыми площадками.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{name:'morph_ui_hero',type:'trigger','default':true},
            field:{name:'Живой Hero-фон',description:'Большой фон выбранной карточки.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_hero_size',
                type:'select',
                values:{medium:'Средний',large:'Большой',huge:'Огромный'},
                'default':'large'
            },
            field:{name:'Размер Hero',description:'Высота верхнего фонового блока.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_theme',
                type:'select',
                values:{cinema:'Cinema',glass:'Glass',minimal:'Minimal',neon:'Neon'},
                'default':'cinema'
            },
            field:{name:'Стиль',description:'Базовый визуальный пресет.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_accent',
                type:'select',
                values:{ice:'Ice',violet:'Violet',rose:'Rose',lime:'Lime',amber:'Amber',red:'Red'},
                'default':'ice'
            },
            field:{name:'Акцент',description:'Цвет активного элемента.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_focus',
                type:'select',
                values:{clean:'Clean',glow:'Glow',lift:'Lift'},
                'default':'glow'
            },
            field:{name:'Фокус карточки',description:'Стиль выделения с пульта.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_radius',
                type:'select',
                values:{square:'Почти прямые',soft:'Мягкие',round:'Сильное скругление'},
                'default':'soft'
            },
            field:{name:'Карточки',description:'Степень скругления.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_menu',
                type:'select',
                values:{clean:'Плавающее',icons:'Icons first'},
                'default':'clean'
            },
            field:{name:'Меню',description:'Вариант левого меню.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_topbar',
                type:'select',
                values:{glass:'Glass',minimal:'Минимальная'},
                'default':'glass'
            },
            field:{name:'Верхняя панель',description:'Вид верхней панели.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{
                name:'morph_ui_backdrop',
                type:'select',
                values:{normal:'Кино',vivid:'Яркий',soft:'Мягкий'},
                'default':'normal'
            },
            field:{name:'Фон фильма',description:'Обработка backdrop на странице фильма.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{name:'morph_ui_hide_captions',type:'trigger','default':false},
            field:{name:'Названия только при фокусе',description:'Скрыть подписи невыбранных карточек.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{name:'morph_ui_rowcaps',type:'trigger','default':false},
            field:{name:'Компактные заголовки рядов',description:'Другой стиль названий секций.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{name:'morph_ui_motion',type:'trigger','default':true},
            field:{name:'Плавные анимации',description:'На старом LG можно отключить.'},
            onChange:apply
        });

        addParam({
            component:PLUGIN_ID,
            param:{name:'morph_ui_reset_lg',type:'trigger'},
            field:{name:'Сбросить настройки',description:'Вернуть рекомендуемый профиль.'},
            onChange:function () {
                set('morph_ui_enabled',true);
                set('morph_ui_layout','streaming');
                set('morph_ui_profile','binge');
                set('morph_ui_hero',true);
                set('morph_ui_hero_size','large');
                set('morph_ui_theme','cinema');
                set('morph_ui_accent','ice');
                set('morph_ui_focus','glow');
                set('morph_ui_radius','soft');
                set('morph_ui_menu','clean');
                set('morph_ui_topbar','glass');
                set('morph_ui_backdrop','normal');
                set('morph_ui_hide_captions',false);
                set('morph_ui_rowcaps',false);
                set('morph_ui_motion',true);
                apply();
            }
        });
    }

    function start() {
        try {
            injectStyle();
            createHero();
            registerSettings();
            apply();
            observe();

            if (Lampa.Listener && Lampa.Listener.follow) {
                try {
                    Lampa.Listener.follow('activity',function () {
                        setTimeout(function () {
                            apply();
                            scan();
                        },120);
                    });
                } catch (e) {}
            }

            setTimeout(scan,400);
            log('started successfully');
        } catch (e) {
            log('startup error: ' + (e && e.message ? e.message : e));
            try {
                if (Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('Morph UI LG SAFE: ' + (e.message || e));
                }
            } catch (x) {}
        }
    }

    ready(start);
})();