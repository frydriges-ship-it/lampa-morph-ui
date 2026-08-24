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

    var VERSION = '2.0.0-netflix-global';
    var STYLE_ID = 'morph-ui-style';
    var HERO_ID = 'morph-ui-hero';

    var KEY_ENABLED = 'morph_ui_enabled';
    var KEY_BOOT = 'morph_ui_boot_state';
    var KEY_RECOVERY = 'morph_ui_recovery_disabled';
    var KEY_MIGRATION = 'morph_ui_042_migrated';
    var KEY_NF_INIT = 'morph_ui_nf_200_initialized';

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
            '--nf-red:#e50914;',
            '--nf-red-soft:#ff3340;',
            '--nf-black:#000000;',
            '--nf-bg:#141414;',
            '--nf-panel:#181818;',
            '--nf-panel-2:#222222;',
            '--nf-text:#ffffff;',
            '--nf-muted:#b3b3b3;',
            '--nf-border:rgba(255,255,255,.12);',
            '--nf-radius:.28em;',
            '--nf-focus:1.075;',
            '--nf-hero-h:68vh;',
            '--nf-content-top:41vh;',
            'background:#141414!important;',
            'color:#fff;',
            '}',

            'body.morph-ui,',
            'body.morph-ui #app,',
            'body.morph-ui .app{',
            'background:#141414!important;',
            '}',

            '/* ===================================================== */',
            '/* GLOBAL FRAME                                           */',
            '/* ===================================================== */',

            'body.morph-ui .head{',
            'background:linear-gradient(180deg,rgba(0,0,0,.92),rgba(0,0,0,.48) 58%,rgba(0,0,0,0))!important;',
            'border:0!important;',
            '}',

            'body.morph-ui .head__body,',
            'body.morph-ui .head__actions,',
            'body.morph-ui .head__action{',
            'color:#fff!important;',
            '}',

            'body.morph-ui .head__action.focus,',
            'body.morph-ui .head__action.selector.focus{',
            'color:#fff!important;',
            'transform:scale(1.08);',
            '}',

            '/* ===================================================== */',
            '/* LEFT NAVIGATION                                        */',
            '/* ===================================================== */',

            'body.morph-ui.morph-browse .menu{',
            'margin:0!important;',
            'border-radius:0!important;',
            'background:linear-gradient(90deg,rgba(0,0,0,.97),rgba(0,0,0,.86) 76%,rgba(0,0,0,.08))!important;',
            'border:0!important;',
            'box-shadow:none!important;',
            '}',

            'body.morph-ui.morph-browse .menu__item{',
            'margin:.05em .28em!important;',
            'border-radius:.16em!important;',
            'transition:background .16s ease,transform .16s ease,color .16s ease!important;',
            '}',

            'body.morph-ui.morph-browse .menu__item.focus,',
            'body.morph-ui.morph-browse .menu__item.selector.focus{',
            'background:rgba(255,255,255,.09)!important;',
            'box-shadow:inset .20em 0 0 var(--nf-red);',
            'transform:translateX(.12em);',
            'color:#fff!important;',
            '}',

            'body.morph-ui.morph-nav-rail.morph-browse .menu__text{',
            'opacity:.34;',
            'transition:opacity .16s ease!important;',
            '}',

            'body.morph-ui.morph-nav-rail.morph-browse .menu__item.focus .menu__text,',
            'body.morph-ui.morph-nav-rail.morph-browse .menu__item.selector.focus .menu__text{',
            'opacity:1;',
            '}',

            'body.morph-ui.morph-nav-full.morph-browse .menu__text{opacity:1;}',

            '/* ===================================================== */',
            '/* HERO                                                   */',
            '/* ===================================================== */',

            '#morph-ui-hero{',
            'position:fixed;',
            'z-index:0;',
            'left:0;top:0;width:100%;height:var(--nf-hero-h);',
            'overflow:hidden;',
            'pointer-events:none;',
            'opacity:0;',
            'background:#000;',
            'transition:opacity .24s ease;',
            '}',

            'body.morph-ui.morph-browse.morph-hero-active #morph-ui-hero{opacity:1;}',

            '#morph-ui-hero .morph-hero-image{',
            'position:absolute;',
            'left:-1%;top:-1%;width:102%;height:102%;',
            'background-position:center 20%;',
            'background-repeat:no-repeat;',
            'background-size:cover;',
            'transform:scale(1.012);',
            'filter:saturate(.88) contrast(1.06) brightness(.86);',
            '}',

            '#morph-ui-hero .morph-hero-shade{',
            'position:absolute;left:0;top:0;right:0;bottom:0;',
            'background:linear-gradient(90deg,rgba(0,0,0,.97) 0%,rgba(0,0,0,.74) 30%,rgba(0,0,0,.20) 68%,rgba(0,0,0,.05) 100%),',
            'linear-gradient(0deg,#141414 0%,rgba(20,20,20,.96) 9%,rgba(20,20,20,.28) 45%,rgba(20,20,20,0) 70%);',
            '}',

            '#morph-ui-hero .morph-hero-info{',
            'position:absolute;',
            'left:6.6em;',
            'bottom:8.6vh;',
            'width:48%;',
            'color:#fff;',
            'text-shadow:0 .12em .65em rgba(0,0,0,.62);',
            '}',

            '#morph-ui-hero .morph-hero-label{',
            'font-size:.74em;',
            'font-weight:800;',
            'letter-spacing:.16em;',
            'color:var(--nf-red);',
            'margin-bottom:.64em;',
            '}',

            '#morph-ui-hero .morph-hero-title{',
            'font-size:3.25em;',
            'font-weight:800;',
            'line-height:1.00;',
            'letter-spacing:-.026em;',
            'max-height:2.05em;',
            'overflow:hidden;',
            '}',

            '#morph-ui-hero .morph-hero-meta{',
            'margin-top:.92em;',
            'font-size:.92em;',
            'font-weight:600;',
            'color:rgba(255,255,255,.78);',
            '}',

            'body.morph-ui.morph-browse.morph-hero-active .activity__body{',
            'padding-top:var(--nf-content-top);',
            '}',

            'body.morph-ui.morph-hero-medium{',
            '--nf-hero-h:54vh;',
            '--nf-content-top:29vh;',
            '}',

            'body.morph-ui.morph-hero-large{',
            '--nf-hero-h:68vh;',
            '--nf-content-top:41vh;',
            '}',

            'body.morph-ui.morph-hero-off #morph-ui-hero{',
            'display:none!important;',
            '}',

            'body.morph-ui.morph-hero-off .activity__body{',
            'padding-top:0!important;',
            '}',

            '/* ===================================================== */',
            '/* CONTENT SHELVES                                        */',
            '/* ===================================================== */',

            'body.morph-ui .items-line{',
            'position:relative;',
            'margin-bottom:.68em;',
            '}',

            'body.morph-ui .items-line__title{',
            'font-size:1.10em!important;',
            'font-weight:750!important;',
            'letter-spacing:-.008em;',
            'color:#e5e5e5!important;',
            'margin-bottom:.46em!important;',
            '}',

            'body.morph-ui.morph-density-cinema .items-line{margin-bottom:1.05em!important;}',
            'body.morph-ui.morph-density-balanced .items-line{margin-bottom:.60em!important;}',
            'body.morph-ui.morph-density-compact .items-line{margin-bottom:.12em!important;}',

            'body.morph-ui.morph-density-compact .items-line__title{',
            'font-size:.96em!important;',
            'margin-bottom:.30em!important;',
            '}',

            '/* ===================================================== */',
            '/* CARDS                                                  */',
            '/* ===================================================== */',

            'body.morph-ui .card{',
            'transition:transform .17s ease,opacity .17s ease!important;',
            '}',

            'body.morph-ui .card__view{',
            'position:relative;',
            'overflow:hidden!important;',
            'border-radius:var(--nf-radius)!important;',
            '-webkit-border-radius:var(--nf-radius)!important;',
            'background:#222!important;',
            'border:1px solid rgba(255,255,255,.055);',
            'box-shadow:0 .45em 1.5em rgba(0,0,0,.28);',
            'transition:transform .17s ease,box-shadow .17s ease,border-color .17s ease!important;',
            '}',

            'body.morph-ui .card__img,',
            'body.morph-ui .card__poster,',
            'body.morph-ui .card__preview,',
            'body.morph-ui .card__img img,',
            'body.morph-ui .card__view img,',
            'body.morph-ui .card__poster img,',
            'body.morph-ui .card__preview img,',
            'body.morph-ui .card__view>div,',
            'body.morph-ui .card__img>div,',
            'body.morph-ui .card__poster>div{',
            'border-radius:var(--nf-radius)!important;',
            '-webkit-border-radius:var(--nf-radius)!important;',
            '}',

            'body.morph-ui.morph-card-square{--nf-radius:0;}',
            'body.morph-ui.morph-card-netflix{--nf-radius:.28em;}',
            'body.morph-ui.morph-card-soft{--nf-radius:.72em;}',

            'body.morph-ui .card.focus .card__view,',
            'body.morph-ui .card.selector.focus .card__view,',
            'body.morph-ui .selector.focus.card .card__view{',
            'transform:scale(var(--nf-focus));',
            'border-color:rgba(255,255,255,.36);',
            'box-shadow:0 0 0 .07em rgba(255,255,255,.24),0 1.05em 3em rgba(0,0,0,.62);',
            '}',

            'body.morph-ui.morph-focus-strong{--nf-focus:1.095;}',
            'body.morph-ui.morph-focus-soft{--nf-focus:1.060;}',
            'body.morph-ui.morph-focus-off{--nf-focus:1.000;}',

            'body.morph-ui.morph-focus-strong .card.focus .card__view,',
            'body.morph-ui.morph-focus-strong .card.selector.focus .card__view{',
            'box-shadow:0 0 0 .08em #fff,0 1.25em 3.4em rgba(0,0,0,.66);',
            '}',

            'body.morph-ui .card.focus .card__img,',
            'body.morph-ui .card.focus img{',
            'transform:scale(1.018);',
            '}',

            'body.morph-ui .card__img,',
            'body.morph-ui .card img{',
            'transition:transform .28s ease,filter .18s ease!important;',
            '}',

            'body.morph-ui .card__title{',
            'font-size:.96em!important;',
            'font-weight:600!important;',
            'color:#d9d9d9!important;',
            'margin-top:.44em!important;',
            '}',

            'body.morph-ui .card.focus .card__title{color:#fff!important;}',

            'body.morph-ui .card__vote,',
            'body.morph-ui .card__age,',
            'body.morph-ui .card__type,',
            'body.morph-ui .card__quality{',
            'background:rgba(0,0,0,.78)!important;',
            'border:1px solid rgba(255,255,255,.18)!important;',
            'border-radius:.18em!important;',
            'font-size:.79em!important;',
            '}',

            'body.morph-ui .card__progress,',
            'body.morph-ui .card__progress-bar{',
            'height:.20em!important;',
            'background:rgba(255,255,255,.22)!important;',
            '}',

            'body.morph-ui .card__progress div,',
            'body.morph-ui .card__progress-bar div{',
            'background:var(--nf-red)!important;',
            '}',

            '/* ===================================================== */',
            '/* MOVIE / SERIES DETAIL                                  */',
            '/* ===================================================== */',

            'body.morph-ui .full-start__background,',
            'body.morph-ui .full-start-new__background{',
            'filter:saturate(.86) contrast(1.07) brightness(.76);',
            '}',

            'body.morph-ui .full-start__background:after,',
            'body.morph-ui .full-start-new__background:after{',
            'content:"";',
            'position:absolute;',
            'left:0;top:0;right:0;bottom:0;',
            'pointer-events:none;',
            'background:linear-gradient(90deg,rgba(0,0,0,.96) 0%,rgba(0,0,0,.68) 36%,rgba(0,0,0,.09) 74%),',
            'linear-gradient(0deg,#141414 0%,rgba(20,20,20,.62) 30%,rgba(20,20,20,0) 64%);',
            '}',

            'body.morph-ui .full-start__button,',
            'body.morph-ui .full-start-new__button,',
            'body.morph-ui .simple-button{',
            'border-radius:.20em!important;',
            'background:rgba(109,109,110,.72)!important;',
            'border:0!important;',
            'font-weight:700!important;',
            '}',

            'body.morph-ui .full-start__button.focus,',
            'body.morph-ui .full-start-new__button.focus,',
            'body.morph-ui .simple-button.focus,',
            'body.morph-ui .selector.focus.simple-button{',
            'background:#fff!important;',
            'color:#000!important;',
            'transform:scale(1.035);',
            '}',

            '/* ===================================================== */',
            '/* SETTINGS                                               */',
            '/* ===================================================== */',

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
            'background:#111!important;',
            'color:#fff!important;',
            '}',

            'body.morph-ui .settings__title{',
            'font-weight:800!important;',
            'letter-spacing:-.015em;',
            '}',

            'body.morph-ui .settings-param{',
            'border-radius:.18em!important;',
            'border-bottom:1px solid rgba(255,255,255,.055);',
            'transition:background .12s ease,box-shadow .12s ease!important;',
            '}',

            'body.morph-ui .settings-param.focus,',
            'body.morph-ui .settings-param.selector.focus{',
            'background:#2a2a2a!important;',
            'box-shadow:inset .22em 0 0 var(--nf-red);',
            '}',

            'body.morph-ui .settings-param__name{',
            'font-weight:650!important;',
            '}',

            'body.morph-ui .settings-param__descr{',
            'color:#9d9d9d!important;',
            '}',

            'body.morph-ui .settings-param.focus .settings-param__descr,',
            'body.morph-ui .settings-param.selector.focus .settings-param__descr{',
            'color:#c7c7c7!important;',
            '}',

            '/* ===================================================== */',
            '/* SELECTBOX / MODAL / SEARCH / KEYBOARD                  */',
            '/* ===================================================== */',

            'body.morph-ui .selectbox__content,',
            'body.morph-ui .modal__content,',
            'body.morph-ui .modal__body{',
            'background:#181818!important;',
            'color:#fff!important;',
            'border:1px solid rgba(255,255,255,.10)!important;',
            'border-radius:.28em!important;',
            '}',

            'body.morph-ui .selectbox-item,',
            'body.morph-ui .selectbox__item{',
            'border-radius:.16em!important;',
            '}',

            'body.morph-ui .selectbox-item.focus,',
            'body.morph-ui .selectbox__item.focus,',
            'body.morph-ui .selectbox-item.selector.focus,',
            'body.morph-ui .selectbox__item.selector.focus{',
            'background:#333!important;',
            'box-shadow:inset .20em 0 0 var(--nf-red);',
            '}',

            'body.morph-ui input,',
            'body.morph-ui .search__input,',
            'body.morph-ui .simple-input{',
            'background:#252525!important;',
            'color:#fff!important;',
            'border:1px solid rgba(255,255,255,.14)!important;',
            'border-radius:.18em!important;',
            '}',

            'body.morph-ui input:focus,',
            'body.morph-ui .search__input.focus,',
            'body.morph-ui .simple-input.focus{',
            'border-color:#fff!important;',
            '}',

            'body.morph-ui .keyboard{background:#111!important;}',

            'body.morph-ui .keyboard__key,',
            'body.morph-ui .keyboard-key{',
            'background:#262626!important;',
            'border-radius:.16em!important;',
            '}',

            'body.morph-ui .keyboard__key.focus,',
            'body.morph-ui .keyboard-key.focus{',
            'background:#fff!important;',
            'color:#000!important;',
            '}',

            '/* ===================================================== */',
            '/* NOTIFICATIONS / PLAYER                                 */',
            '/* ===================================================== */',

            'body.morph-ui .noty,',
            'body.morph-ui .noty__body{',
            'background:#202020!important;',
            'color:#fff!important;',
            'border-radius:.22em!important;',
            '}',

            'body.morph-ui .player-panel,',
            'body.morph-ui .player-info{',
            'background:linear-gradient(0deg,rgba(0,0,0,.94),rgba(0,0,0,.62) 62%,rgba(0,0,0,0))!important;',
            '}',

            'body.morph-ui .player-panel .focus,',
            'body.morph-ui .player-info .focus{',
            'color:#fff!important;',
            '}',

            '/* ===================================================== */',
            '/* LG PERFORMANCE MODE                                    */',
            '/* ===================================================== */',

            'body.morph-ui.morph-low-power #morph-ui-hero .morph-hero-image,',
            'body.morph-ui.morph-low-power .full-start__background,',
            'body.morph-ui.morph-low-power .full-start-new__background{',
            'filter:none!important;',
            '}',

            'body.morph-ui.morph-low-power .card__view,',
            'body.morph-ui.morph-low-power .card.focus .card__view{',
            'box-shadow:none!important;',
            '}',

            'body.morph-ui.morph-low-power *,',
            'body.morph-ui.morph-low-power *:before,',
            'body.morph-ui.morph-low-power *:after{',
            'transition-duration:.05s!important;',
            'animation-duration:.05s!important;',
            '}',

            'body.morph-ui.morph-no-motion *,',
            'body.morph-ui.morph-no-motion *:before,',
            'body.morph-ui.morph-no-motion *:after{',
            'transition-duration:.001ms!important;',
            'animation-duration:.001ms!important;',
            '}',

            '@media (max-height:760px){',
            '#morph-ui-hero .morph-hero-title{font-size:2.55em;}',
            '#morph-ui-hero .morph-hero-info{left:5.8em;bottom:7vh;width:52%;}',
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
                '<div class="morph-hero-label">СЕЙЧАС В ФОКУСЕ</div>' +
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

        if (get('morph_nf_hero', 'large') === 'off') {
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

    function apply() {
        if (!document.body) return;

        clearProfileClasses();

        if (!yes(get(KEY_ENABLED, true))) {
            clean();
            return;
        }

        addClass(document.body, 'morph-ui');
        addClass(document.body, 'morph-netflix');
        addClass(document.body, 'morph-nav-' + get('morph_nf_navigation', 'rail'));
        addClass(document.body, 'morph-density-' + get('morph_nf_density', 'cinema'));
        addClass(document.body, 'morph-hero-' + get('morph_nf_hero', 'large'));
        addClass(document.body, 'morph-card-' + get('morph_nf_cards', 'netflix'));
        addClass(document.body, 'morph-focus-' + get('morph_nf_focus', 'strong'));

        if (!yes(get('morph_nf_motion', true))) {
            addClass(document.body, 'morph-no-motion');
        }

        if (yes(get('morph_nf_low_power', false))) {
            addClass(document.body, 'morph-low-power');
        }

        updateMode();

        if (get('morph_nf_hero', 'large') === 'off') {
            removeClass(document.body, 'morph-hero-active');
        }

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
        if (!Lampa.SettingsApi || window.__morph_ui_netflix_settings_v2) return;
        window.__morph_ui_netflix_settings_v2 = true;

        try {
            Lampa.SettingsApi.addComponent({
                component: 'morph_ui',
                name: 'Morph UI · Netflix',
                icon: '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="7" y="6" width="34" height="36" rx="6" stroke="currentColor" stroke-width="3"/><path d="M16 34V14L32 34V14" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
            });
        } catch (e) {}

        addParam({
            component:'morph_ui',
            param:{name:KEY_ENABLED,type:'trigger','default':true},
            field:{
                name:'01 · Morph UI',
                description:'Главный выключатель единой Netflix-inspired темы.'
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
                name:'morph_nf_navigation',
                type:'select',
                values:{
                    rail:'Rail · компактная навигация',
                    full:'Full · всегда показывать подписи'
                },
                'default':'rail'
            },
            field:{
                name:'02 · Навигация',
                description:'Rail быстрее читается с пульта: активный пункт выделен красной полосой.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{
                name:'morph_nf_density',
                type:'select',
                values:{
                    cinema:'Cinema · крупно',
                    balanced:'Balanced · обычно',
                    compact:'Compact · плотнее'
                },
                'default':'cinema'
            },
            field:{
                name:'03 · Плотность интерфейса',
                description:'Один параметр вместо нескольких дублирующих настроек рядов и отступов.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{
                name:'morph_nf_hero',
                type:'select',
                values:{
                    large:'Large · большой Hero',
                    medium:'Medium · компактнее',
                    off:'Off · без Hero'
                },
                'default':'large'
            },
            field:{
                name:'04 · Hero',
                description:'Размер большой фоновой зоны на главной.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{
                name:'morph_nf_cards',
                type:'select',
                values:{
                    netflix:'Netflix · лёгкое скругление',
                    square:'Square · без скругления',
                    soft:'Soft · мягче'
                },
                'default':'netflix'
            },
            field:{
                name:'05 · Карточки',
                description:'Форма применяется и к наружной карточке, и ко всем внутренним изображениям.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{
                name:'morph_nf_focus',
                type:'select',
                values:{
                    strong:'Strong · выразительный',
                    soft:'Soft · спокойный',
                    off:'Off · без увеличения'
                },
                'default':'strong'
            },
            field:{
                name:'06 · Фокус карточки',
                description:'Насколько сильно выбранная карточка выходит вперёд.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_nf_motion',type:'trigger','default':true},
            field:{
                name:'07 · Анимации',
                description:'Плавные переходы фокуса и интерфейса.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_nf_low_power',type:'trigger','default':false},
            field:{
                name:'08 · LG Performance',
                description:'Снижает тени, фильтры и длительность анимаций для старых webOS.'
            },
            onChange:apply
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_nf_version',type:'trigger'},
            field:{
                name:'09 · Проверить версию',
                description:'Должно показать Morph UI 2.0.0-netflix-global.'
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
            component:'morph_ui',
            param:{name:'morph_nf_reset',type:'trigger'},
            field:{
                name:'10 · Сбросить оформление',
                description:'Возвращает рекомендуемые настройки Netflix Global.'
            },
            onChange:function () {
                set(KEY_ENABLED, true);
                set('morph_nf_navigation', 'rail');
                set('morph_nf_density', 'cinema');
                set('morph_nf_hero', 'large');
                set('morph_nf_cards', 'netflix');
                set('morph_nf_focus', 'strong');
                set('morph_nf_motion', true);
                set('morph_nf_low_power', false);

                lsRemove(KEY_RECOVERY);
                lsRemove(KEY_BOOT);
                startInSafeMode = false;

                injectStyle();
                if (!state.hero) createHero();
                apply();

                try {
                    if (Lampa.Noty && Lampa.Noty.show) {
                        Lampa.Noty.show('Morph UI · оформление сброшено');
                    }
                } catch (e) {}
            }
        });

        addParam({
            component:'morph_ui',
            param:{name:'morph_nf_safe_mode',type:'trigger'},
            field:{
                name:'11 · Safe Mode',
                description:'Сразу убирает все стили Morph UI, оставляя LAMPA и настройки доступными.'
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
            param:{name:'morph_nf_exit_safe',type:'trigger'},
            field:{
                name:'12 · Выйти из Safe Mode',
                description:'Сбрасывает аварийный флаг и снова применяет тему.'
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
    }

    function initNetflixDefaults() {
        if (lsGet(KEY_NF_INIT) === '1') return;

        set('morph_nf_navigation', 'rail');
        set('morph_nf_density', 'cinema');
        set('morph_nf_hero', 'large');
        set('morph_nf_cards', 'netflix');
        set('morph_nf_focus', 'strong');
        set('morph_nf_motion', true);
        set('morph_nf_low_power', false);

        lsSet(KEY_NF_INIT, '1');
    }

    function markHealthy() {
        lsSet(KEY_BOOT, 'healthy:' + VERSION);
        lsRemove(KEY_RECOVERY);
        log('healthy');

        try {
            if (Lampa.Noty && Lampa.Noty.show && lsGet('morph_ui_nf_200_seen') !== '1') {
                lsSet('morph_ui_nf_200_seen', '1');
                Lampa.Noty.show('Morph UI 2.0 · Netflix Global');
            }
        } catch (e) {}
    }

    function start() {
        if (state.started) return;

        try {
            initNetflixDefaults();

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