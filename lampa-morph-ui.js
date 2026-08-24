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

    var VERSION = '0.5.0-stylepacks';
    var STYLE_ID = 'morph-ui-style';
    var HERO_ID = 'morph-ui-hero';

    var KEY_ENABLED = 'morph_ui_enabled';
    var KEY_BOOT = 'morph_ui_boot_state';
    var KEY_RECOVERY = 'morph_ui_recovery_disabled';
    var KEY_MIGRATION = 'morph_ui_042_migrated';

    var state = {
        observer: null,
        timer: null,
        hero: null,
        lastCard: null,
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

    function updateHero(card) {
        var image, title, imageEl, titleEl;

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

        if (!state.hero) createHero();

        try {
            imageEl = state.hero.querySelector('.morph-hero-image');
            titleEl = state.hero.querySelector('.morph-hero-title');

            if (imageEl) {
                imageEl.style.backgroundImage =
                    'url("' + String(image).replace(/"/g, '%22') + '")';
            }

            if (titleEl) titleEl.textContent = title;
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
                    updateHero(card);
                } else if (state.lastCard && document.documentElement.contains(state.lastCard)) {
                    updateHero(state.lastCard);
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
        var classes = [
            'morph-ui',
            'morph-browse',
            'morph-detail',
            'morph-overlay',
            'morph-hero-active',
            'morph-layout-streaming',
            'morph-layout-cinema',
            'morph-layout-compact',
            'morph-radius-square',
            'morph-radius-soft',
            'morph-radius-round',
            'morph-accent-ice',
            'morph-accent-violet',
            'morph-accent-rose',
            'morph-accent-amber',
            'morph-focus-clean',
            'morph-focus-lift',
            'morph-topbar-glass',
            'morph-topbar-minimal',
            'morph-profile-binge',
            'morph-profile-luxe',
            'morph-profile-prime',
            'morph-profile-family',
            'morph-hide-captions',
            'morph-no-motion'
        ];

        var i;
        for (i = 0; i < classes.length; i++) removeClass(document.body, classes[i]);
    }

    function apply() {
        if (!document.body) return;

        clearProfileClasses();

        if (!yes(get(KEY_ENABLED, true))) {
            clean();
            return;
        }

        addClass(document.body, 'morph-ui');
        addClass(document.body, 'morph-layout-' + get('morph_ui_layout', 'streaming'));
        addClass(document.body, 'morph-radius-' + get('morph_ui_radius', 'soft'));
        addClass(document.body, 'morph-accent-' + get('morph_ui_accent', 'ice'));
        addClass(document.body, 'morph-focus-' + get('morph_ui_focus', 'clean'));
        addClass(document.body, 'morph-topbar-' + get('morph_ui_topbar', 'glass'));
        addClass(document.body, 'morph-profile-' + get('morph_ui_profile', 'binge'));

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
        if (!Lampa.SettingsApi || window.__morph_ui_global_safe_settings) return;
        window.__morph_ui_global_safe_settings = true;

        try {
            Lampa.SettingsApi.addComponent({
                component: 'morph_ui',
                name: 'Morph UI',
                icon: '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="6" y="7" width="36" height="34" rx="10" stroke="currentColor" stroke-width="3"/><path d="M13 31C19 21 27 17 36 13" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
            });
        } catch (e) {}

        addParam({
            component:'morph_ui',
            param:{name:KEY_ENABLED,type:'trigger','default':true},
            field:{
                name:'Morph UI',
                description:'Главный выключатель. При отключении штатный интерфейс LAMPA возвращается сразу.'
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
            component:'morph_ui',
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
            field:{
                name:'Компоновка',
                description:'Streaming — универсально, Cinema — крупнее, Compact — плотнее.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{
                name:'morph_ui_profile',
                type:'select',
                values:{
                    binge:'Binge · плотный кинозал',
                    luxe:'Luxe · премиальный минимализм',
                    prime:'Prime · каталог и контент',
                    family:'Family · мягкий и яркий'
                },
                'default':'binge'
            },
            field:{
                name:'Глобальный стиль',
                description:'Четыре разных визуальных профиля без изменения механики LAMPA.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_ui_hero',type:'trigger','default':true},
            field:{
                name:'Живой Hero-фон',
                description:'Большой фон выбранной карточки. Автоматически скрывается в настройках и модальных окнах.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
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
            field:{
                name:'Форма карточек',
                description:'Внутренняя картинка теперь повторяет форму внешней карточки.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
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
                name:'Акцент',
                description:'Цвет рамки выбранной карточки.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{
                name:'morph_ui_focus',
                type:'select',
                values:{
                    clean:'Clean',
                    lift:'Lift'
                },
                'default':'clean'
            },
            field:{
                name:'Фокус карточки',
                description:'Clean — только увеличение и рамка. Lift — дополнительно приподнимает карточку.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{
                name:'morph_ui_topbar',
                type:'select',
                values:{
                    glass:'Glass',
                    minimal:'Minimal'
                },
                'default':'glass'
            },
            field:{
                name:'Верхняя панель',
                description:'Стеклянная или почти полностью прозрачная.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_ui_hide_captions',type:'trigger','default':false},
            field:{
                name:'Название только при фокусе',
                description:'Скрывает подписи карточек, пока они не выбраны.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_ui_motion',type:'trigger','default':true},
            field:{
                name:'Плавные анимации',
                description:'Можно отключить на слабом телевизоре.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_ui_emergency_off',type:'trigger'},
            field:{
                name:'Войти в Safe Mode',
                description:'Сразу убирает все визуальные изменения, но сам раздел Morph UI остаётся доступен.'
            },
            onChange:function () {
                startInSafeMode = true;
                disableRecovery('settings safe mode');

                try {
                    if (Lampa.Noty && Lampa.Noty.show) {
                        Lampa.Noty.show('Morph UI: Safe Mode');
                    }
                } catch (e) {}
            }
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_ui_exit_safe_mode',type:'trigger'},
            field:{
                name:'Выйти из Safe Mode и включить',
                description:'Сбрасывает аварийный флаг и заново применяет Morph UI.'
            },
            onChange:function () {
                lsRemove(KEY_RECOVERY);
                lsRemove(KEY_BOOT);
                startInSafeMode = false;
                set(KEY_ENABLED, true);

                try {
                    injectStyle();
                    if (!state.hero) createHero();
                    apply();

                    if (Lampa.Noty && Lampa.Noty.show) {
                        Lampa.Noty.show('Morph UI включён');
                    }
                } catch (e) {
                    startInSafeMode = true;
                    disableRecovery('failed to exit safe mode');
                }
            }
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_ui_reset_safe',type:'trigger'},
            field:{
                name:'Сбросить внешний вид',
                description:'Возвращает безопасные настройки Morph UI.'
            },
            onChange:function () {
                set(KEY_ENABLED, true);
                set('morph_ui_layout', 'streaming');
                set('morph_ui_profile', 'binge');
                set('morph_ui_hero', true);
                set('morph_ui_radius', 'soft');
                set('morph_ui_accent', 'ice');
                set('morph_ui_focus', 'clean');
                set('morph_ui_topbar', 'glass');
                set('morph_ui_hide_captions', false);
                set('morph_ui_motion', true);

                lsRemove(KEY_RECOVERY);
                lsRemove(KEY_BOOT);
                startInSafeMode = false;

                injectStyle();
                if (!state.hero) createHero();
                apply();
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