/* Lampa. Morph UI Global Safe - verification marker */
(function () {
    'use strict';

    /*
      MORPH UI GLOBAL SAFE v0.4.0
      Single-file build for LAMPA / LG webOS.

      Safety model:
      - ES5-compatible syntax.
      - Entire startup is guarded.
      - Sets a "booting" marker before applying UI.
      - Marks itself healthy only after LAMPA remains alive.
      - If the next launch sees an unfinished previous boot, Morph UI disables itself.
      - No external loader/files required.
    */

    var VERSION = '2.5.0-global-themes';
    var STYLE_ID = 'morph-ui-style';
    var HERO_ID = 'morph-ui-hero';

    var KEY_ENABLED = 'morph_ui_enabled';
    var KEY_BOOT = 'morph_ui_boot_state';
    var KEY_RECOVERY = 'morph_ui_recovery_disabled';
    var KEY_MIGRATION = 'morph_ui_042_migrated';
    var KEY_SHOWCASE = 'morph_ui_101_showcase_applied';

    var state = {
        observer: null,
        timer: null,
        hero: null,
        lastCard: null,
        activeRow: null,
        featuredRow: null,
        started: false
    };

    function log(msg) {
        try { console.log('[Morph UI ' + VERSION + '] ' + msg); } catch (e) {}
    }

    function lsGet(key) {
        try {
            if (window.localStorage) return localStorage.getItem(key);
        } catch (e) {}
        return null;
    }

    function lsSet(key, value) {
        try {
            if (window.localStorage) localStorage.setItem(key, value);
        } catch (e) {}
    }

    function lsRemove(key) {
        try {
            if (window.localStorage) localStorage.removeItem(key);
        } catch (e) {}
    }

    /*
      One-time migration from the over-aggressive v0.4.0 safety latch.
      It clears stale recovery markers, but does not override a user's normal
      Morph UI enabled/disabled preference.
    */
    try {
        if (window.localStorage && localStorage.getItem(KEY_MIGRATION) !== '1') {
            localStorage.removeItem(KEY_RECOVERY);
            localStorage.removeItem(KEY_BOOT);
            localStorage.setItem(KEY_MIGRATION, '1');
        }
    } catch (e) {}

    function removeNode(node) {
        try {
            if (node && node.parentNode) node.parentNode.removeChild(node);
        } catch (e) {}
    }

    function addClass(el, cls) {
        try {
            if (el && el.classList) el.classList.add(cls);
        } catch (e) {}
    }

    function removeClass(el, cls) {
        try {
            if (el && el.classList) el.classList.remove(cls);
        } catch (e) {}
    }

    function yes(value) {
        return value === true || value === 'true' || value === 1 || value === '1';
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
                return;
            }

            if (count > 100) {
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
        try { Lampa.Storage.set(name, value); } catch (e) {}
    }

    function clearMorphClasses() {
        if (!document.body || !document.body.className) return;

        try {
            var list = String(document.body.className).split(/\s+/);
            var keep = [];
            var i;

            for (i = 0; i < list.length; i++) {
                if (list[i].indexOf('morph-') !== 0) keep.push(list[i]);
            }

            document.body.className = keep.join(' ');
        } catch (e) {}
    }

    function hasClass(el, cls) {
        try {
            return !!(el && el.classList && el.classList.contains(cls));
        } catch (e) {
            return false;
        }
    }

    function parentWithClass(el, cls) {
        var node = el;

        while (node && node !== document.body) {
            if (hasClass(node, cls)) return node;
            node = node.parentNode;
        }

        return null;
    }

    function clearRowClasses() {
        var rows, i;

        try {
            rows = document.querySelectorAll('.items-line.morph-row-active,.items-line.morph-row-featured');
        } catch (e) {
            rows = [];
        }

        for (i = 0; i < rows.length; i++) {
            removeClass(rows[i], 'morph-row-active');
            removeClass(rows[i], 'morph-row-featured');
        }

        state.activeRow = null;
        state.featuredRow = null;
    }

    function clean() {
        try {
            if (state.observer) {
                state.observer.disconnect();
                state.observer = null;
            }

            if (state.timer) {
                clearTimeout(state.timer);
                state.timer = null;
            }

            removeNode(document.getElementById(STYLE_ID));
            removeNode(document.getElementById(HERO_ID));
            clearRowClasses();
            clearMorphClasses();

            state.hero = null;
            state.lastCard = null;
            state.started = false;
        } catch (e) {}
    }

    function disableRecovery(reason) {
        clean();
        lsSet(KEY_RECOVERY, '1');
        lsSet(KEY_BOOT, 'safe-mode');
        log('safe mode: ' + reason);
    }

    window.MorphUI = {
        disable: function () {
            disableRecovery('manual');
            try {
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('Morph UI: Safe Mode');
                }
            } catch (e) {}
        },

        enable: function () {
            lsRemove(KEY_RECOVERY);
            lsRemove(KEY_BOOT);
            startInSafeMode = false;
            try { set(KEY_ENABLED, true); } catch (e) {}
            log('safe mode cleared');
        },

        version: VERSION
    };

    /* Auto-recovery from an unfinished previous boot.
       IMPORTANT: never return before settings are registered. */
    var previousBoot = lsGet(KEY_BOOT) || '';
    var startInSafeMode = false;

    if (previousBoot.indexOf('booting:') === 0) {
        startInSafeMode = true;
        lsSet(KEY_RECOVERY, '1');
        lsSet(KEY_BOOT, 'safe-mode');
        log('previous startup incomplete; entering safe mode');
    }

    if (lsGet(KEY_RECOVERY) === '1') {
        startInSafeMode = true;
        log('safe mode requested');
    }

    function css() {
        return [
            'body.morph-ui{',
            '--m-bg:#090b10;',
            '--m-panel:#11151b;',
            '--m-accent:#8fc8ff;',
            '--m-radius:.72em;',
            '--m-focus:1.055;',
            '--m-hero-h:59vh;',
            '--m-content-top:35vh;',
            'background:#090b10!important;',
            '}',

            'body.morph-ui,body.morph-ui #app,body.morph-ui .app{background:#090b10!important;}',

            'body.morph-ui .head{',
            'background:linear-gradient(180deg,rgba(6,8,12,.88),rgba(6,8,12,.35) 72%,rgba(6,8,12,0))!important;',
            '}',

            'body.morph-ui.morph-topbar-minimal .head{background:transparent!important;}',

            'body.morph-ui.morph-browse .menu{',
            'margin:.55em 0 .55em .55em;',
            'border-radius:1em;',
            'overflow:hidden;',
            'background:rgba(13,16,22,.93)!important;',
            'border:1px solid rgba(255,255,255,.07);',
            'box-shadow:0 1.25em 3.2em rgba(0,0,0,.28);',
            '}',

            'body.morph-ui.morph-browse .menu__item{',
            'margin:.1em .38em;',
            'border-radius:.68em!important;',
            'transition:background .18s ease,transform .18s ease!important;',
            '}',

            'body.morph-ui.morph-browse .menu__item.focus,',
            'body.morph-ui.morph-browse .menu__item.selector.focus{',
            'background:rgba(255,255,255,.11)!important;',
            'transform:translateX(.18em);',
            '}',

            'body.morph-ui .items-line__title{',
            'font-weight:bold;',
            'letter-spacing:-.015em;',
            '}',

            'body.morph-ui .card{',
            'transition:transform .18s ease,opacity .18s ease!important;',
            '}',

            'body.morph-ui .card__view{',
            'position:relative;',
            'overflow:hidden!important;',
            'border-radius:var(--m-radius)!important;',
            'background:#151922!important;',
            'border:1px solid rgba(255,255,255,.09);',
            'box-shadow:0 .35em 1.2em rgba(0,0,0,.20);',
            'transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease!important;',
            '}',

            'body.morph-ui .card__img,',
            'body.morph-ui .card__poster,',
            'body.morph-ui .card__preview,',
            'body.morph-ui .card__img img,',
            'body.morph-ui .card__view img,',
            'body.morph-ui .card__poster img,',
            'body.morph-ui .card__preview img{',
            'border-radius:var(--m-radius)!important;',
            '-webkit-border-radius:var(--m-radius)!important;',
            'overflow:hidden!important;',
            '}',

            'body.morph-ui.morph-radius-square .card__view,',
            'body.morph-ui.morph-radius-square .card__img,',
            'body.morph-ui.morph-radius-square .card__poster,',
            'body.morph-ui.morph-radius-square .card__preview,',
            'body.morph-ui.morph-radius-square .card__img img,',
            'body.morph-ui.morph-radius-square .card__view img,',
            'body.morph-ui.morph-radius-square .card__poster img,',
            'body.morph-ui.morph-radius-square .card__preview img{',
            'border-radius:0!important;',
            '-webkit-border-radius:0!important;',
            '}',

            'body.morph-ui.morph-radius-square .card__view>div,',
            'body.morph-ui.morph-radius-square .card__img>div,',
            'body.morph-ui.morph-radius-square .card__poster>div{',
            'border-radius:0!important;',
            '-webkit-border-radius:0!important;',
            '}',

            'body.morph-ui .card.focus .card__view,',
            'body.morph-ui .card.selector.focus .card__view,',
            'body.morph-ui .selector.focus.card .card__view{',
            'transform:scale(var(--m-focus));',
            'border-color:var(--m-accent);',
            'box-shadow:0 0 0 .11em var(--m-accent),0 1em 3em rgba(0,0,0,.46);',
            '}',

            'body.morph-ui.morph-focus-lift .card.focus{transform:translateY(-.28em);}',

            'body.morph-ui .card__img,body.morph-ui .card img{transition:transform .34s ease!important;}',
            'body.morph-ui .card.focus .card__img,body.morph-ui .card.focus img{transform:scale(1.025);}',

            'body.morph-ui .card__title{font-weight:600;margin-top:.52em;}',

            'body.morph-ui.morph-hide-captions .card:not(.focus) .card__title{opacity:0!important;}',

            'body.morph-ui .card__vote,',
            'body.morph-ui .card__age,',
            'body.morph-ui .card__type,',
            'body.morph-ui .card__quality{',
            'background:rgba(8,10,14,.72)!important;',
            'border:1px solid rgba(255,255,255,.10);',
            '}',

            '#morph-ui-hero{',
            'position:fixed;',
            'z-index:0;',
            'left:0;top:0;width:100%;height:var(--m-hero-h);',
            'overflow:hidden;',
            'pointer-events:none;',
            'opacity:0;',
            'background:#090b10;',
            'transition:opacity .25s ease;',
            '}',

            'body.morph-ui.morph-browse.morph-hero-active #morph-ui-hero{opacity:1;}',

            '#morph-ui-hero .morph-hero-image{',
            'position:absolute;',
            'left:-2%;top:-2%;width:104%;height:104%;',
            'background-position:center 24%;',
            'background-repeat:no-repeat;',
            'background-size:cover;',
            'transform:scale(1.018);',
            '}',

            '#morph-ui-hero .morph-hero-shade{',
            'position:absolute;left:0;top:0;right:0;bottom:0;',
            'background:linear-gradient(90deg,rgba(7,9,13,.96) 0%,rgba(7,9,13,.68) 31%,rgba(7,9,13,.14) 76%),',
            'linear-gradient(0deg,#090b10 0%,rgba(9,11,16,.90) 8%,rgba(9,11,16,.15) 46%,rgba(9,11,16,0) 70%);',
            '}',

            '#morph-ui-hero .morph-hero-info{',
            'position:absolute;',
            'left:7em;',
            'bottom:8.7vh;',
            'width:48%;',
            'color:#fff;',
            'text-shadow:0 .15em .8em rgba(0,0,0,.42);',
            '}',

            '#morph-ui-hero .morph-hero-label{',
            'color:var(--m-accent);',
            'font-size:.82em;',
            'font-weight:bold;',
            'letter-spacing:.15em;',
            'text-transform:uppercase;',
            'margin-bottom:.65em;',
            '}',

            '#morph-ui-hero .morph-hero-title{',
            'font-size:2.95em;',
            'font-weight:bold;',
            'line-height:1.02;',
            'max-height:2.08em;',
            'overflow:hidden;',
            '}',

            '#morph-ui-hero .morph-hero-meta{',
            'margin-top:.85em;',
            'color:rgba(255,255,255,.70);',
            '}',

            'body.morph-ui.morph-browse.morph-hero-active .activity__body{',
            'padding-top:var(--m-content-top);',
            '}',

            'body.morph-ui.morph-detail .activity__body,',
            'body.morph-ui.morph-overlay .activity__body{',
            'padding-top:0!important;',
            '}',

            'body.morph-ui.morph-overlay #morph-ui-hero{',
            'opacity:0!important;',
            'visibility:hidden!important;',
            '}',

            'body.morph-ui.settings--open #morph-ui-hero,',
            'body.morph-ui.selectbox--open #morph-ui-hero,',
            'body.morph-ui.modal--open #morph-ui-hero,',
            'body.morph-ui.keyboard-input--visible #morph-ui-hero{',
            'opacity:0!important;',
            'visibility:hidden!important;',
            '}',

            'body.morph-ui.settings--open .activity__body,',
            'body.morph-ui.selectbox--open .activity__body,',
            'body.morph-ui.modal--open .activity__body,',
            'body.morph-ui.keyboard-input--visible .activity__body{',
            'padding-top:0!important;',
            '}',

            'body.morph-ui.settings--open .settings__content{',
            'height:100%!important;',
            'min-height:100%!important;',
            'max-height:100%!important;',
            'background:#262829!important;',
            '}',

            'body.morph-ui .full-start__background,',
            'body.morph-ui .full-start-new__background{',
            'filter:saturate(.90) contrast(1.03);',
            '}',

            'body.morph-ui .full-start__background:after,',
            'body.morph-ui .full-start-new__background:after{',
            'content:"";',
            'position:absolute;',
            'left:0;top:0;right:0;bottom:0;',
            'pointer-events:none;',
            'background:linear-gradient(90deg,rgba(7,9,13,.95) 0%,rgba(7,9,13,.66) 35%,rgba(7,9,13,.10) 76%),',
            'linear-gradient(0deg,#090b10 0%,rgba(9,11,16,.12) 48%,rgba(9,11,16,0));',
            '}',

            'body.morph-ui .simple-button,',
            'body.morph-ui .full-start__button,',
            'body.morph-ui .full-start-new__button{',
            'border-radius:.70em!important;',
            'border:1px solid rgba(255,255,255,.08);',
            '}',

            'body.morph-ui.morph-layout-cinema{',
            '--m-hero-h:69vh;',
            '--m-content-top:44vh;',
            '--m-focus:1.065;',
            '}',

            'body.morph-ui.morph-layout-compact{',
            '--m-hero-h:43vh;',
            '--m-content-top:18vh;',
            '--m-focus:1.035;',
            '}',

            'body.morph-ui.morph-layout-compact .card__title{font-size:.92em!important;}',

            'body.morph-ui.morph-radius-square{--m-radius:0;}',
            'body.morph-ui.morph-radius-soft{--m-radius:.72em;}',
            'body.morph-ui.morph-radius-round{--m-radius:1.35em;}',

            'body.morph-ui.morph-accent-ice{--m-accent:#8fc8ff;}',
            'body.morph-ui.morph-accent-violet{--m-accent:#9d8cff;}',
            'body.morph-ui.morph-accent-rose{--m-accent:#ff92b8;}',
            'body.morph-ui.morph-accent-amber{--m-accent:#ffc66d;}',

            '/* ===================================================== */',
            '/* GLOBAL STYLE PACKS                                      */',
            '/* ===================================================== */',

            '/* BINGE: dense, cinematic, high-contrast */',
            'body.morph-ui.morph-profile-binge{',
            '--m-bg:#08090c;',
            '--m-panel:#111217;',
            '--m-accent:#e54b4b;',
            '--m-radius:.52em;',
            '--m-focus:1.062;',
            '}',

            'body.morph-ui.morph-profile-binge.morph-browse .menu{',
            'background:rgba(8,9,12,.96)!important;',
            'border-color:rgba(255,255,255,.05);',
            '}',

            'body.morph-ui.morph-profile-binge .items-line__title{',
            'font-size:1.12em;',
            'font-weight:700;',
            'letter-spacing:.005em;',
            '}',

            'body.morph-ui.morph-profile-binge .card__view{',
            'background:#121318!important;',
            'border-color:rgba(255,255,255,.065);',
            'box-shadow:0 .5em 1.5em rgba(0,0,0,.30);',
            '}',

            'body.morph-ui.morph-profile-binge .card.focus .card__view,',
            'body.morph-ui.morph-profile-binge .card.selector.focus .card__view{',
            'box-shadow:0 0 0 .12em var(--m-accent),0 1.2em 3.4em rgba(0,0,0,.60);',
            '}',

            'body.morph-ui.morph-profile-binge #morph-ui-hero .morph-hero-title{',
            'font-size:3.15em;',
            'font-weight:800;',
            'letter-spacing:-.025em;',
            '}',

            'body.morph-ui.morph-profile-binge #morph-ui-hero .morph-hero-shade{',
            'background:linear-gradient(90deg,rgba(6,7,10,.98) 0%,rgba(6,7,10,.76) 31%,rgba(6,7,10,.16) 76%),',
            'linear-gradient(0deg,#08090c 0%,rgba(8,9,12,.94) 8%,rgba(8,9,12,.14) 48%,rgba(8,9,12,0) 72%);',
            '}',

            '/* LUXE: soft glass, wider air, restrained focus */',
            'body.morph-ui.morph-profile-luxe{',
            '--m-bg:#0d1015;',
            '--m-panel:#171b22;',
            '--m-accent:#b9d7ff;',
            '--m-radius:1.18em;',
            '--m-focus:1.045;',
            '}',

            'body.morph-ui.morph-profile-luxe.morph-browse .menu{',
            'background:rgba(22,26,34,.88)!important;',
            'border-color:rgba(255,255,255,.12);',
            'box-shadow:0 1.5em 3.6em rgba(0,0,0,.24);',
            '}',

            'body.morph-ui.morph-profile-luxe .head{',
            'background:linear-gradient(180deg,rgba(15,18,24,.76),rgba(15,18,24,.16) 72%,rgba(15,18,24,0))!important;',
            '}',

            'body.morph-ui.morph-profile-luxe .items-line__title{',
            'font-size:1.08em;',
            'font-weight:600;',
            'letter-spacing:.015em;',
            '}',

            'body.morph-ui.morph-profile-luxe .card__view{',
            'background:#1a1f27!important;',
            'border-color:rgba(255,255,255,.13);',
            'box-shadow:0 .45em 1.2em rgba(0,0,0,.18);',
            '}',

            'body.morph-ui.morph-profile-luxe .card.focus .card__view,',
            'body.morph-ui.morph-profile-luxe .card.selector.focus .card__view{',
            'box-shadow:0 0 0 .09em rgba(255,255,255,.34),0 1em 2.7em rgba(0,0,0,.36);',
            '}',

            'body.morph-ui.morph-profile-luxe .card__title{',
            'font-weight:500;',
            'opacity:.88;',
            '}',

            'body.morph-ui.morph-profile-luxe #morph-ui-hero .morph-hero-title{',
            'font-size:3em;',
            'font-weight:600;',
            'letter-spacing:-.018em;',
            '}',

            'body.morph-ui.morph-profile-luxe #morph-ui-hero .morph-hero-shade{',
            'background:linear-gradient(90deg,rgba(11,14,19,.94) 0%,rgba(11,14,19,.62) 34%,rgba(11,14,19,.10) 78%),',
            'linear-gradient(0deg,#0d1015 0%,rgba(13,16,21,.88) 8%,rgba(13,16,21,.10) 50%,rgba(13,16,21,0) 73%);',
            '}',

            '/* PRIME: utility-first, compact catalog */',
            'body.morph-ui.morph-profile-prime{',
            '--m-bg:#0b1117;',
            '--m-panel:#101922;',
            '--m-accent:#22a7df;',
            '--m-radius:.32em;',
            '--m-focus:1.038;',
            '}',

            'body.morph-ui.morph-profile-prime.morph-browse .menu{',
            'background:rgba(12,19,26,.96)!important;',
            'border-color:rgba(69,144,185,.16);',
            '}',

            'body.morph-ui.morph-profile-prime .items-line__title{',
            'font-size:1em;',
            'font-weight:700;',
            'letter-spacing:.02em;',
            '}',

            'body.morph-ui.morph-profile-prime .card__view{',
            'background:#111a23!important;',
            'border-color:rgba(255,255,255,.07);',
            'box-shadow:none;',
            '}',

            'body.morph-ui.morph-profile-prime .card.focus .card__view,',
            'body.morph-ui.morph-profile-prime .card.selector.focus .card__view{',
            'box-shadow:0 0 0 .11em var(--m-accent),0 .75em 1.7em rgba(0,0,0,.28);',
            '}',

            'body.morph-ui.morph-profile-prime .card__title{',
            'font-size:.96em;',
            'margin-top:.42em;',
            '}',

            'body.morph-ui.morph-profile-prime #morph-ui-hero .morph-hero-title{',
            'font-size:2.7em;',
            'font-weight:700;',
            '}',

            '/* FAMILY: softer corners, brighter surfaces */',
            'body.morph-ui.morph-profile-family{',
            '--m-bg:#0c1420;',
            '--m-panel:#172536;',
            '--m-accent:#58c7ff;',
            '--m-radius:1.28em;',
            '--m-focus:1.052;',
            '}',

            'body.morph-ui.morph-profile-family.morph-browse .menu{',
            'background:rgba(19,34,50,.94)!important;',
            'border-color:rgba(112,193,240,.16);',
            '}',

            'body.morph-ui.morph-profile-family .items-line__title{',
            'font-size:1.08em;',
            'font-weight:700;',
            'letter-spacing:.025em;',
            '}',

            'body.morph-ui.morph-profile-family .card__view{',
            'background:#182738!important;',
            'border-color:rgba(255,255,255,.11);',
            'box-shadow:0 .42em 1.15em rgba(0,0,0,.18);',
            '}',

            'body.morph-ui.morph-profile-family .card.focus .card__view,',
            'body.morph-ui.morph-profile-family .card.selector.focus .card__view{',
            'box-shadow:0 0 0 .11em var(--m-accent),0 .9em 2.4em rgba(0,68,118,.26);',
            '}',

            'body.morph-ui.morph-profile-family #morph-ui-hero .morph-hero-title{',
            'font-size:2.9em;',
            'font-weight:700;',
            '}',

            'body.morph-ui.morph-profile-family #morph-ui-hero .morph-hero-shade{',
            'background:linear-gradient(90deg,rgba(9,17,28,.94) 0%,rgba(9,17,28,.62) 34%,rgba(9,17,28,.10) 78%),',
            'linear-gradient(0deg,#0c1420 0%,rgba(12,20,32,.90) 8%,rgba(12,20,32,.12) 50%,rgba(12,20,32,0) 74%);',
            '}',

            '/* Force inner geometry to match outer card exactly */',
            'body.morph-ui .card__view,',
            'body.morph-ui .card__img,',
            'body.morph-ui .card__poster,',
            'body.morph-ui .card__preview,',
            'body.morph-ui .card__img img,',
            'body.morph-ui .card__view img,',
            'body.morph-ui .card__poster img,',
            'body.morph-ui .card__preview img{',
            'border-radius:var(--m-radius)!important;',
            '-webkit-border-radius:var(--m-radius)!important;',
            '}',

            'body.morph-ui.morph-radius-square .card__view,',
            'body.morph-ui.morph-radius-square .card__img,',
            'body.morph-ui.morph-radius-square .card__poster,',
            'body.morph-ui.morph-radius-square .card__preview,',
            'body.morph-ui.morph-radius-square .card__img img,',
            'body.morph-ui.morph-radius-square .card__view img,',
            'body.morph-ui.morph-radius-square .card__poster img,',
            'body.morph-ui.morph-radius-square .card__preview img{',
            'border-radius:0!important;',
            '-webkit-border-radius:0!important;',
            '}',

            '/* ===================================================== */',
            '/* CINEMA SHELVES                                          */',
            '/* ===================================================== */',

            '#morph-ui-hero .morph-hero-details{',
            'margin-top:.68em;',
            'font-size:.96em;',
            'font-weight:600;',
            'color:rgba(255,255,255,.74);',
            'letter-spacing:.015em;',
            '}',

            'body.morph-ui .items-line{',
            'position:relative;',
            'transition:opacity .22s ease,transform .22s ease,background .22s ease;',
            '}',

            'body.morph-ui .items-line__title{',
            'transition:opacity .18s ease,transform .18s ease,color .18s ease;',
            '}',

            'body.morph-ui.morph-spacing-tight .items-line{margin-bottom:-.15em!important;}',
            'body.morph-ui.morph-spacing-normal .items-line{margin-bottom:.45em!important;}',
            'body.morph-ui.morph-spacing-air .items-line{margin-bottom:1.25em!important;}',

            'body.morph-ui.morph-focussize-calm{--m-focus:1.025;}',
            'body.morph-ui.morph-focussize-normal{--m-focus:1.055;}',
            'body.morph-ui.morph-focussize-bold{--m-focus:1.085;}',

            '/* CLASSIC: keeps all shelves equally important */',
            'body.morph-ui.morph-rows-classic .items-line{opacity:1;}',

            '/* CINEMA: inactive shelves recede, active shelf comes forward */',
            'body.morph-ui.morph-rows-cinema .items-line{opacity:.72;}',
            'body.morph-ui.morph-rows-cinema .items-line.morph-row-active{opacity:1;}',
            'body.morph-ui.morph-rows-cinema .items-line.morph-row-active .items-line__title{',
            'color:#fff;',
            'transform:translateX(.16em);',
            '}',

            'body.morph-ui.morph-rows-cinema .items-line.morph-row-active .items-line__title:before{',
            'content:"";',
            'display:inline-block;',
            'width:.22em;',
            'height:.9em;',
            'margin-right:.48em;',
            'border-radius:.2em;',
            'vertical-align:-.08em;',
            'background:var(--m-accent);',
            '}',

            '/* GALLERY: each shelf becomes a soft panel */',
            'body.morph-ui.morph-rows-gallery .items-line{',
            'margin-left:.35em;',
            'margin-right:.35em;',
            'padding:.72em .72em .82em .72em;',
            'border-radius:1em;',
            'background:rgba(255,255,255,.025);',
            'border:1px solid rgba(255,255,255,.035);',
            '}',

            'body.morph-ui.morph-rows-gallery .items-line.morph-row-active{',
            'background:rgba(255,255,255,.055);',
            'border-color:rgba(255,255,255,.075);',
            '}',

            'body.morph-ui.morph-rows-gallery .items-line.morph-row-featured{',
            'background:linear-gradient(90deg,rgba(255,255,255,.045),rgba(255,255,255,.012));',
            '}',

            '/* SPOTLIGHT: strongest depth hierarchy */',
            'body.morph-ui.morph-rows-spotlight .items-line{',
            'opacity:.54;',
            'transform:scale(.992);',
            'transform-origin:left center;',
            '}',

            'body.morph-ui.morph-rows-spotlight .items-line.morph-row-active{',
            'opacity:1;',
            'transform:scale(1);',
            '}',

            'body.morph-ui.morph-rows-spotlight .items-line.morph-row-featured:not(.morph-row-active){',
            'opacity:.72;',
            '}',

            'body.morph-ui.morph-rows-spotlight .items-line.morph-row-active .items-line__title{',
            'font-size:1.12em;',
            'color:var(--m-accent);',
            '}',

            '/* The featured first visible shelf gets a slightly stronger heading */',
            'body.morph-ui .items-line.morph-row-featured .items-line__title{',
            'font-weight:750;',
            '}',

            '/* Subtle focus sheen without extra DOM */',
            'body.morph-ui .card.focus .card__view:after,',
            'body.morph-ui .card.selector.focus .card__view:after{',
            'content:"";',
            'position:absolute;',
            'left:0;top:0;right:0;bottom:0;',
            'pointer-events:none;',
            'background:linear-gradient(145deg,rgba(255,255,255,.08),rgba(255,255,255,0) 34%);',
            '}',

            '/* ===================================================== */',
            '/* MORPH UI 1.0 GLOBAL UPDATE                              */',
            '/* ===================================================== */',

            '/* Additional profile: OLED Black */',
            'body.morph-ui.morph-profile-oled{',
            '--m-bg:#000000;',
            '--m-panel:#08090b;',
            '--m-accent:#a894ff;',
            '--m-radius:.68em;',
            'background:#000!important;',
            '}',

            'body.morph-ui.morph-profile-oled,',
            'body.morph-ui.morph-profile-oled #app,',
            'body.morph-ui.morph-profile-oled .app{background:#000!important;}',

            'body.morph-ui.morph-profile-oled.morph-browse .menu{',
            'background:rgba(3,3,4,.97)!important;',
            'border-color:rgba(255,255,255,.07);',
            '}',

            'body.morph-ui.morph-profile-oled .card__view{',
            'background:#050506!important;',
            'border-color:rgba(255,255,255,.08);',
            '}',

            'body.morph-ui.morph-profile-oled #morph-ui-hero .morph-hero-shade{',
            'background:linear-gradient(90deg,rgba(0,0,0,.99) 0%,rgba(0,0,0,.76) 32%,rgba(0,0,0,.10) 76%),',
            'linear-gradient(0deg,#000 0%,rgba(0,0,0,.96) 8%,rgba(0,0,0,.12) 51%,rgba(0,0,0,0) 74%);',
            '}',

            '/* Additional profile: Aurora */',
            'body.morph-ui.morph-profile-aurora{',
            '--m-bg:#0b0d17;',
            '--m-panel:#15182a;',
            '--m-accent:#b68dff;',
            '--m-radius:1em;',
            '}',

            'body.morph-ui.morph-profile-aurora.morph-browse .menu{',
            'background:rgba(19,20,37,.91)!important;',
            'border-color:rgba(183,141,255,.16);',
            '}',

            'body.morph-ui.morph-profile-aurora .card.focus .card__view{',
            'box-shadow:0 0 0 .11em var(--m-accent),0 0 2.2em rgba(163,112,255,.20),0 1em 3em rgba(0,0,0,.42);',
            '}',

            '/* HERO LAYOUTS */',
            'body.morph-ui.morph-herostyle-cinema #morph-ui-hero .morph-hero-info{',
            'left:7em;bottom:8.7vh;width:48%;text-align:left;',
            '}',

            'body.morph-ui.morph-herostyle-cinema #morph-ui-hero .morph-hero-title{',
            'font-size:3.05em;',
            '}',

            'body.morph-ui.morph-herostyle-lounge #morph-ui-hero .morph-hero-info{',
            'left:7.2em;bottom:10vh;width:42%;text-align:left;',
            '}',

            'body.morph-ui.morph-herostyle-lounge #morph-ui-hero .morph-hero-label{',
            'font-size:.74em;letter-spacing:.22em;opacity:.78;',
            '}',

            'body.morph-ui.morph-herostyle-lounge #morph-ui-hero .morph-hero-title{',
            'font-size:2.65em;font-weight:600;line-height:1.06;',
            '}',

            'body.morph-ui.morph-herostyle-minimal #morph-ui-hero .morph-hero-info{',
            'left:7em;bottom:7.5vh;width:46%;',
            '}',

            'body.morph-ui.morph-herostyle-minimal #morph-ui-hero .morph-hero-label,',
            'body.morph-ui.morph-herostyle-minimal #morph-ui-hero .morph-hero-details{',
            'display:none!important;',
            '}',

            'body.morph-ui.morph-herostyle-minimal #morph-ui-hero .morph-hero-title{',
            'font-size:2.55em;',
            '}',

            'body.morph-ui.morph-herostyle-poster #morph-ui-hero .morph-hero-info{',
            'left:6.5em;bottom:6.8vh;width:38%;',
            'padding:1em 1.15em;',
            'background:rgba(8,10,14,.38);',
            'border:1px solid rgba(255,255,255,.09);',
            'border-radius:.85em;',
            '}',

            'body.morph-ui.morph-herostyle-poster #morph-ui-hero .morph-hero-title{font-size:2.45em;}',

            '/* HERO SHADE */',
            'body.morph-ui.morph-heroshade-soft #morph-ui-hero .morph-hero-shade{',
            'opacity:.72;',
            '}',

            'body.morph-ui.morph-heroshade-balanced #morph-ui-hero .morph-hero-shade{opacity:1;}',

            'body.morph-ui.morph-heroshade-deep #morph-ui-hero .morph-hero-shade{',
            'background:linear-gradient(90deg,rgba(5,6,9,.99) 0%,rgba(5,6,9,.83) 35%,rgba(5,6,9,.18) 77%),',
            'linear-gradient(0deg,var(--m-bg) 0%,rgba(5,6,9,.96) 10%,rgba(5,6,9,.22) 52%,rgba(5,6,9,0) 74%);',
            '}',

            '/* MENU STYLES */',
            'body.morph-ui.morph-browse.morph-menustyle-float .menu{',
            'margin:.55em 0 .55em .55em;border-radius:1em;',
            '}',

            'body.morph-ui.morph-browse.morph-menustyle-dock .menu{',
            'margin:0!important;',
            'border-radius:0!important;',
            'border-top:0!important;border-bottom:0!important;border-left:0!important;',
            'box-shadow:.8em 0 2.5em rgba(0,0,0,.24);',
            '}',

            'body.morph-ui.morph-browse.morph-menustyle-rail .menu{',
            'margin:.8em 0 .8em .45em;',
            'border-radius:1.35em;',
            '}',

            'body.morph-ui.morph-browse.morph-menustyle-rail .menu__item{',
            'margin:.06em .25em;',
            'border-radius:1em!important;',
            '}',

            'body.morph-ui.morph-browse.morph-menustyle-rail .menu__text{',
            'opacity:.36;',
            '}',

            'body.morph-ui.morph-browse.morph-menustyle-rail .menu__item.focus .menu__text{opacity:1;}',

            'body.morph-ui.morph-browse.morph-menustyle-minimal .menu{',
            'margin:0!important;',
            'border-radius:0!important;',
            'background:rgba(8,10,14,.72)!important;',
            'border-color:transparent;',
            'box-shadow:none;',
            '}',

            '/* IMAGE GRADING */',
            'body.morph-ui.morph-grade-neutral #morph-ui-hero .morph-hero-image,',
            'body.morph-ui.morph-grade-neutral .card__img,',
            'body.morph-ui.morph-grade-neutral .card img{filter:none;}',

            'body.morph-ui.morph-grade-cinema #morph-ui-hero .morph-hero-image{',
            'filter:saturate(.82) contrast(1.08) brightness(.88);',
            '}',

            'body.morph-ui.morph-grade-cinema .card__img,',
            'body.morph-ui.morph-grade-cinema .card img{filter:saturate(.90) contrast(1.03);}',

            'body.morph-ui.morph-grade-vivid #morph-ui-hero .morph-hero-image{',
            'filter:saturate(1.18) contrast(1.05);',
            '}',

            'body.morph-ui.morph-grade-vivid .card__img,',
            'body.morph-ui.morph-grade-vivid .card img{filter:saturate(1.10);}',

            'body.morph-ui.morph-grade-soft #morph-ui-hero .morph-hero-image{',
            'filter:saturate(.76) brightness(.90) contrast(.98);',
            '}',

            'body.morph-ui.morph-grade-soft .card__img,',
            'body.morph-ui.morph-grade-soft .card img{filter:saturate(.82) brightness(.96);}',

            '/* BADGES */',
            'body.morph-ui.morph-badges-compact .card__vote,',
            'body.morph-ui.morph-badges-compact .card__age,',
            'body.morph-ui.morph-badges-compact .card__type,',
            'body.morph-ui.morph-badges-compact .card__quality{',
            'font-size:.78em!important;',
            'padding:.18em .38em!important;',
            '}',

            'body.morph-ui.morph-badges-minimal .card__age,',
            'body.morph-ui.morph-badges-minimal .card__type,',
            'body.morph-ui.morph-badges-minimal .card__quality{display:none!important;}',

            'body.morph-ui.morph-badges-hidden .card__vote,',
            'body.morph-ui.morph-badges-hidden .card__age,',
            'body.morph-ui.morph-badges-hidden .card__type,',
            'body.morph-ui.morph-badges-hidden .card__quality{display:none!important;}',

            '/* TYPOGRAPHY */',
            'body.morph-ui.morph-titles-compact .card__title{',
            'font-size:.90em!important;font-weight:500;margin-top:.40em;',
            '}',

            'body.morph-ui.morph-titles-compact .items-line__title{',
            'font-size:.92em!important;letter-spacing:.035em;',
            '}',

            'body.morph-ui.morph-titles-bold .card__title{',
            'font-size:1.03em!important;font-weight:700;',
            '}',

            'body.morph-ui.morph-titles-bold .items-line__title{',
            'font-size:1.16em!important;font-weight:800;letter-spacing:-.01em;',
            '}',

            '/* DETAIL PAGE */',
            'body.morph-ui.morph-detailstyle-cinema .full-start__background,',
            'body.morph-ui.morph-detailstyle-cinema .full-start-new__background{',
            'filter:saturate(.84) contrast(1.08) brightness(.88);',
            '}',

            'body.morph-ui.morph-detailstyle-cinema .full-start__button,',
            'body.morph-ui.morph-detailstyle-cinema .full-start-new__button{',
            'border-radius:.45em!important;',
            '}',

            'body.morph-ui.morph-detailstyle-clean .full-start__background,',
            'body.morph-ui.morph-detailstyle-clean .full-start-new__background{',
            'filter:saturate(.72) brightness(.80);',
            '}',

            'body.morph-ui.morph-detailstyle-clean .full-start__button,',
            'body.morph-ui.morph-detailstyle-clean .full-start-new__button{',
            'background:rgba(255,255,255,.08)!important;',
            'border:1px solid rgba(255,255,255,.12)!important;',
            '}',

            '/* CARD DEPTH */',
            'body.morph-ui.morph-shadow-flat .card__view{box-shadow:none!important;}',

            'body.morph-ui.morph-shadow-soft .card__view{',
            'box-shadow:0 .35em 1.2em rgba(0,0,0,.20);',
            '}',

            'body.morph-ui.morph-shadow-deep .card__view{',
            'box-shadow:0 .75em 2.2em rgba(0,0,0,.36);',
            '}',

            'body.morph-ui.morph-shadow-deep .card.focus .card__view{',
            'box-shadow:0 0 0 .11em var(--m-accent),0 1.35em 3.8em rgba(0,0,0,.58);',
            '}',

            '/* HALO FOCUS */',
            'body.morph-ui.morph-focus-halo .card.focus .card__view,',
            'body.morph-ui.morph-focus-halo .card.selector.focus .card__view{',
            'box-shadow:0 0 0 .10em var(--m-accent),0 0 1.8em rgba(143,200,255,.24),0 1em 2.8em rgba(0,0,0,.42);',
            '}',

            '/* AMBIENT BACKGROUND */',
            'body.morph-ui.morph-ambient #app,',
            'body.morph-ui.morph-ambient .app{',
            'background-image:radial-gradient(circle at 82% 12%,rgba(110,96,255,.10),rgba(0,0,0,0) 28%),',
            'radial-gradient(circle at 16% 78%,rgba(73,181,255,.07),rgba(0,0,0,0) 30%)!important;',
            'background-color:var(--m-bg)!important;',
            '}',

            'body.morph-ui.morph-profile-family.morph-ambient #app,',
            'body.morph-ui.morph-profile-family.morph-ambient .app{',
            'background-image:radial-gradient(circle at 82% 12%,rgba(61,190,255,.12),rgba(0,0,0,0) 30%),',
            'radial-gradient(circle at 15% 75%,rgba(98,116,255,.08),rgba(0,0,0,0) 32%)!important;',
            '}',

            'body.morph-ui.morph-profile-aurora.morph-ambient #app,',
            'body.morph-ui.morph-profile-aurora.morph-ambient .app{',
            'background-image:radial-gradient(circle at 78% 10%,rgba(180,105,255,.17),rgba(0,0,0,0) 29%),',
            'radial-gradient(circle at 15% 76%,rgba(48,194,255,.12),rgba(0,0,0,0) 33%)!important;',
            '}',

            '/* PROGRESS / WATCHED UI, when present in current LAMPA build */',
            'body.morph-ui .card__progress,',
            'body.morph-ui .card__progress-bar{',
            'height:.22em!important;',
            'border-radius:.3em!important;',
            'overflow:hidden;',
            '}',

            'body.morph-ui .card__progress div,',
            'body.morph-ui .card__progress-bar div{',
            'background:var(--m-accent)!important;',
            '}',

            '/* SHOWCASE: make Theater immediately distinguishable */',
            'body.morph-ui.morph-profile-binge.morph-rows-spotlight .items-line.morph-row-active{',
            'padding-top:.22em;',
            'padding-bottom:.30em;',
            '}',

            'body.morph-ui.morph-profile-binge.morph-rows-spotlight .items-line.morph-row-active .items-line__title{',
            'font-size:1.22em!important;',
            'letter-spacing:-.015em;',
            '}',

            'body.morph-ui.morph-profile-binge.morph-rows-spotlight .card.focus .card__view{',
            'transform:scale(var(--m-focus));',
            'box-shadow:0 0 0 .12em var(--m-accent),0 0 2.3em rgba(229,75,75,.16),0 1.4em 4em rgba(0,0,0,.62);',
            '}',

            'body.morph-ui.morph-profile-binge.morph-ambient #app,',
            'body.morph-ui.morph-profile-binge.morph-ambient .app{',
            'background-image:radial-gradient(circle at 78% 10%,rgba(190,42,58,.10),rgba(0,0,0,0) 28%),',
            'radial-gradient(circle at 18% 82%,rgba(86,74,170,.07),rgba(0,0,0,0) 31%)!important;',
            'background-color:var(--m-bg)!important;',
            '}',

            '/* LOW POWER MODE for older LG webOS */',
            'body.morph-ui.morph-low-power #morph-ui-hero .morph-hero-image,',
            'body.morph-ui.morph-low-power .card__img,',
            'body.morph-ui.morph-low-power .card img,',
            'body.morph-ui.morph-low-power .full-start__background,',
            'body.morph-ui.morph-low-power .full-start-new__background{filter:none!important;}',

            'body.morph-ui.morph-low-power .card__view,',
            'body.morph-ui.morph-low-power .menu{box-shadow:none!important;}',

            'body.morph-ui.morph-low-power #app,',
            'body.morph-ui.morph-low-power .app{background-image:none!important;}',

            'body.morph-ui.morph-low-power *,',
            'body.morph-ui.morph-low-power *:before,',
            'body.morph-ui.morph-low-power *:after{',
            'transition-duration:.06s!important;',
            'animation-duration:.06s!important;',
            '}',

            '/* ===================================================== */',
            '/* GLOBAL THEMES 2.5                                      */',
            '/* Theme layer sits AFTER manual styles.                   */',
            '/* It changes visual language, not stored manual values.  */',
            '/* ===================================================== */',

            '/* CUSTOM: deliberately no additional overrides */',

            '/* ----------------------------------------------------- */',
            '/* NETFLIX · CINEMA RED                                  */',
            '/* ----------------------------------------------------- */',

            'body.morph-ui.morph-global-netflix{',
            '--nf-red:#e50914;',
            '--nf-black:#050505;',
            '--nf-bg:#141414;',
            'background:#141414!important;',
            '}',

            'body.morph-ui.morph-global-netflix,',
            'body.morph-ui.morph-global-netflix #app,',
            'body.morph-ui.morph-global-netflix .app{',
            'background:#141414!important;',
            '}',

            'body.morph-ui.morph-global-netflix .head{',
            'background:linear-gradient(180deg,rgba(0,0,0,.96),rgba(0,0,0,.58) 61%,rgba(0,0,0,0))!important;',
            'min-height:4.1em;',
            '}',

            'body.morph-ui.morph-global-netflix .head:before{',
            'content:"MORPHFLIX";',
            'display:block;',
            'position:absolute;',
            'left:1.05em;',
            'top:.52em;',
            'font-size:1.36em;',
            'font-weight:900;',
            'letter-spacing:.07em;',
            'color:var(--nf-red);',
            'text-shadow:0 .1em .4em rgba(0,0,0,.5);',
            '}',

            'body.morph-ui.morph-global-netflix.morph-browse .menu{',
            'background:linear-gradient(90deg,rgba(0,0,0,.97),rgba(0,0,0,.83) 70%,rgba(0,0,0,0))!important;',
            'border-color:transparent!important;',
            'box-shadow:none!important;',
            '}',

            'body.morph-ui.morph-global-netflix.morph-browse .menu__item{',
            'border-radius:.12em!important;',
            '}',

            'body.morph-ui.morph-global-netflix.morph-browse .menu__item.focus,',
            'body.morph-ui.morph-global-netflix.morph-browse .menu__item.selector.focus{',
            'background:rgba(255,255,255,.10)!important;',
            'box-shadow:inset .22em 0 0 var(--nf-red);',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero{',
            'height:70vh;',
            'background:#000;',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero .morph-hero-image{',
            'background-position:center 19%;',
            'filter:saturate(.83) contrast(1.08) brightness(.80);',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero .morph-hero-shade{',
            'background:linear-gradient(90deg,rgba(0,0,0,.97) 0%,rgba(0,0,0,.76) 31%,rgba(0,0,0,.23) 64%,rgba(0,0,0,.04) 100%),',
            'linear-gradient(0deg,#141414 0%,rgba(20,20,20,.98) 8%,rgba(20,20,20,.22) 48%,rgba(20,20,20,0) 72%);',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero .morph-hero-info{',
            'left:4.5em;',
            'bottom:10.5vh;',
            'width:42%;',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero .morph-hero-label{',
            'color:var(--nf-red);',
            'font-size:.75em;',
            'font-weight:900;',
            'letter-spacing:.17em;',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero .morph-hero-title{',
            'font-size:3.45em;',
            'font-weight:850;',
            'line-height:.98;',
            'letter-spacing:-.032em;',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero .morph-hero-details{',
            'color:#fff;',
            'font-weight:650;',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero .morph-hero-meta{',
            'display:inline-block;',
            'margin-top:1.05em;',
            'padding:.58em 1.05em;',
            'background:#fff;',
            'color:#000;',
            'border-radius:.18em;',
            'font-weight:800;',
            'text-shadow:none;',
            '}',

            'body.morph-ui.morph-global-netflix #morph-ui-hero:before{',
            'content:"▶";',
            'position:absolute;',
            'z-index:3;',
            'right:28%;',
            'top:43%;',
            'width:1.62em;',
            'height:1.62em;',
            'line-height:1.62em;',
            'text-align:center;',
            'font-size:2.35em;',
            'padding-left:.07em;',
            'border:.075em solid rgba(255,255,255,.92);',
            'border-radius:50%;',
            'color:#fff;',
            'background:rgba(0,0,0,.30);',
            'text-shadow:0 .08em .25em #000;',
            '}',

            'body.morph-ui.morph-global-netflix.morph-browse.morph-hero-active .activity__body{',
            'padding-top:43vh;',
            '}',

            'body.morph-ui.morph-global-netflix .items-line__title{',
            'font-size:1.12em!important;',
            'font-weight:800!important;',
            'color:#e5e5e5!important;',
            'letter-spacing:-.012em;',
            '}',

            'body.morph-ui.morph-global-netflix .items-line.morph-row-active .items-line__title{',
            'color:#fff!important;',
            '}',

            'body.morph-ui.morph-global-netflix.morph-browse .card{',
            'width:13.8em!important;',
            '}',

            'body.morph-ui.morph-global-netflix.morph-browse .card__view{',
            'height:7.75em!important;',
            'background:#242424!important;',
            'border-color:rgba(255,255,255,.04)!important;',
            'box-shadow:0 .45em 1.4em rgba(0,0,0,.34);',
            '}',

            'body.morph-ui.morph-global-netflix.morph-browse .card__img,',
            'body.morph-ui.morph-global-netflix.morph-browse .card__poster,',
            'body.morph-ui.morph-global-netflix.morph-browse .card__preview,',
            'body.morph-ui.morph-global-netflix.morph-browse .card__img img,',
            'body.morph-ui.morph-global-netflix.morph-browse .card__view img,',
            'body.morph-ui.morph-global-netflix.morph-browse .card__poster img,',
            'body.morph-ui.morph-global-netflix.morph-browse .card__preview img{',
            'width:100%!important;',
            'height:100%!important;',
            'object-fit:cover!important;',
            '}',

            'body.morph-ui.morph-global-netflix .card.focus .card__view,',
            'body.morph-ui.morph-global-netflix .card.selector.focus .card__view{',
            'border-color:rgba(255,255,255,.36)!important;',
            'box-shadow:0 0 0 .07em rgba(255,255,255,.30),0 1.15em 3.1em rgba(0,0,0,.68)!important;',
            '}',

            'body.morph-ui.morph-global-netflix .card__title{',
            'color:#d7d7d7!important;',
            'font-weight:650!important;',
            '}',

            'body.morph-ui.morph-global-netflix .card.focus .card__title{color:#fff!important;}',

            'body.morph-ui.morph-global-netflix .card__progress div,',
            'body.morph-ui.morph-global-netflix .card__progress-bar div{',
            'background:var(--nf-red)!important;',
            '}',

            'body.morph-ui.morph-global-netflix .card__vote,',
            'body.morph-ui.morph-global-netflix .card__age,',
            'body.morph-ui.morph-global-netflix .card__type,',
            'body.morph-ui.morph-global-netflix .card__quality{',
            'background:rgba(0,0,0,.78)!important;',
            'border-color:rgba(255,255,255,.18)!important;',
            'border-radius:.12em!important;',
            '}',

            'body.morph-ui.morph-global-netflix .full-start__background,',
            'body.morph-ui.morph-global-netflix .full-start-new__background{',
            'filter:saturate(.82) contrast(1.08) brightness(.76);',
            '}',

            'body.morph-ui.morph-global-netflix .full-start__button,',
            'body.morph-ui.morph-global-netflix .full-start-new__button,',
            'body.morph-ui.morph-global-netflix .simple-button{',
            'border-radius:.16em!important;',
            'font-weight:800!important;',
            '}',

            'body.morph-ui.morph-global-netflix .full-start__button.focus,',
            'body.morph-ui.morph-global-netflix .full-start-new__button.focus,',
            'body.morph-ui.morph-global-netflix .simple-button.focus{',
            'background:#fff!important;',
            'color:#000!important;',
            '}',

            'body.morph-ui.morph-global-netflix.settings--open .settings__content{',
            'background:#111!important;',
            'color:#fff!important;',
            '}',

            'body.morph-ui.morph-global-netflix .settings-param.focus,',
            'body.morph-ui.morph-global-netflix .settings-param.selector.focus,',
            'body.morph-ui.morph-global-netflix .selectbox-item.focus,',
            'body.morph-ui.morph-global-netflix .selectbox__item.focus{',
            'background:#292929!important;',
            'box-shadow:inset .22em 0 0 var(--nf-red)!important;',
            '}',

            'body.morph-ui.morph-global-netflix .selectbox__content,',
            'body.morph-ui.morph-global-netflix .modal__content,',
            'body.morph-ui.morph-global-netflix .modal__body{',
            'background:#181818!important;',
            'border-color:rgba(255,255,255,.10)!important;',
            '}',

            '/* ----------------------------------------------------- */',
            '/* APPLE TV · BLACK GLASS                                */',
            '/* ----------------------------------------------------- */',

            'body.morph-ui.morph-global-appletv{',
            '--atv-bg:#08090b;',
            'background:#08090b!important;',
            '}',

            'body.morph-ui.morph-global-appletv,',
            'body.morph-ui.morph-global-appletv #app,',
            'body.morph-ui.morph-global-appletv .app{background:#08090b!important;}',

            'body.morph-ui.morph-global-appletv .head{',
            'background:linear-gradient(180deg,rgba(8,9,11,.86),rgba(8,9,11,.12))!important;',
            '}',

            'body.morph-ui.morph-global-appletv.morph-browse .menu{',
            'background:rgba(18,20,25,.84)!important;',
            'border:1px solid rgba(255,255,255,.11)!important;',
            'border-radius:1.15em!important;',
            '}',

            'body.morph-ui.morph-global-appletv #morph-ui-hero .morph-hero-image{',
            'filter:saturate(.78) brightness(.86);',
            '}',

            'body.morph-ui.morph-global-appletv #morph-ui-hero .morph-hero-title{',
            'font-weight:600;',
            'letter-spacing:-.024em;',
            '}',

            'body.morph-ui.morph-global-appletv .card__view{',
            'border-color:rgba(255,255,255,.13)!important;',
            'box-shadow:0 .65em 2.1em rgba(0,0,0,.28)!important;',
            '}',

            'body.morph-ui.morph-global-appletv .settings__content{background:#101216!important;}',

            '/* ----------------------------------------------------- */',
            '/* PRIME VIDEO · DEEP BLUE                               */',
            '/* ----------------------------------------------------- */',

            'body.morph-ui.morph-global-prime{',
            '--prime-bg:#07131d;',
            'background:#07131d!important;',
            '}',

            'body.morph-ui.morph-global-prime,',
            'body.morph-ui.morph-global-prime #app,',
            'body.morph-ui.morph-global-prime .app{background:#07131d!important;}',

            'body.morph-ui.morph-global-prime .head{',
            'background:linear-gradient(180deg,rgba(3,13,21,.96),rgba(3,13,21,.28))!important;',
            '}',

            'body.morph-ui.morph-global-prime.morph-browse .menu{',
            'background:rgba(8,25,37,.94)!important;',
            'border-color:rgba(62,168,226,.16)!important;',
            '}',

            'body.morph-ui.morph-global-prime #morph-ui-hero .morph-hero-shade{',
            'background:linear-gradient(90deg,rgba(5,18,28,.97),rgba(5,18,28,.68) 38%,rgba(5,18,28,.06) 79%),',
            'linear-gradient(0deg,#07131d 0%,rgba(7,19,29,.92) 10%,rgba(7,19,29,0) 66%);',
            '}',

            'body.morph-ui.morph-global-prime .card__view{',
            'background:#102330!important;',
            'border-color:rgba(85,177,226,.10)!important;',
            '}',

            'body.morph-ui.morph-global-prime .settings__content{background:#0b1923!important;}',

            '/* ----------------------------------------------------- */',
            '/* PLEX · DARK AMBER                                     */',
            '/* ----------------------------------------------------- */',

            'body.morph-ui.morph-global-plex{',
            '--plex-bg:#101010;',
            'background:#101010!important;',
            '}',

            'body.morph-ui.morph-global-plex,',
            'body.morph-ui.morph-global-plex #app,',
            'body.morph-ui.morph-global-plex .app{background:#101010!important;}',

            'body.morph-ui.morph-global-plex .head{',
            'background:linear-gradient(180deg,rgba(10,10,10,.96),rgba(10,10,10,.20))!important;',
            '}',

            'body.morph-ui.morph-global-plex.morph-browse .menu{',
            'background:rgba(19,19,19,.94)!important;',
            'border-color:rgba(229,160,38,.14)!important;',
            '}',

            'body.morph-ui.morph-global-plex .items-line.morph-row-active .items-line__title{',
            'color:#e5a026!important;',
            '}',

            'body.morph-ui.morph-global-plex .card.focus .card__view{',
            'border-color:#e5a026!important;',
            'box-shadow:0 0 0 .08em #e5a026,0 1em 2.8em rgba(0,0,0,.46)!important;',
            '}',

            'body.morph-ui.morph-global-plex .settings__content{background:#151515!important;}',

            '/* SETTINGS NAVIGATION QUALITY-OF-LIFE */',
            'body.morph-ui .settings-param{',
            'transition:background .12s ease,box-shadow .12s ease,transform .12s ease!important;',
            '}',

            'body.morph-ui .settings-param.focus,',
            'body.morph-ui .settings-param.selector.focus{',
            'transform:translateX(.10em);',
            '}',

            'body.morph-ui .settings-param__descr{',
            'opacity:.72;',
            '}',

            'body.morph-ui .settings-param.focus .settings-param__descr,',
            'body.morph-ui .settings-param.selector.focus .settings-param__descr{',
            'opacity:1;',
            '}',

            'body.morph-ui.morph-no-motion *,',
            'body.morph-ui.morph-no-motion *:before,',
            'body.morph-ui.morph-no-motion *:after{',
            'transition-duration:.001ms!important;',
            'animation-duration:.001ms!important;',
            '}',

            '@media (max-height:760px){',
            '#morph-ui-hero .morph-hero-title{font-size:2.25em;}',
            '#morph-ui-hero .morph-hero-info{left:6em;bottom:7vh;}',
            '}'
        ].join('');
    }

    function injectStyle() {
        removeNode(document.getElementById(STYLE_ID));

        var style = document.createElement('style');
        style.id = STYLE_ID;
        style.type = 'text/css';

        var rules = css();

        if (style.styleSheet) style.styleSheet.cssText = rules;
        else style.appendChild(document.createTextNode(rules));

        var head = document.getElementsByTagName('head')[0];
        if (head) head.appendChild(style);
    }

    function createHero() {
        removeNode(document.getElementById(HERO_ID));

        var hero = document.createElement('div');
        hero.id = HERO_ID;
        hero.innerHTML =
            '<div class="morph-hero-image"></div>' +
            '<div class="morph-hero-shade"></div>' +
            '<div class="morph-hero-info">' +
                '<div class="morph-hero-label">В ФОКУСЕ</div>' +
                '<div class="morph-hero-title"></div>' +
                '<div class="morph-hero-details"></div>' +
                '<div class="morph-hero-meta">OK · открыть</div>' +
            '</div>';

        if (document.body.firstChild) document.body.insertBefore(hero, document.body.firstChild);
        else document.body.appendChild(hero);

        state.hero = hero;
    }

    function isDetail() {
        try {
            return !!document.querySelector('.full-start,.full-start-new');
        } catch (e) {
            return false;
        }
    }

    function isOverlay() {
        var body = document.body;
        if (!body || !body.classList) return false;

        try {
            if (body.classList.contains('settings--open')) return true;
            if (body.classList.contains('selectbox--open')) return true;
            if (body.classList.contains('modal--open')) return true;
            if (body.classList.contains('keyboard-input--visible')) return true;
        } catch (e) {}

        return false;
    }

    function visibleCardsCount() {
        var cards, i, r, count = 0;

        try {
            cards = document.querySelectorAll('.card');
        } catch (e) {
            return 0;
        }

        for (i = 0; i < cards.length; i++) {
            try {
                r = cards[i].getBoundingClientRect();
                if (r.width > 20 && r.height > 20 &&
                    r.right > 0 && r.bottom > 0 &&
                    r.left < window.innerWidth && r.top < window.innerHeight) {
                    count++;
                    if (count >= 2) return count;
                }
            } catch (e2) {}
        }

        return count;
    }

    function updateMode() {
        if (!document.body) return;

        removeClass(document.body, 'morph-browse');
        removeClass(document.body, 'morph-detail');
        removeClass(document.body, 'morph-overlay');

        if (isOverlay()) {
            addClass(document.body, 'morph-overlay');
            removeClass(document.body, 'morph-hero-active');
            return;
        }

        if (isDetail()) {
            addClass(document.body, 'morph-detail');
            removeClass(document.body, 'morph-hero-active');
            return;
        }

        if (visibleCardsCount() >= 2) {
            addClass(document.body, 'morph-browse');
        }
    }

    function findImage(card) {
        var selectors = [
            '.card__img img',
            '.card__view img',
            '.card__img',
            '.card__view',
            'img'
        ];

        var i, el, src, bg, match;

        if (!card) return '';

        for (i = 0; i < selectors.length; i++) {
            try {
                el = card.querySelector(selectors[i]);
            } catch (e) {
                el = null;
            }

            if (!el) continue;

            try {
                if (el.getAttribute) {
                    src = el.getAttribute('data-src') ||
                          el.getAttribute('data-original') ||
                          el.getAttribute('src');

                    if (src && src.indexOf('data:image') !== 0) return src;
                }
            } catch (e2) {}

            try {
                if (window.getComputedStyle) {
                    bg = window.getComputedStyle(el).backgroundImage;
                    if (bg && bg !== 'none') {
                        match = bg.match(/url\(["']?(.*?)["']?\)/);
                        if (match && match[1]) return match[1];
                    }
                }
            } catch (e3) {}
        }

        return '';
    }

    function findTitle(card) {
        var selectors = ['.card__title','.card__name','.card__text'];
        var i, el, txt;

        if (!card) return '';

        for (i = 0; i < selectors.length; i++) {
            try { el = card.querySelector(selectors[i]); }
            catch (e) { el = null; }

            if (!el) continue;

            txt = String(el.textContent || '');
            txt = txt.replace(/\s+/g, ' ');
            txt = txt.replace(/^\s+|\s+$/g, '');

            if (txt) return txt;
        }

        try { return card.getAttribute('title') || ''; }
        catch (e2) { return ''; }
    }

    function findHeroDetails(card) {
        var selectors = [
            '.card__vote',
            '.card__year',
            '.card__quality',
            '.card__type',
            '.card__age'
        ];
        var result = [];
        var i, el, txt;

        if (!card) return '';

        for (i = 0; i < selectors.length; i++) {
            try { el = card.querySelector(selectors[i]); }
            catch (e) { el = null; }

            if (!el) continue;

            txt = String(el.textContent || '');
            txt = txt.replace(/\s+/g, ' ');
            txt = txt.replace(/^\s+|\s+$/g, '');

            if (txt && result.indexOf(txt) < 0) result.push(txt);
            if (result.length >= 3) break;
        }

        return result.join('  ·  ');
    }

    function focusedCard() {
        var list, i, r;

        try {
            list = document.querySelectorAll('.card.focus,.card.selector.focus,.selector.focus.card');
        } catch (e) {
            return null;
        }

        for (i = 0; i < list.length; i++) {
            try {
                r = list[i].getBoundingClientRect();
                if (r.width > 0 && r.height > 0) return list[i];
            } catch (e2) {
                return list[i];
            }
        }

        return null;
    }

    function updateRows(card) {
        var rows, i, row, rect, firstVisible = null;

        try {
            rows = document.querySelectorAll('.items-line');
        } catch (e) {
            return;
        }

        for (i = 0; i < rows.length; i++) {
            removeClass(rows[i], 'morph-row-active');
            removeClass(rows[i], 'morph-row-featured');

            if (!firstVisible) {
                try {
                    rect = rows[i].getBoundingClientRect();
                    if (rect.width > 40 && rect.height > 40 &&
                        rect.bottom > 0 && rect.top < window.innerHeight) {
                        firstVisible = rows[i];
                    }
                } catch (e2) {}
            }
        }

        if (firstVisible) {
            addClass(firstVisible, 'morph-row-featured');
            state.featuredRow = firstVisible;
        }

        row = parentWithClass(card, 'items-line');

        if (row) {
            addClass(row, 'morph-row-active');
            state.activeRow = row;
        }
    }

    function updateHero(card) {
        var image, title, details, imageEl, titleEl, detailsEl;

        updateRows(card);

        if (!yes(get('morph_ui_hero', true))) {
            removeClass(document.body, 'morph-hero-active');
            return;
        }

        updateMode();

        if (!document.body.classList.contains('morph-browse')) {
            removeClass(document.body, 'morph-hero-active');
            return;
        }

        if (!card) return;

        image = findImage(card);
        if (!image) return;

        title = findTitle(card) || 'Выбранный материал';
        details = findHeroDetails(card);

        if (!state.hero) createHero();

        try {
            imageEl = state.hero.querySelector('.morph-hero-image');
            titleEl = state.hero.querySelector('.morph-hero-title');
            detailsEl = state.hero.querySelector('.morph-hero-details');

            if (imageEl) {
                imageEl.style.backgroundImage =
                    'url("' + String(image).replace(/"/g, '%22') + '")';
            }

            if (titleEl) titleEl.textContent = title;

            if (detailsEl) {
                detailsEl.textContent = details;
                detailsEl.style.display =
                    yes(get('morph_ui_hero_info', true)) && details ? 'block' : 'none';
            }
        } catch (e) {}

        state.lastCard = card;
        addClass(document.body, 'morph-hero-active');
    }

    function scan() {
        if (state.timer) clearTimeout(state.timer);

        state.timer = setTimeout(function () {
            var card;

            state.timer = null;

            try {
                updateMode();

                if (!document.body.classList.contains('morph-browse')) {
                    removeClass(document.body, 'morph-hero-active');
                    return;
                }

                card = focusedCard();

                if (card) {
                    updateRows(card);
                    updateHero(card);
                } else if (state.lastCard && document.documentElement.contains(state.lastCard)) {
                    updateRows(state.lastCard);
                    updateHero(state.lastCard);
                } else {
                    updateRows(null);
                }
            } catch (e) {
                log('scan error');
            }
        }, 40);
    }

    function observe() {
        if (!window.MutationObserver) {
            setInterval(scan, 600);
            return;
        }

        try {
            state.observer = new MutationObserver(function (mutations) {
                var i, m, t;

                for (i = 0; i < mutations.length; i++) {
                    m = mutations[i];

                    if (m.type === 'childList') {
                        scan();
                        return;
                    }

                    if (m.type === 'attributes') {
                        t = m.target;

                        if (t === document.body) {
                            scan();
                            return;
                        }

                        if (t && t.classList) {
                            if (t.classList.contains('card') ||
                                t.classList.contains('activity') ||
                                t.classList.contains('focus')) {
                                scan();
                                return;
                            }
                        }
                    }
                }
            });

            state.observer.observe(document.body, {
                subtree: true,
                childList: true,
                attributes: true,
                attributeFilter: ['class','src','style']
            });
        } catch (e) {
            setInterval(scan, 600);
        }
    }

    function clearProfileClasses() {
        if (!document.body || !document.body.className) return;

        try {
            var list = String(document.body.className).split(/\s+/);
            var keep = [];
            var i;

            for (i = 0; i < list.length; i++) {
                if (list[i].indexOf('morph-') !== 0) keep.push(list[i]);
            }

            document.body.className = keep.join(' ');
        } catch (e) {}
    }

    function applyQuickPreset(name) {
        if (!name || name === 'custom') return;

        /*
          Presets only write existing safe visual settings.
          They do not touch Safe Mode, plugin loading or LAMPA internals.
        */
        if (name === 'theater') {
            set('morph_ui_profile', 'binge');
            set('morph_ui_layout', 'cinema');
            set('morph_ui_rows', 'spotlight');
            set('morph_ui_spacing', 'air');
            set('morph_ui_focus_size', 'bold');
            set('morph_ui_focus', 'lift');
            set('morph_ui_radius', 'soft');
            set('morph_ui_accent', 'rose');
            set('morph_ui_topbar', 'minimal');
            set('morph_ui_hero', true);
            set('morph_ui_hero_info', true);
            set('morph_ui_hero_style', 'cinema');
            set('morph_ui_hero_shade', 'deep');
            set('morph_ui_menu_style', 'rail');
            set('morph_ui_grade', 'cinema');
            set('morph_ui_badges', 'compact');
            set('morph_ui_titles', 'bold');
            set('morph_ui_detail_style', 'cinema');
            set('morph_ui_shadow', 'deep');
            set('morph_ui_ambient', true);
            set('morph_ui_low_power', false);
        } else if (name === 'lounge') {
            set('morph_ui_profile', 'luxe');
            set('morph_ui_layout', 'streaming');
            set('morph_ui_rows', 'cinema');
            set('morph_ui_spacing', 'air');
            set('morph_ui_focus_size', 'calm');
            set('morph_ui_focus', 'clean');
            set('morph_ui_radius', 'round');
            set('morph_ui_accent', 'ice');
            set('morph_ui_topbar', 'glass');
            set('morph_ui_hero', true);
            set('morph_ui_hero_info', true);
            set('morph_ui_hero_style', 'lounge');
            set('morph_ui_hero_shade', 'soft');
            set('morph_ui_menu_style', 'float');
            set('morph_ui_grade', 'soft');
            set('morph_ui_badges', 'minimal');
            set('morph_ui_titles', 'normal');
            set('morph_ui_detail_style', 'clean');
            set('morph_ui_shadow', 'soft');
            set('morph_ui_ambient', true);
            set('morph_ui_low_power', false);
        } else if (name === 'oled') {
            set('morph_ui_profile', 'oled');
            set('morph_ui_layout', 'streaming');
            set('morph_ui_rows', 'cinema');
            set('morph_ui_spacing', 'normal');
            set('morph_ui_focus_size', 'normal');
            set('morph_ui_focus', 'halo');
            set('morph_ui_radius', 'soft');
            set('morph_ui_accent', 'violet');
            set('morph_ui_topbar', 'minimal');
            set('morph_ui_hero', true);
            set('morph_ui_hero_info', true);
            set('morph_ui_hero_style', 'cinema');
            set('morph_ui_hero_shade', 'deep');
            set('morph_ui_menu_style', 'minimal');
            set('morph_ui_grade', 'vivid');
            set('morph_ui_badges', 'compact');
            set('morph_ui_titles', 'normal');
            set('morph_ui_detail_style', 'cinema');
            set('morph_ui_shadow', 'flat');
            set('morph_ui_ambient', false);
            set('morph_ui_low_power', false);
        } else if (name === 'catalog') {
            set('morph_ui_profile', 'prime');
            set('morph_ui_layout', 'compact');
            set('morph_ui_rows', 'gallery');
            set('morph_ui_spacing', 'tight');
            set('morph_ui_focus_size', 'calm');
            set('morph_ui_focus', 'clean');
            set('morph_ui_radius', 'square');
            set('morph_ui_accent', 'ice');
            set('morph_ui_topbar', 'glass');
            set('morph_ui_hero', true);
            set('morph_ui_hero_info', false);
            set('morph_ui_hero_style', 'minimal');
            set('morph_ui_hero_shade', 'balanced');
            set('morph_ui_menu_style', 'dock');
            set('morph_ui_grade', 'neutral');
            set('morph_ui_badges', 'normal');
            set('morph_ui_titles', 'compact');
            set('morph_ui_detail_style', 'classic');
            set('morph_ui_shadow', 'flat');
            set('morph_ui_ambient', false);
            set('morph_ui_low_power', false);
        } else if (name === 'family') {
            set('morph_ui_profile', 'family');
            set('morph_ui_layout', 'streaming');
            set('morph_ui_rows', 'gallery');
            set('morph_ui_spacing', 'normal');
            set('morph_ui_focus_size', 'normal');
            set('morph_ui_focus', 'lift');
            set('morph_ui_radius', 'round');
            set('morph_ui_accent', 'ice');
            set('morph_ui_topbar', 'glass');
            set('morph_ui_hero', true);
            set('morph_ui_hero_info', true);
            set('morph_ui_hero_style', 'lounge');
            set('morph_ui_hero_shade', 'balanced');
            set('morph_ui_menu_style', 'float');
            set('morph_ui_grade', 'vivid');
            set('morph_ui_badges', 'normal');
            set('morph_ui_titles', 'bold');
            set('morph_ui_detail_style', 'clean');
            set('morph_ui_shadow', 'soft');
            set('morph_ui_ambient', true);
            set('morph_ui_low_power', false);
        } else if (name === 'lg_safe') {
            set('morph_ui_profile', 'prime');
            set('morph_ui_layout', 'compact');
            set('morph_ui_rows', 'classic');
            set('morph_ui_spacing', 'tight');
            set('morph_ui_focus_size', 'calm');
            set('morph_ui_focus', 'clean');
            set('morph_ui_radius', 'soft');
            set('morph_ui_accent', 'ice');
            set('morph_ui_topbar', 'minimal');
            set('morph_ui_hero', false);
            set('morph_ui_hero_info', false);
            set('morph_ui_hero_style', 'minimal');
            set('morph_ui_hero_shade', 'balanced');
            set('morph_ui_menu_style', 'minimal');
            set('morph_ui_grade', 'neutral');
            set('morph_ui_badges', 'minimal');
            set('morph_ui_titles', 'compact');
            set('morph_ui_detail_style', 'classic');
            set('morph_ui_shadow', 'flat');
            set('morph_ui_ambient', false);
            set('morph_ui_motion', false);
            set('morph_ui_low_power', true);
        }

        apply();
        scan();

        try {
            if (Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show('Morph UI · пресет ' + name);
            }
        } catch (e) {}
    }

    function applyShowcaseOnce() {
        var done = lsGet(KEY_SHOWCASE);

        if (done === '1') return;

        /*
          Make the global update unmistakable on first boot.
          This runs only once for v1.0.1 and never again.
        */
        set('morph_ui_quick_preset', 'theater');
        set('morph_ui_profile', 'binge');
        set('morph_ui_layout', 'cinema');
        set('morph_ui_rows', 'spotlight');
        set('morph_ui_spacing', 'air');
        set('morph_ui_focus_size', 'bold');
        set('morph_ui_focus', 'lift');
        set('morph_ui_radius', 'soft');
        set('morph_ui_accent', 'rose');
        set('morph_ui_topbar', 'minimal');
        set('morph_ui_hero', true);
        set('morph_ui_hero_info', true);
        set('morph_ui_hero_style', 'cinema');
        set('morph_ui_hero_shade', 'deep');
        set('morph_ui_menu_style', 'rail');
        set('morph_ui_grade', 'cinema');
        set('morph_ui_badges', 'compact');
        set('morph_ui_titles', 'bold');
        set('morph_ui_detail_style', 'cinema');
        set('morph_ui_shadow', 'deep');
        set('morph_ui_ambient', true);
        set('morph_ui_low_power', false);
        set('morph_ui_motion', true);

        lsSet(KEY_SHOWCASE, '1');

        try {
            if (Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show('Morph UI 2.5 · GLOBAL THEMES');
            }
        } catch (e) {}
    }

    function apply() {
        if (!document.body) return;

        clearProfileClasses();

        if (!yes(get(KEY_ENABLED, true))) {
            clean();
            return;
        }

        addClass(document.body, 'morph-ui');

        /* GLOBAL THEME is an independent layer. It never writes manual settings. */
        addClass(document.body, 'morph-global-' + get('morph_ui_global_theme', 'netflix'));

        /* Manual tuning stays intact while switching global themes. */
        addClass(document.body, 'morph-layout-' + get('morph_ui_layout', 'streaming'));
        addClass(document.body, 'morph-radius-' + get('morph_ui_radius', 'soft'));
        addClass(document.body, 'morph-accent-' + get('morph_ui_accent', 'ice'));
        addClass(document.body, 'morph-focus-' + get('morph_ui_focus', 'clean'));
        addClass(document.body, 'morph-topbar-' + get('morph_ui_topbar', 'glass'));
        addClass(document.body, 'morph-rows-' + get('morph_ui_rows', 'cinema'));
        addClass(document.body, 'morph-spacing-' + get('morph_ui_spacing', 'normal'));
        addClass(document.body, 'morph-focussize-' + get('morph_ui_focus_size', 'normal'));
        addClass(document.body, 'morph-herostyle-' + get('morph_ui_hero_style', 'cinema'));
        addClass(document.body, 'morph-heroshade-' + get('morph_ui_hero_shade', 'balanced'));
        addClass(document.body, 'morph-menustyle-' + get('morph_ui_menu_style', 'float'));
        addClass(document.body, 'morph-grade-' + get('morph_ui_grade', 'neutral'));
        addClass(document.body, 'morph-badges-' + get('morph_ui_badges', 'normal'));
        addClass(document.body, 'morph-titles-' + get('morph_ui_titles', 'normal'));
        addClass(document.body, 'morph-detailstyle-' + get('morph_ui_detail_style', 'classic'));
        addClass(document.body, 'morph-shadow-' + get('morph_ui_shadow', 'soft'));

        if (yes(get('morph_ui_ambient', false))) {
            addClass(document.body, 'morph-ambient');
        }

        if (yes(get('morph_ui_low_power', false))) {
            addClass(document.body, 'morph-low-power');
        }

        if (yes(get('morph_ui_hide_captions', false))) {
            addClass(document.body, 'morph-hide-captions');
        }

        if (!yes(get('morph_ui_motion', true))) {
            addClass(document.body, 'morph-no-motion');
        }

        updateMode();
        scan();
    }

    function addParam(config) {
        try {
            if (Lampa.SettingsApi && Lampa.SettingsApi.addParam) {
                Lampa.SettingsApi.addParam(config);
            }
        } catch (e) {}
    }

    function registerSettings() {
        if (!Lampa.SettingsApi || window.__morph_ui_global_themes_25) return;
        window.__morph_ui_global_themes_25 = true;

        function component(id, name, icon) {
            try {
                Lampa.SettingsApi.addComponent({
                    component: id,
                    name: name,
                    icon: icon
                });
            } catch (e) {}
        }

        var iconTheme = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="7" width="36" height="34" rx="8" stroke="currentColor" stroke-width="3"/><path d="M12 31L21 22L27 27L36 17" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        var iconLayout = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="7" width="10" height="34" rx="3" stroke="currentColor" stroke-width="3"/><rect x="21" y="7" width="21" height="14" rx="3" stroke="currentColor" stroke-width="3"/><rect x="21" y="27" width="21" height="14" rx="3" stroke="currentColor" stroke-width="3"/></svg>';
        var iconHero = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="8" width="38" height="32" rx="5" stroke="currentColor" stroke-width="3"/><path d="M9 33L18 23L24 28L31 19L39 29" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        var iconCards = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="10" width="17" height="28" rx="4" stroke="currentColor" stroke-width="3"/><rect x="26" y="10" width="17" height="28" rx="4" stroke="currentColor" stroke-width="3"/></svg>';
        var iconSystem = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="7" stroke="currentColor" stroke-width="3"/><path d="M24 7V12M24 36V41M7 24H12M36 24H41M12 12L16 16M32 32L36 36M36 12L32 16M16 32L12 36" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

        component('morph_theme', 'Morph UI · Темы', iconTheme);
        component('morph_layout', 'Morph UI · Компоновка', iconLayout);
        component('morph_hero', 'Morph UI · Hero', iconHero);
        component('morph_cards', 'Morph UI · Карточки', iconCards);
        component('morph_system', 'Morph UI · Система', iconSystem);

        /* THEMES */
        addParam({
            component:'morph_theme',
            param:{name:KEY_ENABLED,type:'trigger','default':true},
            field:{
                name:'Morph UI',
                description:'Главный выключатель плагина.'
            },
            onChange:function () {
                if (yes(get(KEY_ENABLED, true))) {
                    lsRemove(KEY_RECOVERY);
                    lsRemove(KEY_BOOT);
                    startInSafeMode = false;
                    injectStyle();
                    if (!state.hero) createHero();
                    apply();
                } else {
                    clean();
                    lsSet(KEY_BOOT, 'disabled-by-user');
                }
            }
        });

        addParam({
            component:'morph_theme',
            param:{
                name:'morph_ui_global_theme',
                type:'select',
                values:{
                    custom:'Custom · только ручные настройки',
                    netflix:'Netflix · Cinema Red',
                    appletv:'Apple TV · Black Glass',
                    prime:'Prime Video · Deep Blue',
                    plex:'Plex · Dark Amber'
                },
                'default':'netflix'
            },
            field:{
                name:'Глобальная тема',
                description:'Отдельный слой оформления всего интерфейса. Переключение темы НЕ меняет ручные настройки.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_theme',
            param:{
                name:'morph_ui_accent',
                type:'select',
                values:{
                    ice:'Ice',
                    violet:'Violet',
                    rose:'Rose',
                    amber:'Amber'
                },
                'default':'ice'
            },
            field:{
                name:'Пользовательский акцент',
                description:'Используется для фокуса и элементов, которые глобальная тема оставляет настраиваемыми.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_theme',
            param:{name:'morph_ui_ambient',type:'trigger','default':false},
            field:{
                name:'Ambient-подсветка',
                description:'Дополнительное мягкое свечение поверх выбранной глобальной темы.'
            },
            onChange:apply
        });

        /* LAYOUT */
        addParam({
            component:'morph_layout',
            param:{
                name:'morph_ui_layout',
                type:'select',
                values:{
                    streaming:'Streaming',
                    cinema:'Cinema',
                    compact:'Compact'
                },
                'default':'streaming'
            },
            field:{name:'Компоновка',description:'Общий масштаб и высота контентной области.'},
            onChange:apply
        });

        addParam({
            component:'morph_layout',
            param:{
                name:'morph_ui_rows',
                type:'select',
                values:{
                    classic:'Classic',
                    cinema:'Cinema',
                    gallery:'Gallery',
                    spotlight:'Spotlight'
                },
                'default':'cinema'
            },
            field:{name:'Стиль рядов',description:'Иерархия и поведение полок с контентом.'},
            onChange:apply
        });

        addParam({
            component:'morph_layout',
            param:{
                name:'morph_ui_spacing',
                type:'select',
                values:{tight:'Плотно',normal:'Нормально',air:'Воздушно'},
                'default':'normal'
            },
            field:{name:'Расстояние между рядами',description:'Вертикальный ритм главной.'},
            onChange:apply
        });

        addParam({
            component:'morph_layout',
            param:{
                name:'morph_ui_menu_style',
                type:'select',
                values:{
                    float:'Floating',
                    dock:'Dock',
                    rail:'Rail',
                    minimal:'Minimal'
                },
                'default':'float'
            },
            field:{name:'Навигация',description:'Форма боковой навигации внутри выбранной глобальной темы.'},
            onChange:apply
        });

        addParam({
            component:'morph_layout',
            param:{
                name:'morph_ui_topbar',
                type:'select',
                values:{glass:'Glass',minimal:'Minimal'},
                'default':'glass'
            },
            field:{name:'Верхняя панель',description:'Стеклянная или минимальная.'},
            onChange:apply
        });

        /* HERO */
        addParam({
            component:'morph_hero',
            param:{name:'morph_ui_hero',type:'trigger','default':true},
            field:{name:'Hero',description:'Большая фонова зона выбранного фильма на главной.'},
            onChange:apply
        });

        addParam({
            component:'morph_hero',
            param:{
                name:'morph_ui_hero_style',
                type:'select',
                values:{
                    cinema:'Cinema',
                    lounge:'Lounge',
                    minimal:'Minimal',
                    poster:'Poster'
                },
                'default':'cinema'
            },
            field:{name:'Стиль Hero',description:'Расположение и масштаб заголовка.'},
            onChange:apply
        });

        addParam({
            component:'morph_hero',
            param:{
                name:'morph_ui_hero_shade',
                type:'select',
                values:{soft:'Soft',balanced:'Balanced',deep:'Deep'},
                'default':'balanced'
            },
            field:{name:'Затемнение',description:'Контраст текста относительно backdrop.'},
            onChange:apply
        });

        addParam({
            component:'morph_hero',
            param:{name:'morph_ui_hero_info',type:'trigger','default':true},
            field:{name:'Информация в Hero',description:'Рейтинг, год, качество и тип, если они доступны.'},
            onChange:scan
        });

        /* CARDS */
        addParam({
            component:'morph_cards',
            param:{
                name:'morph_ui_radius',
                type:'select',
                values:{
                    square:'Без скругления',
                    soft:'Мягкие',
                    round:'Сильное скругление'
                },
                'default':'soft'
            },
            field:{name:'Форма карточек',description:'Применяется ко всем внутренним слоям изображения.'},
            onChange:apply
        });

        addParam({
            component:'morph_cards',
            param:{
                name:'morph_ui_focus',
                type:'select',
                values:{clean:'Clean',lift:'Lift',halo:'Halo'},
                'default':'clean'
            },
            field:{name:'Фокус',description:'Характер выделения выбранной карточки.'},
            onChange:apply
        });

        addParam({
            component:'morph_cards',
            param:{
                name:'morph_ui_focus_size',
                type:'select',
                values:{calm:'Спокойный',normal:'Обычный',bold:'Крупный'},
                'default':'normal'
            },
            field:{name:'Сила увеличения',description:'Насколько карточка выходит вперёд.'},
            onChange:apply
        });

        addParam({
            component:'morph_cards',
            param:{
                name:'morph_ui_shadow',
                type:'select',
                values:{flat:'Flat',soft:'Soft',deep:'Deep'},
                'default':'soft'
            },
            field:{name:'Глубина',description:'Тени и ощущение объёма.'},
            onChange:apply
        });

        addParam({
            component:'morph_cards',
            param:{
                name:'morph_ui_grade',
                type:'select',
                values:{neutral:'Neutral',cinema:'Cinema',vivid:'Vivid',soft:'Soft'},
                'default':'neutral'
            },
            field:{name:'Цветокоррекция',description:'Фильтр для изображений и backdrop.'},
            onChange:apply
        });

        addParam({
            component:'morph_cards',
            param:{
                name:'morph_ui_badges',
                type:'select',
                values:{normal:'Normal',compact:'Compact',minimal:'Minimal',hidden:'Hidden'},
                'default':'normal'
            },
            field:{name:'Бейджи',description:'Рейтинг, возраст, тип и качество.'},
            onChange:apply
        });

        addParam({
            component:'morph_cards',
            param:{
                name:'morph_ui_titles',
                type:'select',
                values:{normal:'Normal',compact:'Compact',bold:'Bold'},
                'default':'normal'
            },
            field:{name:'Типографика',description:'Размер подписей и заголовков рядов.'},
            onChange:apply
        });

        addParam({
            component:'morph_cards',
            param:{name:'morph_ui_hide_captions',type:'trigger','default':false},
            field:{name:'Название только при фокусе',description:'Скрывает подпись неактивных карточек.'},
            onChange:apply
        });

        /* SYSTEM */
        addParam({
            component:'morph_system',
            param:{
                name:'morph_ui_detail_style',
                type:'select',
                values:{classic:'Classic',cinema:'Cinema',clean:'Clean'},
                'default':'classic'
            },
            field:{name:'Страница фильма',description:'Оформление backdrop, информации и кнопок.'},
            onChange:apply
        });

        addParam({
            component:'morph_system',
            param:{name:'morph_ui_motion',type:'trigger','default':true},
            field:{name:'Анимации',description:'Плавные переходы интерфейса.'},
            onChange:apply
        });

        addParam({
            component:'morph_system',
            param:{name:'morph_ui_low_power',type:'trigger','default':false},
            field:{name:'LG Performance',description:'Уменьшает нагрузку на старые webOS.'},
            onChange:apply
        });

        addParam({
            component:'morph_system',
            param:{name:'morph_ui_version_check',type:'trigger'},
            field:{
                name:'Проверить версию',
                description:'Должно показать Morph UI 2.5.0-global-themes.'
            },
            onChange:function () {
                try {
                    if (Lampa.Noty && Lampa.Noty.show) {
                        Lampa.Noty.show('Morph UI ' + VERSION);
                    }
                } catch (e) {}
            }
        });

        addParam({
            component:'morph_system',
            param:{name:'morph_ui_reset_safe',type:'trigger'},
            field:{name:'Сбросить настройки Morph UI',description:'Возвращает безопасный рекомендуемый набор, не затрагивая LAMPA.'},
            onChange:function () {
                set(KEY_ENABLED, true);
                set('morph_ui_global_theme', 'netflix');
                set('morph_ui_layout', 'streaming');
                set('morph_ui_rows', 'cinema');
                set('morph_ui_spacing', 'normal');
                set('morph_ui_menu_style', 'float');
                set('morph_ui_topbar', 'glass');
                set('morph_ui_hero', true);
                set('morph_ui_hero_style', 'cinema');
                set('morph_ui_hero_shade', 'balanced');
                set('morph_ui_hero_info', true);
                set('morph_ui_radius', 'soft');
                set('morph_ui_focus', 'clean');
                set('morph_ui_focus_size', 'normal');
                set('morph_ui_shadow', 'soft');
                set('morph_ui_grade', 'neutral');
                set('morph_ui_badges', 'normal');
                set('morph_ui_titles', 'normal');
                set('morph_ui_hide_captions', false);
                set('morph_ui_detail_style', 'classic');
                set('morph_ui_accent', 'ice');
                set('morph_ui_ambient', false);
                set('morph_ui_motion', true);
                set('morph_ui_low_power', false);

                lsRemove(KEY_RECOVERY);
                lsRemove(KEY_BOOT);
                startInSafeMode = false;

                injectStyle();
                if (!state.hero) createHero();
                apply();
            }
        });

        addParam({
            component:'morph_system',
            param:{name:'morph_ui_emergency_off',type:'trigger'},
            field:{name:'Safe Mode',description:'Немедленно убирает оформление, оставляя LAMPA рабочей.'},
            onChange:function () {
                startInSafeMode = true;
                disableRecovery('settings safe mode');
                try {
                    if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI: Safe Mode');
                } catch (e) {}
            }
        });

        addParam({
            component:'morph_system',
            param:{name:'morph_ui_exit_safe_mode',type:'trigger'},
            field:{name:'Выйти из Safe Mode',description:'Сбрасывает аварийный флаг и снова применяет Morph UI.'},
            onChange:function () {
                lsRemove(KEY_RECOVERY);
                lsRemove(KEY_BOOT);
                startInSafeMode = false;
                set(KEY_ENABLED, true);

                try {
                    injectStyle();
                    if (!state.hero) createHero();
                    apply();

                    if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI включён');
                } catch (e) {
                    startInSafeMode = true;
                    disableRecovery('failed to exit safe mode');
                }
            }
        });
    }

    function markHealthy() {
        lsSet(KEY_BOOT, 'healthy:' + VERSION);
        lsRemove(KEY_RECOVERY);
        log('healthy');
    }

    function start() {
        if (state.started) return;

        try {
            /* Settings must always exist, even in Safe Mode. */
            registerSettings();

            if (!yes(get(KEY_ENABLED, true))) {
                clean();
                lsSet(KEY_BOOT, 'disabled-by-user');
                log('disabled by user setting');
                return;
            }

            if (startInSafeMode) {
                clean();
                lsSet(KEY_BOOT, 'safe-mode');
                log('started in safe mode; settings remain available');

                try {
                    if (Lampa.Noty && Lampa.Noty.show) {
                        Lampa.Noty.show('Morph UI запущен в Safe Mode');
                    }
                } catch (e0) {}

                return;
            }

            lsSet(KEY_BOOT, 'booting:' + VERSION + ':' + new Date().getTime());

            injectStyle();
            createHero();
            apply();
            observe();

            state.started = true;

            if (Lampa.Listener && Lampa.Listener.follow) {
                try {
                    Lampa.Listener.follow('activity', function () {
                        setTimeout(function () {
                            try {
                                updateMode();
                                scan();
                            } catch (e) {}
                        }, 120);
                    });
                } catch (e2) {}
            }

            setTimeout(function () {
                try {
                    if (state.started && document.body) {
                        markHealthy();
                    }
                } catch (e) {
                    startInSafeMode = true;
                    disableRecovery('health check failed');
                }
            }, 3500);

            log('started');
        } catch (e) {
            startInSafeMode = true;
            disableRecovery('startup exception');
            log('startup exception: ' + (e && e.message ? e.message : e));

            try {
                /* Try to leave a usable settings panel after a runtime failure. */
                registerSettings();

                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('Morph UI: Safe Mode после ошибки');
                }
            } catch (e2) {}
        }
    }

    ready(start);
})();