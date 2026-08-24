/* Lampa. Morph UI v3 Lioness Global - verification marker */
(function () {
    'use strict';

    /*
      MORPH UI v3.0.0 LIONESS GLOBAL
      Single-file build for LAMPA / LG webOS.

      Architecture:
      - one active global theme at a time;
      - theme switching never writes manual tuning values;
      - previous morph-* classes and theme artifacts are removed before apply;
      - Safe Mode inherited from the proven 0.4.x core;
      - ES5-compatible JavaScript;
      - avoids modern CSS selector/functions unsupported by older webOS.
    */

    var VERSION = '3.0.0-lioness-global';
    var STYLE_ID = 'morph-ui-style';
    var HERO_ID = 'morph-ui-hero';
    var SPLASH_ID = 'morph-ui-splash';
    var THEME_ARTIFACT_ID = 'morph-ui-theme-artifact';

    var KEY_ENABLED = 'morph_ui_enabled';
    var KEY_BOOT = 'morph_ui_boot_state';
    var KEY_RECOVERY = 'morph_ui_recovery_disabled';
    var KEY_MIGRATION = 'morph_ui_v3_migrated';
    var KEY_SPLASH_SEEN = 'morph_ui_v3_splash_seen';

    var state = {
        observer: null,
        timer: null,
        splashTimer: null,
        hero: null,
        lastCard: null,
        activeRow: null,
        started: false
    };

    function log(msg) {
        try { console.log('[Morph UI ' + VERSION + '] ' + msg); } catch (e) {}
    }

    function lsGet(key) {
        try { if (window.localStorage) return localStorage.getItem(key); } catch (e) {}
        return null;
    }

    function lsSet(key, value) {
        try { if (window.localStorage) localStorage.setItem(key, value); } catch (e) {}
    }

    function lsRemove(key) {
        try { if (window.localStorage) localStorage.removeItem(key); } catch (e) {}
    }

    function removeNode(node) {
        try { if (node && node.parentNode) node.parentNode.removeChild(node); } catch (e) {}
    }

    function addClass(el, cls) {
        try { if (el && el.classList) el.classList.add(cls); } catch (e) {}
    }

    function removeClass(el, cls) {
        try { if (el && el.classList) el.classList.remove(cls); } catch (e) {}
    }

    function hasClass(el, cls) {
        try { return !!(el && el.classList && el.classList.contains(cls)); } catch (e) { return false; }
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

    function clearRowClasses() {
        var rows, i;
        try { rows = document.querySelectorAll('.items-line.morph-row-active,.items-line.morph-row-featured'); }
        catch (e) { rows = []; }
        for (i = 0; i < rows.length; i++) {
            removeClass(rows[i], 'morph-row-active');
            removeClass(rows[i], 'morph-row-featured');
        }
        state.activeRow = null;
    }

    function removeThemeArtifacts() {
        removeNode(document.getElementById(THEME_ARTIFACT_ID));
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
            if (state.splashTimer) {
                clearTimeout(state.splashTimer);
                state.splashTimer = null;
            }
            removeNode(document.getElementById(STYLE_ID));
            removeNode(document.getElementById(HERO_ID));
            removeNode(document.getElementById(SPLASH_ID));
            removeThemeArtifacts();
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
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI: Safe Mode');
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

    try {
        if (window.localStorage && localStorage.getItem(KEY_MIGRATION) !== '1') {
            localStorage.removeItem(KEY_RECOVERY);
            localStorage.removeItem(KEY_BOOT);
            localStorage.setItem(KEY_MIGRATION, '1');
            startInSafeMode = false;
        }
    } catch (e) {}

    function css() {
        return [
            'body.morph-ui{',
            '--m-bg:#0b0d11;',
            '--m-surface:#14171d;',
            '--m-surface2:#1d2129;',
            '--m-text:#ffffff;',
            '--m-muted:rgba(255,255,255,.66);',
            '--m-line:rgba(255,255,255,.10);',
            '--m-accent:#e50914;',
            '--m-accent-soft:rgba(229,9,20,.22);',
            '--m-radius:.62em;',
            '--m-focus:1.065;',
            '--m-ui-font:1em;',
            '--m-card-font:1em;',
            '--m-text-font:1em;',
            '--m-menu-font:1em;',
            '--m-hero-font:3em;',
            '--m-speed:.18s;',
            '--m-ease:ease;',
            '--m-hero-h:63vh;',
            '--m-content-top:65vh;',
            'background:var(--m-bg)!important;',
            'color:var(--m-text)!important;',
            '}',

            'body.morph-ui,body.morph-ui #app,body.morph-ui .app{background:var(--m-bg)!important;color:var(--m-text)!important;}',

            '/* SCALE ENGINE */',
            'body.morph-ui.morph-scale-85{--m-ui-font:.85em;}',
            'body.morph-ui.morph-scale-95{--m-ui-font:.95em;}',
            'body.morph-ui.morph-scale-100{--m-ui-font:1em;}',
            'body.morph-ui.morph-scale-110{--m-ui-font:1.10em;}',
            'body.morph-ui.morph-scale-120{--m-ui-font:1.20em;}',
            'body.morph-ui.morph-cardscale-90{--m-card-font:.90em;}',
            'body.morph-ui.morph-cardscale-100{--m-card-font:1em;}',
            'body.morph-ui.morph-cardscale-110{--m-card-font:1.10em;}',
            'body.morph-ui.morph-cardscale-120{--m-card-font:1.20em;}',
            'body.morph-ui.morph-textscale-90{--m-text-font:.90em;}',
            'body.morph-ui.morph-textscale-100{--m-text-font:1em;}',
            'body.morph-ui.morph-textscale-110{--m-text-font:1.10em;}',
            'body.morph-ui.morph-textscale-120{--m-text-font:1.20em;}',
            'body.morph-ui.morph-menuscale-90{--m-menu-font:.90em;}',
            'body.morph-ui.morph-menuscale-100{--m-menu-font:1em;}',
            'body.morph-ui.morph-menuscale-110{--m-menu-font:1.10em;}',
            'body.morph-ui .menu{font-size:var(--m-menu-font);}',
            'body.morph-ui .card{font-size:var(--m-card-font);}',
            'body.morph-ui .card__title,body.morph-ui .items-line__title,body.morph-ui .settings-param{font-size:var(--m-text-font);}',
            'body.morph-ui .head,body.morph-ui .activity{font-size:var(--m-ui-font);}',

            '/* ACCENT */',
            'body.morph-ui.morph-accent-red{--m-accent:#e50914;--m-accent-soft:rgba(229,9,20,.22);}',
            'body.morph-ui.morph-accent-ice{--m-accent:#82cfff;--m-accent-soft:rgba(130,207,255,.21);}',
            'body.morph-ui.morph-accent-violet{--m-accent:#9b87ff;--m-accent-soft:rgba(155,135,255,.22);}',
            'body.morph-ui.morph-accent-cyan{--m-accent:#45e1dc;--m-accent-soft:rgba(69,225,220,.20);}',
            'body.morph-ui.morph-accent-amber{--m-accent:#ffbf55;--m-accent-soft:rgba(255,191,85,.20);}',
            'body.morph-ui.morph-accent-rose{--m-accent:#ff6f9c;--m-accent-soft:rgba(255,111,156,.21);}',

            '/* ANIMATION ENGINE */',
            'body.morph-ui.morph-anim-soft{--m-speed:.24s;--m-ease:ease;}',
            'body.morph-ui.morph-anim-snappy{--m-speed:.11s;--m-ease:ease-out;}',
            'body.morph-ui.morph-anim-cinema{--m-speed:.32s;--m-ease:cubic-bezier(.2,.72,.18,1);}',
            'body.morph-ui.morph-anim-minimal{--m-speed:.08s;--m-ease:linear;}',
            'body.morph-ui.morph-anim-off{--m-speed:.001ms;--m-ease:linear;}',
            'body.morph-ui .card,body.morph-ui .card__view,body.morph-ui .menu__item,body.morph-ui .settings-param,body.morph-ui .head__action{transition-duration:var(--m-speed)!important;transition-timing-function:var(--m-ease)!important;}',
            'body.morph-ui.morph-anim-off *,body.morph-ui.morph-anim-off *:before,body.morph-ui.morph-anim-off *:after{transition-duration:.001ms!important;animation-duration:.001ms!important;}',

            '/* MENU ANIMATIONS */',
            'body.morph-ui.morph-menuanim-slide .menu__item.focus{transform:translateX(.22em);}',
            'body.morph-ui.morph-menuanim-fade .menu__item{opacity:.64;}body.morph-ui.morph-menuanim-fade .menu__item.focus{opacity:1;}',
            'body.morph-ui.morph-menuanim-zoom .menu__item.focus{transform:scale(1.045);}',
            'body.morph-ui.morph-menuanim-lift .menu__item.focus{transform:translateY(-.10em);}',
            'body.morph-ui.morph-menuanim-rail .menu__text{opacity:.32;}body.morph-ui.morph-menuanim-rail .menu__item.focus .menu__text{opacity:1;}',

            '/* COMMON FRAME */',
            'body.morph-ui .head{background:linear-gradient(180deg,rgba(5,7,10,.92),rgba(5,7,10,.22) 72%,rgba(5,7,10,0))!important;color:var(--m-text)!important;}',
            'body.morph-ui .head__action.focus,body.morph-ui .head__action.selector.focus{color:#fff!important;transform:scale(1.06);}',
            'body.morph-ui.morph-browse .menu{background:rgba(12,14,18,.94)!important;border:1px solid var(--m-line)!important;box-shadow:0 1.1em 3em rgba(0,0,0,.30);overflow:hidden;}',
            'body.morph-ui.morph-browse .menu__item{border-radius:.42em!important;margin:.06em .30em;}',
            'body.morph-ui.morph-browse .menu__item.focus,body.morph-ui.morph-browse .menu__item.selector.focus{background:rgba(255,255,255,.10)!important;box-shadow:inset .22em 0 0 var(--m-accent);color:#fff!important;}',

            '/* HERO CORE */',
            '#morph-ui-hero{position:fixed;z-index:0;left:0;top:0;width:100%;height:var(--m-hero-h);overflow:hidden;pointer-events:none;opacity:0;background:var(--m-bg);transition:opacity var(--m-speed) var(--m-ease);}',
            'body.morph-ui.morph-browse.morph-hero-active #morph-ui-hero{opacity:1;}',
            'body.morph-ui.morph-browse.morph-hero-active #app,body.morph-ui.morph-browse.morph-hero-active .app{background:transparent!important;}',
            '#morph-ui-hero .morph-global-backdrop{position:fixed;left:-4%;top:-4%;width:108%;height:108%;background-position:center;background-size:cover;background-repeat:no-repeat;opacity:0;pointer-events:none;}',
            '#morph-ui-hero .morph-hero-image{position:absolute;left:-1%;top:-1%;width:102%;height:102%;background-position:center 22%;background-size:cover;background-repeat:no-repeat;}',
            '#morph-ui-hero .morph-hero-shade{position:absolute;left:0;top:0;right:0;bottom:0;background:linear-gradient(90deg,rgba(6,8,11,.96),rgba(6,8,11,.62) 38%,rgba(6,8,11,.08) 78%),linear-gradient(0deg,var(--m-bg) 0%,rgba(8,10,14,.86) 12%,rgba(8,10,14,0) 67%);}',
            '#morph-ui-hero .morph-hero-info{position:absolute;left:6.5em;bottom:8.2vh;width:48%;color:#fff;text-shadow:0 .12em .6em rgba(0,0,0,.58);}',
            '#morph-ui-hero .morph-hero-label{font-size:.75em;font-weight:800;letter-spacing:.16em;color:var(--m-accent);margin-bottom:.62em;}',
            '#morph-ui-hero .morph-hero-title{font-size:var(--m-hero-font);font-weight:800;line-height:1.0;letter-spacing:-.027em;max-height:2.05em;overflow:hidden;}',
            '#morph-ui-hero .morph-hero-details{margin-top:.68em;color:rgba(255,255,255,.74);font-weight:600;}',
            '#morph-ui-hero .morph-hero-meta{margin-top:.85em;color:rgba(255,255,255,.74);font-weight:600;}',
            'body.morph-ui.morph-browse.morph-hero-active .activity__body{padding-top:var(--m-content-top);}',
            'body.morph-ui.morph-heroscale-compact{--m-hero-font:2.45em;--m-hero-h:49vh;--m-content-top:50vh;}',
            'body.morph-ui.morph-heroscale-normal{--m-hero-font:3em;--m-hero-h:63vh;--m-content-top:65vh;}',
            'body.morph-ui.morph-heroscale-large{--m-hero-font:3.45em;--m-hero-h:72vh;--m-content-top:74vh;}',
            'body.morph-ui.morph-hero-off #morph-ui-hero{display:none!important;}body.morph-ui.morph-hero-off .activity__body{padding-top:0!important;}',

            '/* ROWS */',
            'body.morph-ui .items-line{position:relative;transition:opacity var(--m-speed) var(--m-ease),transform var(--m-speed) var(--m-ease),background var(--m-speed) var(--m-ease);}',
            'body.morph-ui .items-line__title{font-weight:700!important;letter-spacing:-.012em;color:rgba(255,255,255,.90)!important;}',
            'body.morph-ui.morph-spacing-tight .items-line{margin-bottom:.05em!important;}',
            'body.morph-ui.morph-spacing-normal .items-line{margin-bottom:.58em!important;}',
            'body.morph-ui.morph-spacing-air .items-line{margin-bottom:1.25em!important;}',
            'body.morph-ui.morph-rows-classic .items-line{opacity:1;}',
            'body.morph-ui.morph-rows-cinema .items-line{opacity:.68;}body.morph-ui.morph-rows-cinema .items-line.morph-row-active{opacity:1;}',
            'body.morph-ui.morph-rows-gallery .items-line{padding:.70em .75em .82em .75em;border-radius:.72em;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.035);}body.morph-ui.morph-rows-gallery .items-line.morph-row-active{background:rgba(255,255,255,.055);border-color:var(--m-line);}',
            'body.morph-ui.morph-rows-spotlight .items-line{opacity:.50;transform:scale(.992);transform-origin:left center;}body.morph-ui.morph-rows-spotlight .items-line.morph-row-active{opacity:1;transform:scale(1);}',
            'body.morph-ui .items-line.morph-row-active .items-line__title{color:#fff!important;}body.morph-ui .items-line.morph-row-active .items-line__title:before{content:"";display:inline-block;width:.22em;height:.88em;margin-right:.46em;border-radius:.18em;background:var(--m-accent);vertical-align:-.07em;}',

            '/* CARDS */',
            'body.morph-ui .card{transition:transform var(--m-speed) var(--m-ease),opacity var(--m-speed) var(--m-ease)!important;}',
            'body.morph-ui .card__view{position:relative;overflow:hidden!important;border-radius:var(--m-radius)!important;-webkit-border-radius:var(--m-radius)!important;background:var(--m-surface2)!important;border:1px solid var(--m-line);box-shadow:0 .42em 1.3em rgba(0,0,0,.24);}',
            'body.morph-ui .card__img,body.morph-ui .card__poster,body.morph-ui .card__preview,body.morph-ui .card__img img,body.morph-ui .card__view img,body.morph-ui .card__poster img,body.morph-ui .card__preview img,body.morph-ui .card__view>div,body.morph-ui .card__img>div,body.morph-ui .card__poster>div{border-radius:var(--m-radius)!important;-webkit-border-radius:var(--m-radius)!important;}',
            'body.morph-ui.morph-radius-square{--m-radius:0;}body.morph-ui.morph-radius-soft{--m-radius:.54em;}body.morph-ui.morph-radius-round{--m-radius:1.08em;}',
            'body.morph-ui.morph-focussize-calm{--m-focus:1.035;}body.morph-ui.morph-focussize-normal{--m-focus:1.065;}body.morph-ui.morph-focussize-bold{--m-focus:1.095;}',
            'body.morph-ui .card.focus .card__view,body.morph-ui .card.selector.focus .card__view,body.morph-ui .selector.focus.card .card__view{transform:scale(var(--m-focus));border-color:rgba(255,255,255,.30);box-shadow:0 0 0 .08em var(--m-accent),0 1.05em 3em rgba(0,0,0,.54);}',
            'body.morph-ui.morph-focus-lift .card.focus{transform:translateY(-.24em);}body.morph-ui.morph-focus-halo .card.focus .card__view{box-shadow:0 0 0 .08em var(--m-accent),0 0 1.8em var(--m-accent-soft),0 1em 3em rgba(0,0,0,.48);}',
            'body.morph-ui .card__title{font-weight:600!important;color:rgba(255,255,255,.82)!important;margin-top:.45em!important;}body.morph-ui .card.focus .card__title{color:#fff!important;}',
            'body.morph-ui.morph-hide-captions .card:not(.focus) .card__title{opacity:0!important;}',
            'body.morph-ui .card__vote,body.morph-ui .card__age,body.morph-ui .card__type,body.morph-ui .card__quality{background:rgba(4,5,7,.76)!important;border:1px solid var(--m-line)!important;border-radius:.22em!important;}',
            'body.morph-ui.morph-badges-compact .card__vote,body.morph-ui.morph-badges-compact .card__age,body.morph-ui.morph-badges-compact .card__type,body.morph-ui.morph-badges-compact .card__quality{font-size:.78em!important;padding:.16em .34em!important;}',
            'body.morph-ui.morph-badges-minimal .card__age,body.morph-ui.morph-badges-minimal .card__type,body.morph-ui.morph-badges-minimal .card__quality{display:none!important;}',
            'body.morph-ui.morph-badges-hidden .card__vote,body.morph-ui.morph-badges-hidden .card__age,body.morph-ui.morph-badges-hidden .card__type,body.morph-ui.morph-badges-hidden .card__quality{display:none!important;}',
            'body.morph-ui .card__progress,body.morph-ui .card__progress-bar{height:.20em!important;background:rgba(255,255,255,.20)!important;border-radius:.20em!important;overflow:hidden;}body.morph-ui .card__progress div,body.morph-ui .card__progress-bar div{background:var(--m-accent)!important;}',

            '/* IMAGE GRADE */',
            'body.morph-ui.morph-grade-neutral #morph-ui-hero .morph-hero-image,body.morph-ui.morph-grade-neutral .card__img,body.morph-ui.morph-grade-neutral .card img{filter:none;}',
            'body.morph-ui.morph-grade-cinema #morph-ui-hero .morph-hero-image{filter:saturate(.84) contrast(1.07) brightness(.86);}body.morph-ui.morph-grade-cinema .card__img,body.morph-ui.morph-grade-cinema .card img{filter:saturate(.90) contrast(1.03);}',
            'body.morph-ui.morph-grade-vivid #morph-ui-hero .morph-hero-image{filter:saturate(1.16) contrast(1.05);}body.morph-ui.morph-grade-vivid .card__img,body.morph-ui.morph-grade-vivid .card img{filter:saturate(1.10);}',
            'body.morph-ui.morph-grade-soft #morph-ui-hero .morph-hero-image{filter:saturate(.76) brightness(.92);}body.morph-ui.morph-grade-soft .card__img,body.morph-ui.morph-grade-soft .card img{filter:saturate(.84) brightness(.97);}',

            '/* FULL UI COVERAGE */',
            'body.morph-ui .full-start__background,body.morph-ui .full-start-new__background{filter:saturate(.88) contrast(1.05) brightness(.82);}',
            'body.morph-ui .full-start__background:after,body.morph-ui .full-start-new__background:after{content:"";position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none;background:linear-gradient(90deg,rgba(5,7,10,.96),rgba(5,7,10,.62) 38%,rgba(5,7,10,.08) 78%),linear-gradient(0deg,var(--m-bg) 0%,rgba(8,10,14,.48) 34%,rgba(8,10,14,0) 66%);}',
            'body.morph-ui .full-start__button,body.morph-ui .full-start-new__button,body.morph-ui .simple-button{border-radius:.34em!important;border:1px solid var(--m-line)!important;background:rgba(255,255,255,.10)!important;color:#fff!important;font-weight:700!important;}',
            'body.morph-ui .full-start__button.focus,body.morph-ui .full-start-new__button.focus,body.morph-ui .simple-button.focus,body.morph-ui .selector.focus.simple-button{background:#fff!important;color:#060606!important;transform:scale(1.025);}',
            'body.morph-ui.settings--open .settings{background:var(--m-bg)!important;}',
            'body.morph-ui.settings--open .settings__content{height:100%!important;min-height:100%!important;max-height:100%!important;background:var(--m-surface)!important;color:var(--m-text)!important;}',
            'body.morph-ui.settings--open .settings__body{min-height:0!important;height:auto!important;overflow:hidden!important;}body.morph-ui.settings--open .settings__body>.scroll{height:100%!important;max-height:100%!important;}',
            'body.morph-ui .settings-param{border-radius:.34em!important;border-bottom:1px solid rgba(255,255,255,.045);transition:background var(--m-speed) var(--m-ease),box-shadow var(--m-speed) var(--m-ease),transform var(--m-speed) var(--m-ease)!important;}',
            'body.morph-ui .settings-param.focus,body.morph-ui .settings-param.selector.focus{background:rgba(255,255,255,.08)!important;box-shadow:inset .22em 0 0 var(--m-accent);transform:translateX(.08em);}',
            'body.morph-ui .settings-param__descr{color:var(--m-muted)!important;}body.morph-ui .settings-param.focus .settings-param__descr{color:rgba(255,255,255,.88)!important;}',
            'body.morph-ui .selectbox__content,body.morph-ui .modal__content,body.morph-ui .modal__body{background:var(--m-surface)!important;color:var(--m-text)!important;border:1px solid var(--m-line)!important;border-radius:.52em!important;}',
            'body.morph-ui .selectbox-item,body.morph-ui .selectbox__item{border-radius:.28em!important;}body.morph-ui .selectbox-item.focus,body.morph-ui .selectbox__item.focus,body.morph-ui .selectbox-item.selector.focus,body.morph-ui .selectbox__item.selector.focus{background:rgba(255,255,255,.09)!important;box-shadow:inset .20em 0 0 var(--m-accent);}',
            'body.morph-ui input,body.morph-ui .search__input,body.morph-ui .simple-input{background:var(--m-surface2)!important;color:#fff!important;border:1px solid var(--m-line)!important;border-radius:.34em!important;}body.morph-ui input:focus,body.morph-ui .search__input.focus,body.morph-ui .simple-input.focus{border-color:var(--m-accent)!important;}',
            'body.morph-ui .keyboard{background:var(--m-bg)!important;}body.morph-ui .keyboard__key,body.morph-ui .keyboard-key{background:var(--m-surface2)!important;border-radius:.30em!important;}body.morph-ui .keyboard__key.focus,body.morph-ui .keyboard-key.focus{background:#fff!important;color:#000!important;}',
            'body.morph-ui .noty,body.morph-ui .noty__body{background:var(--m-surface2)!important;color:#fff!important;border:1px solid var(--m-line)!important;border-radius:.38em!important;}',
            'body.morph-ui .player-panel,body.morph-ui .player-info{background:linear-gradient(0deg,rgba(0,0,0,.95),rgba(0,0,0,.64) 64%,rgba(0,0,0,0))!important;color:#fff!important;}',
            'body.morph-ui .extensions__item,body.morph-ui .extensions__card,body.morph-ui .extension{background:var(--m-surface2)!important;border-color:var(--m-line)!important;border-radius:.56em!important;}',

            '/* OVERLAY PROTECTION */',
            'body.morph-ui.settings--open #morph-ui-hero,body.morph-ui.selectbox--open #morph-ui-hero,body.morph-ui.modal--open #morph-ui-hero,body.morph-ui.keyboard-input--visible #morph-ui-hero{opacity:0!important;visibility:hidden!important;}',
            'body.morph-ui.settings--open .activity__body,body.morph-ui.selectbox--open .activity__body,body.morph-ui.modal--open .activity__body,body.morph-ui.keyboard-input--visible .activity__body{padding-top:0!important;}',

            '/* ===================================================== */',
            '/* GLOBAL THEME: NETFLIX                                 */',
            '/* ===================================================== */',
            'body.morph-ui.morph-theme-netflix{--m-bg:#141414;--m-surface:#111;--m-surface2:#242424;--m-line:rgba(255,255,255,.09);--m-accent:#e50914;--m-accent-soft:rgba(229,9,20,.22);}',
            'body.morph-ui.morph-theme-netflix .head{background:linear-gradient(180deg,rgba(0,0,0,.98),rgba(0,0,0,.54) 62%,rgba(0,0,0,0))!important;}',
            'body.morph-ui.morph-theme-netflix .head__logo{color:#e50914!important;}',
            'body.morph-ui.morph-theme-netflix.morph-browse .menu{background:linear-gradient(90deg,rgba(0,0,0,.98),rgba(0,0,0,.82) 72%,rgba(0,0,0,0))!important;border-color:transparent!important;box-shadow:none!important;border-radius:0!important;margin:0!important;}',
            'body.morph-ui.morph-theme-netflix #morph-ui-hero .morph-hero-image{filter:saturate(.84) contrast(1.08) brightness(.80);}',
            'body.morph-ui.morph-theme-netflix #morph-ui-hero .morph-hero-shade{background:linear-gradient(90deg,rgba(0,0,0,.98),rgba(0,0,0,.75) 31%,rgba(0,0,0,.19) 66%,rgba(0,0,0,.03)),linear-gradient(0deg,#141414 0%,rgba(20,20,20,.97) 9%,rgba(20,20,20,.16) 50%,rgba(20,20,20,0) 73%);}',
            'body.morph-ui.morph-theme-netflix #morph-ui-hero .morph-hero-info{left:4.6em;width:43%;bottom:10vh;}body.morph-ui.morph-theme-netflix #morph-ui-hero .morph-hero-title{font-weight:900;}body.morph-ui.morph-theme-netflix #morph-ui-hero .morph-hero-label{color:#e50914;}',
            'body.morph-ui.morph-theme-netflix #morph-ui-hero .morph-hero-meta{display:inline-block;padding:.54em .92em;background:#fff;color:#000;border-radius:.16em;text-shadow:none;font-weight:800;}',
            'body.morph-ui.morph-theme-netflix .card__progress div,body.morph-ui.morph-theme-netflix .card__progress-bar div{background:#e50914!important;}',
            'body.morph-ui.morph-theme-netflix .settings-param.focus,body.morph-ui.morph-theme-netflix .selectbox__item.focus{box-shadow:inset .22em 0 0 #e50914!important;}',

            '/* ===================================================== */',
            '/* GLOBAL THEME: GLASS                                   */',
            '/* ===================================================== */',
            'body.morph-ui.morph-theme-glass{--m-bg:#080b12;--m-surface:rgba(18,23,34,.90);--m-surface2:rgba(31,37,50,.88);--m-line:rgba(255,255,255,.15);}',
            'body.morph-ui.morph-theme-glass,body.morph-ui.morph-theme-glass #app,body.morph-ui.morph-theme-glass .app{background:#080b12!important;}',
            'body.morph-ui.morph-theme-glass #morph-ui-hero .morph-global-backdrop{opacity:.30;filter:blur(22px) saturate(1.12);transform:scale(1.10);}',
            'body.morph-ui.morph-theme-glass #morph-ui-hero{left:2.2%;top:5.1em;width:95.6%;height:51vh;border:1px solid rgba(255,255,255,.18);border-radius:1.15em;box-shadow:0 1.4em 4.3em rgba(0,0,0,.38);background:rgba(15,19,29,.75);}',
            'body.morph-ui.morph-theme-glass #morph-ui-hero .morph-hero-image{left:0;top:0;width:100%;height:100%;border-radius:1.15em;filter:saturate(.98) brightness(.82);}',
            'body.morph-ui.morph-theme-glass #morph-ui-hero .morph-hero-shade{border-radius:1.15em;background:linear-gradient(90deg,rgba(9,12,19,.92),rgba(9,12,19,.60) 42%,rgba(9,12,19,.10) 80%),linear-gradient(0deg,rgba(8,11,18,.86),rgba(8,11,18,0) 58%);}',
            'body.morph-ui.morph-theme-glass #morph-ui-hero .morph-hero-info{left:3.1em;bottom:3.1em;width:46%;}',
            'body.morph-ui.morph-theme-glass #morph-ui-hero .morph-hero-title{font-weight:700;}',
            'body.morph-ui.morph-theme-glass #morph-ui-hero .morph-hero-meta{display:inline-block;padding:.46em .78em;border:1px solid rgba(255,255,255,.20);border-radius:.52em;background:rgba(255,255,255,.10);color:#fff;}',
            'body.morph-ui.morph-theme-glass.morph-heroscale-compact #morph-ui-hero{height:42vh;}body.morph-ui.morph-theme-glass.morph-heroscale-compact.morph-browse.morph-hero-active .activity__body{padding-top:55vh;}',
            'body.morph-ui.morph-theme-glass.morph-heroscale-normal #morph-ui-hero{height:51vh;}body.morph-ui.morph-theme-glass.morph-heroscale-normal.morph-browse.morph-hero-active .activity__body{padding-top:65vh;}',
            'body.morph-ui.morph-theme-glass.morph-heroscale-large #morph-ui-hero{height:60vh;}body.morph-ui.morph-theme-glass.morph-heroscale-large.morph-browse.morph-hero-active .activity__body{padding-top:74vh;}',
            'body.morph-ui.morph-theme-glass .head{background:rgba(10,13,20,.82)!important;border-bottom:1px solid rgba(255,255,255,.09);}',
            'body.morph-ui.morph-theme-glass.morph-browse .menu{background:rgba(17,21,31,.84)!important;border:1px solid rgba(255,255,255,.15)!important;border-radius:1em!important;margin:.58em 0 .58em .58em!important;box-shadow:0 1em 3em rgba(0,0,0,.28)!important;}',
            'body.morph-ui.morph-theme-glass .card__view{background:rgba(31,37,50,.88)!important;border-color:rgba(255,255,255,.16)!important;box-shadow:0 .55em 1.7em rgba(0,0,0,.28);}',
            'body.morph-ui.morph-theme-glass .settings__content,body.morph-ui.morph-theme-glass .selectbox__content,body.morph-ui.morph-theme-glass .modal__content{background:rgba(14,18,27,.96)!important;}',
            'body.morph-ui.morph-theme-glass .settings-param.focus{background:rgba(255,255,255,.10)!important;box-shadow:inset .22em 0 0 var(--m-accent),0 0 1.2em var(--m-accent-soft);}',

            '/* ===================================================== */',
            '/* GLOBAL THEME: BLACK GLASS                             */',
            '/* ===================================================== */',
            'body.morph-ui.morph-theme-blackglass{--m-bg:#050608;--m-surface:#101216;--m-surface2:#191c22;--m-line:rgba(255,255,255,.12);}',
            'body.morph-ui.morph-theme-blackglass .head{background:linear-gradient(180deg,rgba(5,6,8,.90),rgba(5,6,8,.12))!important;}',
            'body.morph-ui.morph-theme-blackglass.morph-browse .menu{background:rgba(14,16,20,.92)!important;border-radius:1.05em!important;border-color:rgba(255,255,255,.12)!important;}',
            'body.morph-ui.morph-theme-blackglass #morph-ui-hero .morph-hero-image{filter:saturate(.74) brightness(.84);}',
            'body.morph-ui.morph-theme-blackglass .card__view{box-shadow:0 .75em 2.2em rgba(0,0,0,.34);}',

            '/* ===================================================== */',
            '/* GLOBAL THEME: PRIME                                   */',
            '/* ===================================================== */',
            'body.morph-ui.morph-theme-prime{--m-bg:#07131d;--m-surface:#0c1c28;--m-surface2:#102532;--m-line:rgba(88,177,225,.14);--m-accent:#28a8e0;--m-accent-soft:rgba(40,168,224,.22);}',
            'body.morph-ui.morph-theme-prime .head{background:linear-gradient(180deg,rgba(3,13,21,.96),rgba(3,13,21,.25))!important;}',
            'body.morph-ui.morph-theme-prime.morph-browse .menu{background:rgba(8,25,37,.94)!important;border-color:rgba(70,164,215,.16)!important;}',
            'body.morph-ui.morph-theme-prime #morph-ui-hero .morph-hero-shade{background:linear-gradient(90deg,rgba(5,18,28,.97),rgba(5,18,28,.66) 38%,rgba(5,18,28,.05) 79%),linear-gradient(0deg,#07131d 0%,rgba(7,19,29,.92) 10%,rgba(7,19,29,0) 67%);}',
            'body.morph-ui.morph-theme-prime .card__view{background:#102532!important;border-color:rgba(70,164,215,.12)!important;}',

            '/* SPLASH */',
            '#morph-ui-splash{position:fixed;z-index:9999;left:0;top:0;right:0;bottom:0;background:radial-gradient(circle at 50% 36%,rgba(255,174,103,.24),rgba(255,174,103,0) 30%),linear-gradient(145deg,#070a10 0%,#16111a 48%,#2b1720 100%);display:flex;align-items:center;justify-content:center;overflow:hidden;opacity:1;transition:opacity .42s ease;}',
            '#morph-ui-splash.morph-splash-out{opacity:0;}',
            '#morph-ui-splash .morph-splash-orbit{position:absolute;width:31em;height:31em;border-radius:50%;border:1px solid rgba(255,255,255,.07);box-shadow:0 0 5em rgba(255,134,83,.08);}',
            '#morph-ui-splash .morph-splash-card{position:relative;text-align:center;transform:translateY(-.6em);}',
            '#morph-ui-splash .morph-lioness{width:10.5em;height:10.5em;filter:drop-shadow(0 1.2em 1.9em rgba(0,0,0,.38));}',
            '#morph-ui-splash .morph-splash-name{margin-top:.72em;color:#fff;font-size:1.45em;font-weight:800;letter-spacing:.14em;}',
            '#morph-ui-splash .morph-splash-sub{margin-top:.42em;color:rgba(255,255,255,.54);font-size:.78em;letter-spacing:.18em;text-transform:uppercase;}',
            '#morph-ui-splash.morph-splash-zoom .morph-splash-card{animation:morphSplashZoom 1.45s ease both;}',
            '#morph-ui-splash.morph-splash-fade .morph-splash-card{animation:morphSplashFade 1.45s ease both;}',
            '#morph-ui-splash.morph-splash-rise .morph-splash-card{animation:morphSplashRise 1.45s ease both;}',
            '@keyframes morphSplashZoom{0%{opacity:0;transform:scale(.82) translateY(-.6em)}45%{opacity:1;transform:scale(1.04) translateY(-.6em)}100%{opacity:1;transform:scale(1) translateY(-.6em)}}',
            '@keyframes morphSplashFade{0%{opacity:0}55%{opacity:1}100%{opacity:1}}',
            '@keyframes morphSplashRise{0%{opacity:0;transform:translateY(1.5em)}60%{opacity:1;transform:translateY(-.8em)}100%{opacity:1;transform:translateY(-.6em)}}',

            '/* LG PERFORMANCE */',
            'body.morph-ui.morph-low-power #morph-ui-hero .morph-global-backdrop{display:none!important;}',
            'body.morph-ui.morph-low-power #morph-ui-hero .morph-hero-image,body.morph-ui.morph-low-power .card__img,body.morph-ui.morph-low-power .card img,body.morph-ui.morph-low-power .full-start__background,body.morph-ui.morph-low-power .full-start-new__background{filter:none!important;}',
            'body.morph-ui.morph-low-power .card__view,body.morph-ui.morph-low-power .menu{box-shadow:none!important;}',
            'body.morph-ui.morph-low-power *,body.morph-ui.morph-low-power *:before,body.morph-ui.morph-low-power *:after{transition-duration:.05s!important;animation-duration:.05s!important;}',

            '@media (max-height:760px){#morph-ui-hero .morph-hero-title{font-size:2.55em;}#morph-ui-hero .morph-hero-info{left:5.2em;bottom:6.6vh;width:52%;}}'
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

    function lionessSvg() {
        return '' +
        '<svg class="morph-lioness" viewBox="0 0 240 240" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
        '<defs>' +
        '<linearGradient id="lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffc279"/><stop offset=".52" stop-color="#df8a52"/><stop offset="1" stop-color="#9b4d3f"/></linearGradient>' +
        '<linearGradient id="lm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0d2"/><stop offset="1" stop-color="#e7b18d"/></linearGradient>' +
        '</defs>' +
        '<circle cx="120" cy="120" r="103" fill="rgba(255,255,255,.035)" stroke="rgba(255,255,255,.10)" stroke-width="2"/>' +
        '<path d="M57 82C33 60 34 36 42 25C65 26 83 42 91 62Z" fill="#8f493e"/>' +
        '<path d="M183 82C207 60 206 36 198 25C175 26 157 42 149 62Z" fill="#8f493e"/>' +
        '<path d="M54 70C43 55 45 43 48 37C61 40 71 49 78 61Z" fill="#f2a66b"/>' +
        '<path d="M186 70C197 55 195 43 192 37C179 40 169 49 162 61Z" fill="#f2a66b"/>' +
        '<path d="M120 43C82 43 56 74 57 119C58 170 82 203 120 207C158 203 182 170 183 119C184 74 158 43 120 43Z" fill="url(#lf)"/>' +
        '<path d="M70 107C82 83 99 76 120 76C141 76 158 83 170 107C164 86 153 63 120 60C87 63 76 86 70 107Z" fill="#a95443" opacity=".72"/>' +
        '<path d="M73 115C83 100 95 96 108 102C101 119 91 126 78 125Z" fill="#2b2424"/>' +
        '<path d="M167 115C157 100 145 96 132 102C139 119 149 126 162 125Z" fill="#2b2424"/>' +
        '<ellipse cx="94" cy="111" rx="8" ry="5" fill="#ffe6a5"/><ellipse cx="146" cy="111" rx="8" ry="5" fill="#ffe6a5"/>' +
        '<ellipse cx="95" cy="111" rx="3" ry="4" fill="#151313"/><ellipse cx="145" cy="111" rx="3" ry="4" fill="#151313"/>' +
        '<path d="M87 143C93 129 106 124 120 126C134 124 147 129 153 143C157 160 143 179 120 181C97 179 83 160 87 143Z" fill="url(#lm)"/>' +
        '<path d="M109 143C113 137 127 137 131 143C128 150 124 154 120 154C116 154 112 150 109 143Z" fill="#4a2b2d"/>' +
        '<path d="M120 154V165" stroke="#6f3e3d" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M120 165C111 170 103 168 98 164M120 165C129 170 137 168 142 164" fill="none" stroke="#6f3e3d" stroke-width="3" stroke-linecap="round"/>' +
        '<path d="M72 140L38 132M74 150L34 150M77 160L43 170M168 140L202 132M166 150L206 150M163 160L197 170" stroke="rgba(255,240,220,.66)" stroke-width="2" stroke-linecap="round"/>' +
        '<path d="M80 91C88 82 98 79 107 82M160 91C152 82 142 79 133 82" fill="none" stroke="#743e37" stroke-width="5" stroke-linecap="round"/>' +
        '<path d="M75 187C91 201 102 207 120 208C138 207 149 201 165 187" fill="none" stroke="rgba(255,223,185,.38)" stroke-width="5" stroke-linecap="round"/>' +
        '</svg>';
    }

    function createSplash() {
        if (!yes(get('morph_ui_splash', true))) return;
        removeNode(document.getElementById(SPLASH_ID));

        var splash = document.createElement('div');
        splash.id = SPLASH_ID;
        splash.className = 'morph-splash-' + get('morph_ui_splash_anim', 'zoom');
        splash.innerHTML = '<div class="morph-splash-orbit"></div><div class="morph-splash-card">' +
            lionessSvg() +
            '<div class="morph-splash-name">LIONESS</div>' +
            '<div class="morph-splash-sub">Morph UI</div>' +
            '</div>';
        document.body.appendChild(splash);

        var delay = get('morph_ui_splash_time', 'normal') === 'short' ? 1100 : 1800;
        state.splashTimer = setTimeout(function () {
            try { addClass(splash, 'morph-splash-out'); } catch (e) {}
            setTimeout(function () { removeNode(splash); }, 470);
        }, delay);
    }

    function createHero() {
        removeNode(document.getElementById(HERO_ID));
        var hero = document.createElement('div');
        hero.id = HERO_ID;
        hero.innerHTML =
            '<div class="morph-global-backdrop"></div>' +
            '<div class="morph-hero-image"></div>' +
            '<div class="morph-hero-shade"></div>' +
            '<div class="morph-hero-info">' +
                '<div class="morph-hero-label">РЕКОМЕНДАЦИЯ</div>' +
                '<div class="morph-hero-title"></div>' +
                '<div class="morph-hero-details"></div>' +
                '<div class="morph-hero-meta">OK · открыть</div>' +
            '</div>';
        if (document.body.firstChild) document.body.insertBefore(hero, document.body.firstChild);
        else document.body.appendChild(hero);
        state.hero = hero;
    }

    function isDetail() {
        try { return !!document.querySelector('.full-start,.full-start-new'); }
        catch (e) { return false; }
    }

    function isOverlay() {
        if (!document.body || !document.body.classList) return false;
        try {
            if (document.body.classList.contains('settings--open')) return true;
            if (document.body.classList.contains('selectbox--open')) return true;
            if (document.body.classList.contains('modal--open')) return true;
            if (document.body.classList.contains('keyboard-input--visible')) return true;
        } catch (e) {}
        return false;
    }

    function visibleCardsCount() {
        var cards, i, r, count = 0;
        try { cards = document.querySelectorAll('.card'); } catch (e) { return 0; }
        for (i = 0; i < cards.length; i++) {
            try {
                r = cards[i].getBoundingClientRect();
                if (r.width > 20 && r.height > 20 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight) {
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
        if (visibleCardsCount() >= 2) addClass(document.body, 'morph-browse');
    }

    function findImage(card) {
        var selectors = ['.card__img img','.card__view img','.card__img','.card__view','img'];
        var i, el, src, bg, match;
        if (!card) return '';
        for (i = 0; i < selectors.length; i++) {
            try { el = card.querySelector(selectors[i]); } catch (e) { el = null; }
            if (!el) continue;
            try {
                if (el.getAttribute) {
                    src = el.getAttribute('data-src') || el.getAttribute('data-original') || el.getAttribute('src');
                    if (src && src.indexOf('data:image') !== 0) return src;
                    if (src && src.indexOf('data:image') === 0) return src;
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
            try { el = card.querySelector(selectors[i]); } catch (e) { el = null; }
            if (!el) continue;
            txt = String(el.textContent || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
            if (txt) return txt;
        }
        try { return card.getAttribute('title') || ''; } catch (e2) { return ''; }
    }

    function findHeroDetails(card) {
        var selectors = ['.card__vote','.card__year','.card__quality','.card__type','.card__age'];
        var result = [], i, el, txt;
        if (!card) return '';
        for (i = 0; i < selectors.length; i++) {
            try { el = card.querySelector(selectors[i]); } catch (e) { el = null; }
            if (!el) continue;
            txt = String(el.textContent || '').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
            if (txt && result.indexOf(txt) < 0) result.push(txt);
            if (result.length >= 3) break;
        }
        return result.join('  ·  ');
    }

    function focusedCard() {
        var list, i, r;
        try { list = document.querySelectorAll('.card.focus,.card.selector.focus,.selector.focus.card'); }
        catch (e) { return null; }
        for (i = 0; i < list.length; i++) {
            try {
                r = list[i].getBoundingClientRect();
                if (r.width > 0 && r.height > 0) return list[i];
            } catch (e2) { return list[i]; }
        }
        return null;
    }

    function parentRow(card) {
        var node = card;
        while (node && node !== document.body) {
            if (hasClass(node, 'items-line')) return node;
            node = node.parentNode;
        }
        return null;
    }

    function updateRows(card) {
        var rows, i, row, rect, firstVisible = null;
        try { rows = document.querySelectorAll('.items-line'); } catch (e) { return; }
        for (i = 0; i < rows.length; i++) {
            removeClass(rows[i], 'morph-row-active');
            removeClass(rows[i], 'morph-row-featured');
            if (!firstVisible) {
                try {
                    rect = rows[i].getBoundingClientRect();
                    if (rect.width > 40 && rect.height > 40 && rect.bottom > 0 && rect.top < window.innerHeight) firstVisible = rows[i];
                } catch (e2) {}
            }
        }
        if (firstVisible) addClass(firstVisible, 'morph-row-featured');
        row = parentRow(card);
        if (row) {
            addClass(row, 'morph-row-active');
            state.activeRow = row;
        }
    }

    function updateHero(card) {
        var image, title, details, imageEl, backdropEl, titleEl, detailsEl;
        updateRows(card);

        if (!yes(get('morph_ui_hero', true))) {
            removeClass(document.body, 'morph-hero-active');
            return;
        }

        updateMode();
        if (!hasClass(document.body, 'morph-browse')) {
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
            backdropEl = state.hero.querySelector('.morph-global-backdrop');
            titleEl = state.hero.querySelector('.morph-hero-title');
            detailsEl = state.hero.querySelector('.morph-hero-details');
            if (imageEl) imageEl.style.backgroundImage = 'url("' + String(image).replace(/"/g, '%22') + '")';
            if (backdropEl) backdropEl.style.backgroundImage = 'url("' + String(image).replace(/"/g, '%22') + '")';
            if (titleEl) titleEl.textContent = title;
            if (detailsEl) {
                detailsEl.textContent = details;
                detailsEl.style.display = yes(get('morph_ui_hero_info', true)) && details ? 'block' : 'none';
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
                if (!hasClass(document.body, 'morph-browse')) {
                    removeClass(document.body, 'morph-hero-active');
                    return;
                }
                card = focusedCard();
                if (card) updateHero(card);
                else if (state.lastCard && document.documentElement.contains(state.lastCard)) updateHero(state.lastCard);
            } catch (e) { log('scan error'); }
        }, 45);
    }

    function observe() {
        if (!window.MutationObserver) {
            setInterval(scan, 650);
            return;
        }
        try {
            state.observer = new MutationObserver(function (mutations) {
                var i, m, t;
                for (i = 0; i < mutations.length; i++) {
                    m = mutations[i];
                    if (m.type === 'childList') { scan(); return; }
                    if (m.type === 'attributes') {
                        t = m.target;
                        if (t === document.body) { scan(); return; }
                        if (t && t.classList && (t.classList.contains('card') || t.classList.contains('activity') || t.classList.contains('focus'))) { scan(); return; }
                    }
                }
            });
            state.observer.observe(document.body, {subtree:true,childList:true,attributes:true,attributeFilter:['class','src','style']});
        } catch (e) { setInterval(scan, 650); }
    }

    function createThemeArtifact(theme) {
        removeThemeArtifacts();
        var artifact = document.createElement('div');
        artifact.id = THEME_ARTIFACT_ID;
        artifact.setAttribute('data-theme', theme);
        artifact.style.display = 'none';
        document.body.appendChild(artifact);
    }

    function apply() {
        if (!document.body) return;
        clearMorphClasses();
        clearRowClasses();
        removeThemeArtifacts();

        if (!yes(get(KEY_ENABLED, true))) {
            clean();
            return;
        }

        var theme = get('morph_ui_theme', 'glass');
        addClass(document.body, 'morph-ui');
        addClass(document.body, 'morph-theme-' + theme);
        addClass(document.body, 'morph-accent-' + get('morph_ui_accent', 'cyan'));
        addClass(document.body, 'morph-scale-' + get('morph_ui_scale', '100'));
        addClass(document.body, 'morph-cardscale-' + get('morph_ui_card_scale', '100'));
        addClass(document.body, 'morph-textscale-' + get('morph_ui_text_scale', '100'));
        addClass(document.body, 'morph-menuscale-' + get('morph_ui_menu_scale', '100'));
        addClass(document.body, 'morph-heroscale-' + get('morph_ui_hero_scale', 'normal'));
        addClass(document.body, 'morph-rows-' + get('morph_ui_rows', 'cinema'));
        addClass(document.body, 'morph-spacing-' + get('morph_ui_spacing', 'normal'));
        addClass(document.body, 'morph-radius-' + get('morph_ui_radius', 'soft'));
        addClass(document.body, 'morph-focus-' + get('morph_ui_focus', 'clean'));
        addClass(document.body, 'morph-focussize-' + get('morph_ui_focus_size', 'normal'));
        addClass(document.body, 'morph-grade-' + get('morph_ui_grade', 'neutral'));
        addClass(document.body, 'morph-badges-' + get('morph_ui_badges', 'normal'));
        addClass(document.body, 'morph-anim-' + get('morph_ui_animation', 'soft'));
        addClass(document.body, 'morph-menuanim-' + get('morph_ui_menu_animation', 'slide'));

        if (!yes(get('morph_ui_hero', true))) addClass(document.body, 'morph-hero-off');
        if (yes(get('morph_ui_hide_captions', false))) addClass(document.body, 'morph-hide-captions');
        if (yes(get('morph_ui_low_power', false))) addClass(document.body, 'morph-low-power');

        createThemeArtifact(theme);
        updateMode();
        scan();
    }

    function addParam(config) {
        try { if (Lampa.SettingsApi && Lampa.SettingsApi.addParam) Lampa.SettingsApi.addParam(config); } catch (e) {}
    }

    function addComponent(id, name, icon) {
        try { if (Lampa.SettingsApi && Lampa.SettingsApi.addComponent) Lampa.SettingsApi.addComponent({component:id,name:name,icon:icon}); } catch (e) {}
    }

    function registerSettings() {
        if (!Lampa.SettingsApi || window.__morph_ui_v3_settings) return;
        window.__morph_ui_v3_settings = true;

        var iconTheme = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="17" stroke="currentColor" stroke-width="3"/><path d="M13 28C18 16 27 13 36 18C33 31 24 36 13 28Z" stroke="currentColor" stroke-width="3"/></svg>';
        var iconLayout = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="7" width="11" height="34" rx="3" stroke="currentColor" stroke-width="3"/><rect x="21" y="7" width="22" height="14" rx="3" stroke="currentColor" stroke-width="3"/><rect x="21" y="27" width="22" height="14" rx="3" stroke="currentColor" stroke-width="3"/></svg>';
        var iconHero = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="8" width="38" height="32" rx="5" stroke="currentColor" stroke-width="3"/><path d="M9 33L18 23L24 28L31 19L39 29" stroke="currentColor" stroke-width="3"/></svg>';
        var iconCards = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="10" width="17" height="28" rx="4" stroke="currentColor" stroke-width="3"/><rect x="26" y="10" width="17" height="28" rx="4" stroke="currentColor" stroke-width="3"/></svg>';
        var iconAnim = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 29C14 12 26 10 40 19M40 19L34 12M40 19L31 22" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><path d="M40 31C34 38 24 40 14 35" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
        var iconSystem = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="7" stroke="currentColor" stroke-width="3"/><path d="M24 7V12M24 36V41M7 24H12M36 24H41M12 12L16 16M32 32L36 36M36 12L32 16M16 32L12 36" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

        addComponent('morph_theme', 'Morph UI · Темы', iconTheme);
        addComponent('morph_layout', 'Morph UI · Масштаб', iconLayout);
        addComponent('morph_hero', 'Morph UI · Hero', iconHero);
        addComponent('morph_cards', 'Morph UI · Карточки', iconCards);
        addComponent('morph_animation', 'Morph UI · Анимации', iconAnim);
        addComponent('morph_system', 'Morph UI · Система', iconSystem);

        addParam({component:'morph_theme',param:{name:KEY_ENABLED,type:'trigger','default':true},field:{name:'Morph UI',description:'Главный выключатель. Safe Mode остаётся независимым.'},onChange:function(){if(yes(get(KEY_ENABLED,true))){lsRemove(KEY_RECOVERY);lsRemove(KEY_BOOT);startInSafeMode=false;injectStyle();if(!state.hero)createHero();apply();}else{clean();lsSet(KEY_BOOT,'disabled-by-user');}}});
        addParam({component:'morph_theme',param:{name:'morph_ui_theme',type:'select',values:{glass:'Glass · Accent Blur',netflix:'Netflix · Cinema Red',blackglass:'Black Glass · Minimal',prime:'Prime · Deep Blue'},'default':'glass'},field:{name:'Глобальная тема',description:'Темы взаимоисключающие. При переключении предыдущая тема полностью очищается.'},onChange:apply});
        addParam({component:'morph_theme',param:{name:'morph_ui_accent',type:'select',values:{red:'Red',ice:'Ice',violet:'Violet',cyan:'Cyan',amber:'Amber',rose:'Rose'},'default':'cyan'},field:{name:'Акцентный цвет',description:'Особенно заметен в Glass, фокусе, настройках и progress.'},onChange:apply});

        addParam({component:'morph_layout',param:{name:'morph_ui_scale',type:'select',values:{85:'85%',95:'95%',100:'100%',110:'110%',120:'120%'},'default':'100'},field:{name:'Общий масштаб',description:'Общий размер интерфейса.'},onChange:apply});
        addParam({component:'morph_layout',param:{name:'morph_ui_card_scale',type:'select',values:{90:'90%',100:'100%',110:'110%',120:'120%'},'default':'100'},field:{name:'Масштаб карточек',description:'Меняет размер карточек независимо от текста.'},onChange:apply});
        addParam({component:'morph_layout',param:{name:'morph_ui_text_scale',type:'select',values:{90:'90%',100:'100%',110:'110%',120:'120%'},'default':'100'},field:{name:'Масштаб текста',description:'Подписи карточек, заголовки и параметры настроек.'},onChange:apply});
        addParam({component:'morph_layout',param:{name:'morph_ui_menu_scale',type:'select',values:{90:'90%',100:'100%',110:'110%'},'default':'100'},field:{name:'Масштаб меню',description:'Размер бокового меню отдельно от остального UI.'},onChange:apply});
        addParam({component:'morph_layout',param:{name:'morph_ui_rows',type:'select',values:{classic:'Classic',cinema:'Cinema',gallery:'Gallery',spotlight:'Spotlight'},'default':'cinema'},field:{name:'Стиль рядов',description:'Иерархия полок с контентом.'},onChange:apply});
        addParam({component:'morph_layout',param:{name:'morph_ui_spacing',type:'select',values:{tight:'Плотно',normal:'Нормально',air:'Воздушно'},'default':'normal'},field:{name:'Расстояние между рядами',description:'Вертикальный ритм главной.'},onChange:apply});

        addParam({component:'morph_hero',param:{name:'morph_ui_hero',type:'trigger','default':true},field:{name:'Панель рекомендаций',description:'В Netflix это cinematic Hero, в Glass отдельная стеклянная верхняя панель.'},onChange:apply});
        addParam({component:'morph_hero',param:{name:'morph_ui_hero_scale',type:'select',values:{compact:'Compact',normal:'Normal',large:'Large'},'default':'normal'},field:{name:'Масштаб Hero',description:'Высота и размер текста панели рекомендаций.'},onChange:apply});
        addParam({component:'morph_hero',param:{name:'morph_ui_hero_info',type:'trigger','default':true},field:{name:'Информация в Hero',description:'Рейтинг, год и качество, если доступны.'},onChange:scan});

        addParam({component:'morph_cards',param:{name:'morph_ui_radius',type:'select',values:{square:'Без скругления',soft:'Мягкие',round:'Сильные'},'default':'soft'},field:{name:'Форма карточек',description:'Включая внутренние изображения и вложенные контейнеры.'},onChange:apply});
        addParam({component:'morph_cards',param:{name:'morph_ui_focus',type:'select',values:{clean:'Clean',lift:'Lift',halo:'Halo'},'default':'clean'},field:{name:'Тип фокуса',description:'Характер выделения активной карточки.'},onChange:apply});
        addParam({component:'morph_cards',param:{name:'morph_ui_focus_size',type:'select',values:{calm:'Calm',normal:'Normal',bold:'Bold'},'default':'normal'},field:{name:'Сила фокуса',description:'Насколько карточка увеличивается.'},onChange:apply});
        addParam({component:'morph_cards',param:{name:'morph_ui_grade',type:'select',values:{neutral:'Neutral',cinema:'Cinema',vivid:'Vivid',soft:'Soft'},'default':'neutral'},field:{name:'Цветокоррекция',description:'Изображения карточек и Hero.'},onChange:apply});
        addParam({component:'morph_cards',param:{name:'morph_ui_badges',type:'select',values:{normal:'Normal',compact:'Compact',minimal:'Minimal',hidden:'Hidden'},'default':'normal'},field:{name:'Бейджи',description:'Рейтинг, качество, возраст и тип.'},onChange:apply});
        addParam({component:'morph_cards',param:{name:'morph_ui_hide_captions',type:'trigger','default':false},field:{name:'Подпись только при фокусе',description:'Скрывает название неактивных карточек.'},onChange:apply});

        addParam({component:'morph_animation',param:{name:'morph_ui_animation',type:'select',values:{soft:'Soft',snappy:'Snappy',cinema:'Cinematic',minimal:'Minimal',off:'Off'},'default':'soft'},field:{name:'Анимация интерфейса',description:'Скорость и характер переходов всего UI.'},onChange:apply});
        addParam({component:'morph_animation',param:{name:'morph_ui_menu_animation',type:'select',values:{slide:'Slide',fade:'Fade',zoom:'Zoom',lift:'Lift',rail:'Rail Focus'},'default':'slide'},field:{name:'Анимация меню',description:'Отдельное поведение фокуса боковой навигации.'},onChange:apply});
        addParam({component:'morph_animation',param:{name:'morph_ui_splash_anim',type:'select',values:{zoom:'Zoom',fade:'Fade',rise:'Rise'},'default':'zoom'},field:{name:'Анимация Lioness Splash',description:'Анимация мордочки львицы при запуске.'},onChange:function(){}});

        addParam({component:'morph_system',param:{name:'morph_ui_splash',type:'trigger','default':true},field:{name:'Lioness Splash',description:'Внутренний экран запуска Morph UI с мультипликационной львицей.'},onChange:function(){}});
        addParam({component:'morph_system',param:{name:'morph_ui_splash_time',type:'select',values:{short:'Короткий',normal:'Обычный'},'default':'normal'},field:{name:'Длительность Splash',description:'1100 или 1800 мс.'},onChange:function(){}});
        addParam({component:'morph_system',param:{name:'morph_ui_low_power',type:'trigger','default':false},field:{name:'LG Performance',description:'Отключает blur/filter и тяжёлые тени на слабом webOS.'},onChange:apply});
        addParam({component:'morph_system',param:{name:'morph_ui_version_check',type:'trigger'},field:{name:'Проверить версию',description:'Должно показать 3.0.0-lioness-global.'},onChange:function(){try{if(Lampa.Noty&&Lampa.Noty.show)Lampa.Noty.show('Morph UI '+VERSION);}catch(e){}}});
        addParam({component:'morph_system',param:{name:'morph_ui_reset',type:'trigger'},field:{name:'Сбросить Morph UI',description:'Возвращает рекомендуемый Glass-профиль. Настройки самой LAMPA не затрагиваются.'},onChange:function(){
            set(KEY_ENABLED,true);set('morph_ui_theme','glass');set('morph_ui_accent','cyan');set('morph_ui_scale','100');set('morph_ui_card_scale','100');set('morph_ui_text_scale','100');set('morph_ui_menu_scale','100');set('morph_ui_rows','cinema');set('morph_ui_spacing','normal');set('morph_ui_hero',true);set('morph_ui_hero_scale','normal');set('morph_ui_hero_info',true);set('morph_ui_radius','soft');set('morph_ui_focus','clean');set('morph_ui_focus_size','normal');set('morph_ui_grade','neutral');set('morph_ui_badges','normal');set('morph_ui_hide_captions',false);set('morph_ui_animation','soft');set('morph_ui_menu_animation','slide');set('morph_ui_splash',true);set('morph_ui_splash_anim','zoom');set('morph_ui_splash_time','normal');set('morph_ui_low_power',false);lsRemove(KEY_RECOVERY);lsRemove(KEY_BOOT);startInSafeMode=false;injectStyle();if(!state.hero)createHero();apply();
        }});
        addParam({component:'morph_system',param:{name:'morph_ui_safe',type:'trigger'},field:{name:'Safe Mode',description:'Немедленно убирает Morph UI, но оставляет LAMPA и настройки доступными.'},onChange:function(){startInSafeMode=true;disableRecovery('settings safe mode');try{if(Lampa.Noty&&Lampa.Noty.show)Lampa.Noty.show('Morph UI: Safe Mode');}catch(e){}}});
        addParam({component:'morph_system',param:{name:'morph_ui_exit_safe',type:'trigger'},field:{name:'Выйти из Safe Mode',description:'Сбрасывает аварийный флаг и снова применяет Morph UI.'},onChange:function(){lsRemove(KEY_RECOVERY);lsRemove(KEY_BOOT);startInSafeMode=false;set(KEY_ENABLED,true);try{injectStyle();if(!state.hero)createHero();apply();if(Lampa.Noty&&Lampa.Noty.show)Lampa.Noty.show('Morph UI включён');}catch(e){startInSafeMode=true;disableRecovery('failed to exit safe mode');}}});
    }

    function markHealthy() {
        lsSet(KEY_BOOT, 'healthy:' + VERSION);
        lsRemove(KEY_RECOVERY);
        log('healthy');
    }

    function start() {
        if (state.started) return;
        try {
            registerSettings();

            if (!yes(get(KEY_ENABLED, true))) {
                clean();
                lsSet(KEY_BOOT, 'disabled-by-user');
                return;
            }

            if (startInSafeMode) {
                clean();
                lsSet(KEY_BOOT, 'safe-mode');
                try { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI запущен в Safe Mode'); } catch (e0) {}
                return;
            }

            lsSet(KEY_BOOT, 'booting:' + VERSION + ':' + new Date().getTime());
            injectStyle();
            createHero();
            apply();
            createSplash();
            observe();
            state.started = true;

            if (Lampa.Listener && Lampa.Listener.follow) {
                try {
                    Lampa.Listener.follow('activity', function () {
                        setTimeout(function () { try { updateMode(); scan(); } catch (e) {} }, 120);
                    });
                } catch (e2) {}
            }

            setTimeout(function () {
                try { if (state.started && document.body) markHealthy(); }
                catch (e) { startInSafeMode = true; disableRecovery('health check failed'); }
            }, 3600);

            log('started');
        } catch (e) {
            startInSafeMode = true;
            disableRecovery('startup exception');
            log('startup exception: ' + (e && e.message ? e.message : e));
            try {
                registerSettings();
                if (window.Lampa && Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI: Safe Mode после ошибки');
            } catch (e2) {}
        }
    }

    ready(start);
})();
