/* Lampa. Morph UI v4.3.0 GLOBAL POLISH */
(function () {
    'use strict';

    var VERSION = '4.3.0-global-polish';
    var STYLE_ID = 'morph4-style';
    var FX_ID = 'morph4-fx';
    var LOADER_ID = 'morph4-loader-global';
    var KEY_BOOT = 'm4_boot_state';
    var KEY_SAFE = 'm4_safe_mode';
    var KEY_ENABLED = 'm4_enabled';
    var KEY_COLLECTIONS = 'm4_collections';

    var runtime = {
        observer: null,
        applyTimer: null,
        fxTimer: null,
        menuButton: null,
        cardMenuPatched: false,
        cardMenuOriginal: null,
        started: false,
        searchTarget: null,
        loadingPatched: false,
        loadingStartOriginal: null,
        loadingStopOriginal: null,
        loadingDepth: 0
    };

    function log(message) {
        try { console.log('[Morph UI ' + VERSION + '] ' + message); } catch (e) {}
    }

    function lsGet(key) {
        try { return window.localStorage ? localStorage.getItem(key) : null; } catch (e) { return null; }
    }

    function lsSet(key, value) {
        try { if (window.localStorage) localStorage.setItem(key, value); } catch (e) {}
    }

    function lsRemove(key) {
        try { if (window.localStorage) localStorage.removeItem(key); } catch (e) {}
    }

    function get(name, fallback) {
        try {
            var value = Lampa.Storage.get(name, fallback);
            return typeof value === 'undefined' || value === null || value === '' ? fallback : value;
        } catch (e) {
            return fallback;
        }
    }

    function set(name, value) {
        try { Lampa.Storage.set(name, value); } catch (e) {}
    }

    function yes(value) {
        return value === true || value === 'true' || value === 1 || value === '1';
    }

    function addClass(el, name) {
        try { if (el && el.classList) el.classList.add(name); } catch (e) {}
    }

    function removeNode(node) {
        try { if (node && node.parentNode) node.parentNode.removeChild(node); } catch (e) {}
    }

    function removeClassesByPrefix(el, prefix) {
        if (!el || !el.className) return;
        try {
            var list = String(el.className).split(/\s+/);
            var keep = [];
            var i;
            for (i = 0; i < list.length; i++) {
                if (list[i].indexOf(prefix) !== 0) keep.push(list[i]);
            }
            el.className = keep.join(' ');
        } catch (e) {}
    }

    function purgeLegacy() {
        var ids = [
            'morph-ui-style', 'morph-ui-hero', 'morph-ui-splash', 'morph-ui-fx',
            'morph4-style', 'morph4-fx', 'morph4-loader-global',
            'morph42-preview'
        ];
        var i;
        for (i = 0; i < ids.length; i++) removeNode(document.getElementById(ids[i]));
        if (document.body) {
            removeClassesByPrefix(document.body, 'morph-');
            removeClassesByPrefix(document.body, 'm4-');
            removeClassesByPrefix(document.body, 'm42-');
            removeClassesByPrefix(document.body, 'm43-');
        }
    }

    function ready(callback) {
        var attempts = 0;
        var timer = null;

        function apiReady() {
            return !!(
                window.Lampa &&
                Lampa.Storage &&
                Lampa.SettingsApi &&
                typeof Lampa.SettingsApi.addComponent === 'function' &&
                typeof Lampa.SettingsApi.addParam === 'function' &&
                document.body
            );
        }

        if (apiReady()) {
            callback();
            return;
        }

        timer = setInterval(function () {
            attempts++;

            if (apiReady()) {
                clearInterval(timer);
                callback();
            } else if (attempts > 180) {
                clearInterval(timer);
                log('Lampa Settings API timeout');
            }
        }, 200);
    }

    function css() {
        return [
            'body.m4-ui{',
            '--m4-bg:#0e1116;',
            '--m4-panel-rgb:25,29,36;',
            '--m4-alpha:.92;',
            '--m4-text:#f5f7fb;',
            '--m4-muted:#aab2c0;',
            '--m4-accent-rgb:93,202,255;',
            '--m4-accent:#5dcaff;',
            '--m4-radius:.72em;',
            '--m4-border-w:1px;',
            '--m4-border:rgba(255,255,255,.12);',
            '--m4-glow-alpha:0;',
            '--m4-glow-size:0em;',
            '--m4-menu-alpha:.94;',
            '--m4-font:system-ui,-apple-system,"Segoe UI",Arial,sans-serif;',
            '--m4-font-letter:0em;',
            'background:var(--m4-bg)!important;',
            'color:var(--m4-text)!important;',
            'font-family:var(--m4-font)!important;',
            '}',

            'body.m4-ui #app,body.m4-ui .app{',
            'background:transparent!important;',
            'color:var(--m4-text)!important;',
            'font-family:var(--m4-font)!important;',
            '}',

            'body.m4-ui .activity,body.m4-ui .activity__body{background:transparent!important;}',
            'body.m4-ui .head,body.m4-ui .head__body,body.m4-ui .head__actions{background:transparent!important;border:0!important;box-shadow:none!important;}',
            'body.m4-ui .head:before,body.m4-ui .head:after{background:transparent!important;box-shadow:none!important;}',
            'body.m4-ui .menu__text,body.m4-ui .card__title,body.m4-ui .items-line__title,body.m4-ui .settings-param,body.m4-ui .settings__title,body.m4-ui .selectbox-item,body.m4-ui .selectbox__item,body.m4-ui .full-start__title,body.m4-ui .full-start-new__title,body.m4-ui .full-start__tagline,body.m4-ui .full-start-new__tagline,body.m4-ui .search__input,body.m4-ui .simple-input,body.m4-ui input,body.m4-ui .noty,body.m4-ui .noty__body{font-family:var(--m4-font)!important;letter-spacing:var(--m4-font-letter)!important;}',
            'body.m4-ui .items-line__title{color:var(--m4-text)!important;font-weight:700!important;}',
            'body.m4-ui .card__title{color:var(--m4-text)!important;}',
            'body.m4-ui .full-start__body,body.m4-ui .full-start-new__body{color:var(--m4-text)!important;}',
            'body.m4-ui .simple-button,body.m4-ui .full-start__button,body.m4-ui .full-start-new__button{border-radius:.48em!important;border:1px solid rgba(255,255,255,.10)!important;background:rgba(var(--m4-panel-rgb),.82)!important;color:var(--m4-text)!important;}',
            'body.m4-ui .simple-button.focus,body.m4-ui .full-start__button.focus,body.m4-ui .full-start-new__button.focus{background:rgba(var(--m4-accent-rgb),.18)!important;border-color:var(--m4-accent)!important;box-shadow:0 0 .9em rgba(var(--m4-accent-rgb),.22)!important;}',
            'body.m4-ui input,body.m4-ui .search__input,body.m4-ui .simple-input{background:rgba(var(--m4-panel-rgb),.88)!important;color:var(--m4-text)!important;border:1px solid rgba(255,255,255,.12)!important;border-radius:.45em!important;}',

            '/* COLOR SCHEMES */',
            'body.m4-scheme-graphite{--m4-bg:#0e1116;--m4-panel-rgb:25,29,36;--m4-text:#f5f7fb;--m4-muted:#aab2c0;}',
            'body.m4-scheme-midnight{--m4-bg:#07101d;--m4-panel-rgb:13,25,41;--m4-text:#f1f7ff;--m4-muted:#9eafc5;}',
            'body.m4-scheme-oled{--m4-bg:#000000;--m4-panel-rgb:8,8,10;--m4-text:#ffffff;--m4-muted:#a7a7ad;}',
            'body.m4-scheme-warm{--m4-bg:#16120f;--m4-panel-rgb:37,30,25;--m4-text:#fff7ef;--m4-muted:#c1aea0;}',
            'body.m4-scheme-glass{--m4-bg:#10131a;--m4-panel-rgb:28,34,45;--m4-text:#f7fbff;--m4-muted:#aebacc;}',
            'body.m4-scheme-slate{--m4-bg:#111318;--m4-panel-rgb:35,38,47;--m4-text:#f4f5f7;--m4-muted:#a9adb7;}',
            'body.m4-scheme-ocean{--m4-bg:#06141b;--m4-panel-rgb:10,35,45;--m4-text:#effcff;--m4-muted:#94bcc6;}',
            'body.m4-scheme-cobalt{--m4-bg:#071126;--m4-panel-rgb:13,31,66;--m4-text:#f0f5ff;--m4-muted:#9cb1d9;}',
            'body.m4-scheme-plum{--m4-bg:#150d1b;--m4-panel-rgb:43,25,53;--m4-text:#fff2ff;--m4-muted:#c2a8c9;}',
            'body.m4-scheme-emerald{--m4-bg:#071713;--m4-panel-rgb:13,44,36;--m4-text:#effff9;--m4-muted:#9bc5b7;}',
            'body.m4-scheme-forest{--m4-bg:#0d150d;--m4-panel-rgb:27,43,28;--m4-text:#f4fff1;--m4-muted:#aabc9f;}',
            'body.m4-scheme-crimson{--m4-bg:#18090c;--m4-panel-rgb:48,18,24;--m4-text:#fff3f5;--m4-muted:#c9a2a8;}',
            'body.m4-scheme-sand{--m4-bg:#171510;--m4-panel-rgb:44,39,29;--m4-text:#fffaf0;--m4-muted:#c5b99e;}',
            'body.m4-scheme-arctic{--m4-bg:#0d151b;--m4-panel-rgb:25,41,52;--m4-text:#f5fbff;--m4-muted:#aac0ce;}',
            'body.m4-scheme-coffee{--m4-bg:#160f0c;--m4-panel-rgb:46,31,25;--m4-text:#fff5ed;--m4-muted:#c3ab9b;}',
            'body.m4-scheme-night{--m4-bg:#08090d;--m4-panel-rgb:19,20,29;--m4-text:#f7f7fb;--m4-muted:#9d9eaa;}',

            '/* PANEL TRANSPARENCY */',
            'body.m4-alpha-100{--m4-alpha:1;}',
            'body.m4-alpha-90{--m4-alpha:.90;}',
            'body.m4-alpha-80{--m4-alpha:.80;}',
            'body.m4-alpha-70{--m4-alpha:.70;}',
            'body.m4-alpha-60{--m4-alpha:.60;}',

            '/* ACCENTS */',
            'body.m4-accent-cyan{--m4-accent:#5dcaff;--m4-accent-rgb:93,202,255;}',
            'body.m4-accent-violet{--m4-accent:#aa8cff;--m4-accent-rgb:170,140,255;}',
            'body.m4-accent-red{--m4-accent:#ff5d67;--m4-accent-rgb:255,93,103;}',
            'body.m4-accent-green{--m4-accent:#62e6a6;--m4-accent-rgb:98,230,166;}',
            'body.m4-accent-amber{--m4-accent:#ffc66d;--m4-accent-rgb:255,198,109;}',
            'body.m4-accent-pink{--m4-accent:#ff8fd4;--m4-accent-rgb:255,143,212;}',
            'body.m4-accent-white{--m4-accent:#ffffff;--m4-accent-rgb:255,255,255;}',

            '/* FONT STACKS */',
            'body.m4-font-system{--m4-font:system-ui,-apple-system,"Segoe UI",Arial,sans-serif;--m4-font-letter:0em;}',
            'body.m4-font-noto{--m4-font:"Noto Sans","Noto Sans CJK SC","Noto Sans Arabic","Segoe UI",Arial,sans-serif;--m4-font-letter:.006em;}',
            'body.m4-font-humanist{--m4-font:"Trebuchet MS","Segoe UI",Arial,sans-serif;--m4-font-letter:.008em;}',
            'body.m4-font-rounded{--m4-font:"Arial Rounded MT Bold","Trebuchet MS",Arial,sans-serif;--m4-font-letter:.025em;}',
            'body.m4-font-compact{--m4-font:"Arial Narrow","Roboto Condensed",Arial,sans-serif;--m4-font-letter:-.045em;}',
            'body.m4-font-wide{--m4-font:Verdana,"DejaVu Sans","Segoe UI",sans-serif;--m4-font-letter:.055em;}',
            'body.m4-font-serif{--m4-font:Georgia,"Times New Roman","Noto Serif",serif;--m4-font-letter:.008em;}',
            'body.m4-font-mono{--m4-font:Consolas,"Courier New","DejaVu Sans Mono",monospace;--m4-font-letter:.018em;}',

            '/* GLOBAL PANELS */',
            'body.m4-ui .settings__content,',
            'body.m4-ui .selectbox__content,',
            'body.m4-ui .modal__content,',
            'body.m4-ui .modal__body,',
            'body.m4-ui .keyboard,',
            'body.m4-ui .noty,',
            'body.m4-ui .noty__body{',
            'background:rgba(var(--m4-panel-rgb),var(--m4-alpha))!important;',
            'color:var(--m4-text)!important;',
            '}',

            'body.m4-ui.settings--open .settings__content{',
            'height:100%!important;min-height:100%!important;max-height:100%!important;',
            '}',

            'body.m4-ui .settings-param,body.m4-ui .selectbox-item,body.m4-ui .selectbox__item{',
            'border-radius:.42em!important;',
            'transition:background .14s ease,box-shadow .14s ease,transform .14s ease!important;',
            '}',

            'body.m4-ui .settings-param.focus,body.m4-ui .settings-param.selector.focus,',
            'body.m4-ui .selectbox-item.focus,body.m4-ui .selectbox__item.focus{',
            'background:rgba(var(--m4-accent-rgb),.12)!important;',
            'box-shadow:inset .18em 0 0 var(--m4-accent)!important;',
            '}',

            '/* CARDS · STATUS SAFE */',
            'body.m4-ui .card{position:relative!important;overflow:visible!important;z-index:1;}',
            'body.m4-ui .card__view{',
            'position:relative;overflow:visible!important;',
            'border-radius:var(--m4-radius)!important;-webkit-border-radius:var(--m4-radius)!important;',
            'border:0!important;',
            'box-shadow:inset 0 0 0 var(--m4-border-w) var(--m4-border);',
            'transition:transform .18s ease,box-shadow .18s ease,opacity .18s ease!important;',
            'z-index:2;',
            '}',
            'body.m4-ui .card__img,body.m4-ui .card__poster,body.m4-ui .card__preview{',
            'overflow:visible!important;border-radius:var(--m4-radius)!important;-webkit-border-radius:var(--m4-radius)!important;',
            '}',
            'body.m4-ui .card__img img,body.m4-ui .card__view img,body.m4-ui .card__poster img,body.m4-ui .card__preview img{',
            'border-radius:var(--m4-radius)!important;-webkit-border-radius:var(--m4-radius)!important;',
            '}',
            'body.m4-ui .card__vote,body.m4-ui .card__age,body.m4-ui .card__type,body.m4-ui .card__quality,body.m4-ui .card__status,body.m4-ui .card__marker,body.m4-ui .card__favorite,body.m4-ui .card__icons{overflow:visible!important;z-index:8!important;}',
            'body.m4-ui .card.focus,body.m4-ui .card.selector.focus{z-index:12!important;}',
            'body.m4-ui .card.focus .card__view,body.m4-ui .card.selector.focus .card__view{box-shadow:inset 0 0 0 var(--m4-border-w) var(--m4-border),0 .72em 2em rgba(0,0,0,.34);}',

            '/* GLOW IS FOCUS-ONLY */',
            'body.m4-glow-off .card.focus .card__view,body.m4-glow-off .card.selector.focus .card__view{box-shadow:inset 0 0 0 var(--m4-border-w) var(--m4-border),0 .72em 2em rgba(0,0,0,.34)!important;}',
            'body.m4-glow-low .card.focus .card__view,body.m4-glow-low .card.selector.focus .card__view{box-shadow:inset 0 0 0 var(--m4-border-w) var(--m4-border),0 0 1em rgba(var(--m4-accent-rgb),.30),0 .8em 2.2em rgba(0,0,0,.38)!important;}',
            'body.m4-glow-medium .card.focus .card__view,body.m4-glow-medium .card.selector.focus .card__view{box-shadow:inset 0 0 0 var(--m4-border-w) var(--m4-border),0 0 1.7em rgba(var(--m4-accent-rgb),.46),0 .9em 2.5em rgba(0,0,0,.42)!important;}',
            'body.m4-glow-high .card.focus .card__view,body.m4-glow-high .card.selector.focus .card__view{box-shadow:inset 0 0 0 var(--m4-border-w) var(--m4-border),0 0 2.5em rgba(var(--m4-accent-rgb),.62),0 1em 2.8em rgba(0,0,0,.46)!important;}',

            '/* RADIUS */',
            'body.m4-radius-0{--m4-radius:0;}',
            'body.m4-radius-4{--m4-radius:.24em;}',
            'body.m4-radius-8{--m4-radius:.48em;}',
            'body.m4-radius-12{--m4-radius:.72em;}',
            'body.m4-radius-18{--m4-radius:1.08em;}',
            'body.m4-radius-26{--m4-radius:1.55em;}',

            '/* BORDER WIDTH */',
            'body.m4-borderw-0{--m4-border-w:0px;}',
            'body.m4-borderw-1{--m4-border-w:1px;}',
            'body.m4-borderw-2{--m4-border-w:2px;}',
            'body.m4-borderw-3{--m4-border-w:3px;}',
            'body.m4-borderw-4{--m4-border-w:4px;}',

            '/* BORDER COLOR */',
            'body.m4-border-none{--m4-border:transparent;}',
            'body.m4-border-accent{--m4-border:rgba(var(--m4-accent-rgb),.78);}',
            'body.m4-border-white{--m4-border:rgba(255,255,255,.72);}',
            'body.m4-border-soft{--m4-border:rgba(255,255,255,.14);}',
            'body.m4-border-dark{--m4-border:rgba(0,0,0,.72);}',

            '/* SIDE MENU · TOP BAR STAYS TRANSPARENT */',
            'body.m4-ui .menu{background:rgba(var(--m4-panel-rgb),var(--m4-menu-alpha))!important;border:1px solid rgba(255,255,255,.07)!important;transition:background .16s ease,transform .16s ease,opacity .16s ease!important;}',
            'body.m4-menuopacity-100{--m4-menu-alpha:1;}',
            'body.m4-menuopacity-90{--m4-menu-alpha:.90;}',
            'body.m4-menuopacity-80{--m4-menu-alpha:.80;}',
            'body.m4-menuopacity-70{--m4-menu-alpha:.70;}',
            'body.m4-menuopacity-50{--m4-menu-alpha:.50;}',
            'body.m4-menuopacity-0{--m4-menu-alpha:0;}',

            'body.m4-menustyle-classic .menu{border-radius:0!important;box-shadow:none!important;}',
            'body.m4-menustyle-panel .menu{margin:.55em!important;border-radius:1em!important;box-shadow:0 1em 3em rgba(0,0,0,.24)!important;}',
            'body.m4-menustyle-glass .menu{margin:.6em!important;border-radius:1.2em!important;background:rgba(var(--m4-panel-rgb),.58)!important;box-shadow:0 1em 3em rgba(0,0,0,.20)!important;}',
            'body.m4-menustyle-minimal .menu{background:transparent!important;border-color:transparent!important;box-shadow:none!important;}',
            'body.m4-menustyle-rail .menu{margin:.8em .2em!important;border-radius:1.3em!important;}',
            'body.m4-menustyle-rail .menu__text{opacity:.32;}',
            'body.m4-menustyle-rail .menu__item.focus .menu__text,body.m4-menustyle-rail .menu__item.selector.focus .menu__text{opacity:1;}',

            '/* MENU HIGHLIGHT · MODERN VARIANTS */',
            'body.m4-ui .menu__item{position:relative;transition:background .14s ease,box-shadow .14s ease,transform .14s ease,opacity .14s ease!important;}',
            'body.m4-ui .menu__item:before,body.m4-ui .menu__item:after{pointer-events:none;}',
            'body.m4-menuhi-pill .menu__item.focus,body.m4-menuhi-pill .menu__item.selector.focus{background:rgba(var(--m4-accent-rgb),.15)!important;border-radius:1.1em!important;box-shadow:inset 0 0 0 1px rgba(var(--m4-accent-rgb),.18)!important;}',
            'body.m4-menuhi-dot .menu__item.focus,body.m4-menuhi-dot .menu__item.selector.focus{background:transparent!important;transform:translateX(.16em);}',
            'body.m4-menuhi-dot .menu__item.focus:before,body.m4-menuhi-dot .menu__item.selector.focus:before{content:"";position:absolute;left:.12em;top:50%;width:.34em;height:.34em;margin-top:-.17em;border-radius:50%;background:var(--m4-accent);box-shadow:0 0 .8em rgba(var(--m4-accent-rgb),.58);}',
            'body.m4-menuhi-edge .menu__item.focus,body.m4-menuhi-edge .menu__item.selector.focus{background:linear-gradient(90deg,rgba(var(--m4-accent-rgb),.20),rgba(var(--m4-accent-rgb),.03))!important;box-shadow:inset .22em 0 0 var(--m4-accent)!important;border-radius:.32em!important;}',
            'body.m4-menuhi-glasspill .menu__item.focus,body.m4-menuhi-glasspill .menu__item.selector.focus{background:rgba(255,255,255,.085)!important;border-radius:1.2em!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),0 .35em 1em rgba(0,0,0,.14)!important;transform:translateX(.10em);}',
            'body.m4-menuhi-bracket .menu__item.focus,body.m4-menuhi-bracket .menu__item.selector.focus{background:transparent!important;box-shadow:inset .12em 0 0 var(--m4-accent),inset -.12em 0 0 rgba(var(--m4-accent-rgb),.45)!important;transform:scale(1.018);}',
            'body.m4-menuhi-underline .menu__item.focus,body.m4-menuhi-underline .menu__item.selector.focus{background:transparent!important;box-shadow:inset 0 -.15em 0 var(--m4-accent)!important;}',
            'body.m4-menuhi-spotlight .menu__item.focus,body.m4-menuhi-spotlight .menu__item.selector.focus{background:rgba(var(--m4-accent-rgb),.09)!important;border-radius:.65em!important;transform:translateX(.18em) scale(1.025);box-shadow:0 0 1.25em rgba(var(--m4-accent-rgb),.18)!important;}',

            '/* MENU WIDTH */',
            'body.m4-menuwidth-compact .menu{max-width:10.5em!important;}',
            'body.m4-menuwidth-normal .menu{max-width:14em!important;}',
            'body.m4-menuwidth-wide .menu{max-width:18em!important;}',

            '/* CARD-BACK FX · NEVER FULL-SCREEN */',
            '#morph4-fx{display:none!important;}',
            'body.m4-ui .card:before{content:"";position:absolute;left:-9%;top:-8%;right:-9%;bottom:8%;z-index:0;pointer-events:none;opacity:0;border-radius:1.4em;transform:translateZ(0);}',
            'body.m4-fx-bokeh .card:before{opacity:.58;background:radial-gradient(circle at 22% 32%,rgba(var(--m4-accent-rgb),.34) 0%,rgba(var(--m4-accent-rgb),0) 18%),radial-gradient(circle at 74% 66%,rgba(255,255,255,.17) 0%,rgba(255,255,255,0) 15%),radial-gradient(circle at 52% 18%,rgba(var(--m4-accent-rgb),.22) 0%,rgba(var(--m4-accent-rgb),0) 14%);filter:blur(9px);-webkit-filter:blur(9px);animation:m41BokehCard 5.8s ease-in-out infinite alternate;}',
            'body.m4-fx-aurora .card:before{opacity:.48;background:linear-gradient(120deg,rgba(var(--m4-accent-rgb),.30),rgba(255,255,255,.02) 45%,rgba(var(--m4-accent-rgb),.15));filter:blur(13px);-webkit-filter:blur(13px);animation:m41AuroraCard 6.5s ease-in-out infinite alternate;}',
            'body.m4-fx-pulse .card:before{opacity:.46;background:radial-gradient(circle at 50% 50%,rgba(var(--m4-accent-rgb),.34),rgba(var(--m4-accent-rgb),0) 58%);filter:blur(6px);-webkit-filter:blur(6px);animation:m41PulseBack 2.2s ease-in-out infinite;}',
            'body.m4-fx-sweep .card:before{opacity:.42;background:linear-gradient(110deg,rgba(var(--m4-accent-rgb),0) 10%,rgba(var(--m4-accent-rgb),.34) 45%,rgba(255,255,255,.12) 52%,rgba(var(--m4-accent-rgb),0) 78%);filter:blur(8px);-webkit-filter:blur(8px);animation:m41SweepBack 4.2s ease-in-out infinite;}',
            'body.m4-fx-mist .card:before{opacity:.34;background:radial-gradient(ellipse at 25% 55%,rgba(var(--m4-accent-rgb),.28),rgba(var(--m4-accent-rgb),0) 42%),radial-gradient(ellipse at 80% 34%,rgba(255,255,255,.12),rgba(255,255,255,0) 34%);filter:blur(15px);-webkit-filter:blur(15px);animation:m41MistBack 7.5s ease-in-out infinite alternate;}',
            '@keyframes m41BokehCard{0%{transform:translate3d(-.35em,.24em,0) scale(.94);opacity:.34;}100%{transform:translate3d(.42em,-.30em,0) scale(1.10);opacity:.66;}}',
            '@keyframes m41AuroraCard{0%{transform:translateX(-.45em) scale(.96);}100%{transform:translateX(.48em) scale(1.08);}}',
            '@keyframes m41PulseBack{0%,100%{transform:scale(.88);opacity:.22;}50%{transform:scale(1.10);opacity:.58;}}',
            '@keyframes m41SweepBack{0%{transform:translateX(-1.3em);opacity:.14;}50%{opacity:.52;}100%{transform:translateX(1.3em);opacity:.14;}}',
            '@keyframes m41MistBack{0%{transform:translate3d(-.4em,.25em,0) scale(.96);}100%{transform:translate3d(.55em,-.2em,0) scale(1.06);}}',

            '/* CARD FOCUS MOTION */',
            'body.m4-cardanim-none .card.focus .card__view,body.m4-cardanim-none .card.selector.focus .card__view{transform:none!important;animation:none!important;}',
            'body.m4-cardanim-zoom .card.focus .card__view,body.m4-cardanim-zoom .card.selector.focus .card__view{transform:scale(1.058);}',
            'body.m4-cardanim-lift .card.focus .card__view,body.m4-cardanim-lift .card.selector.focus .card__view{transform:translateY(-.34em) scale(1.045);}',
            'body.m4-cardanim-tilt .card.focus .card__view,body.m4-cardanim-tilt .card.selector.focus .card__view{transform:translateY(-.14em) scale(1.045) rotate(-.55deg);}',
            'body.m4-cardanim-snap .card.focus .card__view,body.m4-cardanim-snap .card.selector.focus .card__view{animation:m41FocusSnap .24s ease-out both;}',
            'body.m4-cardanim-float .card.focus .card__view,body.m4-cardanim-float .card.selector.focus .card__view{animation:m41FocusFloat 1.9s ease-in-out infinite;}',
            'body.m4-cardanim-pulse .card.focus .card__view,body.m4-cardanim-pulse .card.selector.focus .card__view{animation:m41FocusPulse 1.5s ease-in-out infinite;}',
            '@keyframes m41FocusSnap{0%{transform:scale(.97);}72%{transform:scale(1.072);}100%{transform:scale(1.052);}}',
            '@keyframes m41FocusFloat{0%,100%{transform:translateY(-.18em) scale(1.045);}50%{transform:translateY(-.42em) scale(1.055);}}',
            '@keyframes m41FocusPulse{0%,100%{transform:scale(1.035);}50%{transform:scale(1.065);}}',

            '/* LOADER ENGINE · GLOBAL + ACTIVITY TARGETS */',
            '#morph4-loader-global{position:fixed;left:50%;top:50%;width:4.4em;height:4.4em;margin-left:-2.2em;margin-top:-2.2em;z-index:9999;pointer-events:none;}',
            '#morph4-loader-global:before,#morph4-loader-global:after{content:"";position:absolute;left:50%;top:50%;}',
            'body.m4-ui:not(.m4-loader-native) .loading svg,body.m4-ui:not(.m4-loader-native) .loading img,body.m4-ui:not(.m4-loader-native) .loader svg,body.m4-ui:not(.m4-loader-native) .loader img,body.m4-ui:not(.m4-loader-native) .activity__loader svg,body.m4-ui:not(.m4-loader-native) .activity__loader img,body.m4-ui:not(.m4-loader-native) .card__loader svg,body.m4-ui:not(.m4-loader-native) .card__loader img,body.m4-ui:not(.m4-loader-native) .loading__anim{opacity:0!important;}',
            'body.m4-loader-dots #morph4-loader-global:after{width:.48em;height:.48em;margin:-.24em;border-radius:50%;background:var(--m4-accent);box-shadow:-1em 0 0 rgba(var(--m4-accent-rgb),.28),1em 0 0 rgba(var(--m4-accent-rgb),.72);animation:m41Dots .72s ease-in-out infinite alternate;}',
            '@keyframes m41Dots{0%{transform:scale(.72);opacity:.42;}100%{transform:scale(1.24);opacity:1;}}',
            'body.m4-loader-pulse #morph4-loader-global:after{width:1.7em;height:1.7em;margin:-.85em;border-radius:50%;background:rgba(var(--m4-accent-rgb),.18);box-shadow:0 0 0 .17em rgba(var(--m4-accent-rgb),.42);animation:m41LoaderPulse .88s ease-in-out infinite;}',
            '@keyframes m41LoaderPulse{0%,100%{transform:scale(.7);opacity:.35;}50%{transform:scale(1.16);opacity:1;}}',
            'body.m4-loader-orbit #morph4-loader-global:after{width:2em;height:2em;margin:-1em;border-radius:50%;border:.17em solid rgba(var(--m4-accent-rgb),.17);border-top-color:var(--m4-accent);animation:m41Orbit .68s linear infinite;}',
            '@keyframes m41Orbit{to{transform:rotate(360deg);}}',
            'body.m4-loader-bars #morph4-loader-global:after{width:.30em;height:1.55em;margin:-.78em -.15em;background:var(--m4-accent);box-shadow:-.64em 0 0 rgba(var(--m4-accent-rgb),.35),.64em 0 0 rgba(var(--m4-accent-rgb),.64);animation:m41Bars .64s ease-in-out infinite alternate;}',
            '@keyframes m41Bars{0%{transform:scaleY(.55);}100%{transform:scaleY(1.18);}}',
            'body.m4-loader-ripple #morph4-loader-global:after{width:1em;height:1em;margin:-.5em;border-radius:50%;border:.13em solid var(--m4-accent);animation:m41Ripple 1.05s ease-out infinite;}',
            'body.m4-loader-ripple #morph4-loader-global:before{width:.6em;height:.6em;margin:-.3em;border-radius:50%;background:var(--m4-accent);opacity:.72;}',
            '@keyframes m41Ripple{0%{transform:scale(.5);opacity:.9;}100%{transform:scale(2.5);opacity:0;}}',
            'body.m4-loader-equalizer #morph4-loader-global:after{width:.24em;height:1.25em;margin:-.63em -.12em;background:var(--m4-accent);box-shadow:-.48em 0 0 rgba(var(--m4-accent-rgb),.52),.48em 0 0 rgba(var(--m4-accent-rgb),.72),.96em 0 0 rgba(var(--m4-accent-rgb),.30);animation:m41Eq .52s ease-in-out infinite alternate;}',
            '@keyframes m41Eq{0%{transform:scaleY(.38);}100%{transform:scaleY(1.15);}}',
            'body.m4-loader-film #morph4-loader-global:after{width:2.1em;height:1.38em;margin:-.69em -1.05em;border:.12em solid var(--m4-accent);border-radius:.16em;box-shadow:inset .35em 0 0 rgba(var(--m4-accent-rgb),.22),inset -.35em 0 0 rgba(var(--m4-accent-rgb),.22);animation:m41Film .85s ease-in-out infinite alternate;}',
            '@keyframes m41Film{0%{transform:translateY(-.16em);opacity:.55;}100%{transform:translateY(.16em);opacity:1;}}',
            'body.m4-loader-shimmer #morph4-loader-global:after{left:0;top:1.55em;width:4.4em;height:1.15em;border-radius:.28em;background:linear-gradient(90deg,rgba(var(--m4-accent-rgb),.07),rgba(var(--m4-accent-rgb),.62),rgba(var(--m4-accent-rgb),.07));background-size:200% 100%;animation:m41Shimmer .9s linear infinite;}',
            '@keyframes m41Shimmer{0%{background-position:190% 0;}100%{background-position:-90% 0;}}',

            '/* COLLECTIONS SELECT UI */',
            'body.m4-ui .m4-collection-count{float:right;color:var(--m4-muted);font-size:.82em;}',

            '/* LOW MOTION */',
            'body.m4-reduce-motion *,body.m4-reduce-motion *:before,body.m4-reduce-motion *:after{animation-duration:.001ms!important;transition-duration:.001ms!important;}',

            '@media (max-height:760px){body.m4-ui .menu{font-size:.94em;}body.m4-ui .card__title{font-size:.92em!important;}}',

            '/* ===================================================== */',
            '/* v4.2 CARD & MENU STUDIO OVERRIDES                      */',
            '/* ===================================================== */',

            '/* MENU TEXT: never fall back to unreadable black */',
            'body.m4-ui .menu__text{color:var(--m4-text)!important;}',
            'body.m4-ui .menu__item.focus .menu__text,body.m4-ui .menu__item.selector.focus .menu__text{color:#fff!important;}',
            'body.m42-menutext-white .menu__text{color:#f7f8fb!important;}',
            'body.m42-menutext-white .menu__item.focus .menu__text,body.m42-menutext-white .menu__item.selector.focus .menu__text{color:#fff!important;}',
            'body.m42-menutext-muted .menu__text{color:var(--m4-muted)!important;}',
            'body.m42-menutext-muted .menu__item.focus .menu__text,body.m42-menutext-muted .menu__item.selector.focus .menu__text{color:#fff!important;}',
            'body.m42-menutext-accent .menu__item.focus .menu__text,body.m42-menutext-accent .menu__item.selector.focus .menu__text{color:var(--m4-accent)!important;}',

            '/* TOP BAR: always transparent */',
            'body.m4-ui .head,body.m4-ui .head__body,body.m4-ui .head__actions,body.m4-ui .head__action{background:transparent!important;}',
            'body.m4-ui .head{border:0!important;box-shadow:none!important;}',

            '/* TRUE BORDER LAYER: separate from glow */',
            'body.m4-ui .card__view:after{',
            'content:"";position:absolute;left:0;top:0;right:0;bottom:0;z-index:6;pointer-events:none;',
            'border-width:var(--m4-border-w);border-color:var(--m4-border);border-style:solid;',
            'border-radius:var(--m4-radius);',
            '}',

            'body.m42-bordergap-1 .card__view:after{left:-1px;top:-1px;right:-1px;bottom:-1px;}',
            'body.m42-bordergap-2 .card__view:after{left:-2px;top:-2px;right:-2px;bottom:-2px;}',
            'body.m42-bordergap-4 .card__view:after{left:-4px;top:-4px;right:-4px;bottom:-4px;}',
            'body.m42-bordergap-6 .card__view:after{left:-6px;top:-6px;right:-6px;bottom:-6px;}',

            'body.m42-borderradius-square .card__view:after{border-radius:0!important;}',
            'body.m42-borderradius-soft .card__view:after{border-radius:10px!important;}',
            'body.m42-borderradius-round .card__view:after{border-radius:18px!important;}',

            'body.m42-bordertype-none .card__view:after{display:none!important;}',
            'body.m42-bordertype-solid .card__view:after{border-style:solid;}',
            'body.m42-bordertype-dashed .card__view:after{border-style:dashed;}',
            'body.m42-bordertype-dotted .card__view:after{border-style:dotted;}',
            'body.m42-bordertype-double .card__view:after{border-style:double;}',
            'body.m42-bordertype-soft .card__view:after{border-style:solid;opacity:.46;}',
            'body.m42-bordertype-neon .card__view:after{border-style:solid;box-shadow:0 0 .7em rgba(var(--m4-accent-rgb),.28),inset 0 0 .55em rgba(var(--m4-accent-rgb),.12);}',

            'body.m42-bordertype-corners .card__view:after{display:none;}',
            'body.m42-bordertype-corners .card__view:before{content:"";position:absolute;left:0;top:0;width:1.25em;height:1.25em;z-index:7;pointer-events:none;border-left:var(--m4-border-w) solid var(--m4-border);border-top:var(--m4-border-w) solid var(--m4-border);border-top-left-radius:.55em;}',
            'body.m42-bordertype-corners .card.focus .card__view:before,body.m42-bordertype-corners .card.selector.focus .card__view:before{width:1.5em;height:1.5em;}',

            '/* Remove legacy inset border. Border now lives in :after. */',
            'body.m4-ui .card:not(.focus) .card__view{box-shadow:none!important;}',
            'body.m4-glow-off .card.focus .card__view,body.m4-glow-off .card.selector.focus .card__view{box-shadow:0 .72em 2em rgba(0,0,0,.34)!important;}',
            'body.m4-glow-low .card.focus .card__view,body.m4-glow-low .card.selector.focus .card__view{box-shadow:0 0 1em rgba(var(--m4-accent-rgb),.30),0 .8em 2.2em rgba(0,0,0,.38)!important;}',
            'body.m4-glow-medium .card.focus .card__view,body.m4-glow-medium .card.selector.focus .card__view{box-shadow:0 0 1.7em rgba(var(--m4-accent-rgb),.46),0 .9em 2.5em rgba(0,0,0,.42)!important;}',
            'body.m4-glow-high .card.focus .card__view,body.m4-glow-high .card.selector.focus .card__view{box-shadow:0 0 2.5em rgba(var(--m4-accent-rgb),.62),0 1em 2.8em rgba(0,0,0,.46)!important;}',

            '/* CARD MOTION SPEED */',
            'body.m42-cardspeed-slow .card__view{transition-duration:.34s!important;}',
            'body.m42-cardspeed-normal .card__view{transition-duration:.18s!important;}',
            'body.m42-cardspeed-fast .card__view{transition-duration:.10s!important;}',
            'body.m42-cardspeed-instant .card__view{transition-duration:.01s!important;}',

            '/* MORE MENU HIGHLIGHTS */',
            'body.m42-menuhi-microbar .menu__item.focus,body.m42-menuhi-microbar .menu__item.selector.focus{background:transparent!important;box-shadow:inset .10em 0 0 var(--m4-accent)!important;transform:translateX(.12em);}',
            'body.m42-menuhi-textglow .menu__item.focus,body.m42-menuhi-textglow .menu__item.selector.focus{background:transparent!important;box-shadow:none!important;}',
            'body.m42-menuhi-textglow .menu__item.focus .menu__text,body.m42-menuhi-textglow .menu__item.selector.focus .menu__text{text-shadow:0 0 .75em rgba(var(--m4-accent-rgb),.70);color:var(--m4-accent)!important;}',
            'body.m42-menuhi-chevron .menu__item.focus:after,body.m42-menuhi-chevron .menu__item.selector.focus:after{content:"›";position:absolute;right:.55em;top:50%;margin-top:-.62em;font-size:1.35em;color:var(--m4-accent);}',
            'body.m42-menuhi-corners .menu__item.focus,body.m42-menuhi-corners .menu__item.selector.focus{background:transparent!important;box-shadow:inset .10em .10em 0 var(--m4-accent),inset -.10em -.10em 0 rgba(var(--m4-accent-rgb),.55)!important;}',

            '/* TYPOGRAPHY THAT VISIBLY CHANGES EVEN WHEN LG LACKS A NAMED FONT */',
            'body.m42-fontsize-small .menu__text,body.m42-fontsize-small .card__title,body.m42-fontsize-small .settings-param{font-size:.92em!important;}',
            'body.m42-fontsize-normal .menu__text,body.m42-fontsize-normal .card__title,body.m42-fontsize-normal .settings-param{font-size:1em!important;}',
            'body.m42-fontsize-large .menu__text,body.m42-fontsize-large .card__title,body.m42-fontsize-large .settings-param{font-size:1.08em!important;}',
            'body.m42-fontweight-normal .menu__text,body.m42-fontweight-normal .card__title{font-weight:400!important;}',
            'body.m42-fontweight-medium .menu__text,body.m42-fontweight-medium .card__title{font-weight:600!important;}',
            'body.m42-fontweight-bold .menu__text,body.m42-fontweight-bold .card__title{font-weight:750!important;}',
            'body.m42-fontspace-tight .menu__text,body.m42-fontspace-tight .card__title{letter-spacing:-.03em!important;}',
            'body.m42-fontspace-normal .menu__text,body.m42-fontspace-normal .card__title{letter-spacing:0!important;}',
            'body.m42-fontspace-wide .menu__text,body.m42-fontspace-wide .card__title{letter-spacing:.045em!important;}',

            '/* BOKEH TUNING */',
            'body.m42-bokeh-low.m4-fx-bokeh .card:before{opacity:.25!important;}',
            'body.m42-bokeh-medium.m4-fx-bokeh .card:before{opacity:.56!important;}',
            'body.m42-bokeh-high.m4-fx-bokeh .card:before{opacity:.82!important;}',
            'body.m42-bokeh-small.m4-fx-bokeh .card:before{filter:blur(5px)!important;-webkit-filter:blur(5px)!important;}',
            'body.m42-bokeh-normal.m4-fx-bokeh .card:before{filter:blur(9px)!important;-webkit-filter:blur(9px)!important;}',
            'body.m42-bokeh-large.m4-fx-bokeh .card:before{filter:blur(15px)!important;-webkit-filter:blur(15px)!important;}',
            'body.m42-bokehspeed-slow.m4-fx-bokeh .card:before{animation-duration:8.5s!important;}',
            'body.m42-bokehspeed-normal.m4-fx-bokeh .card:before{animation-duration:5.8s!important;}',
            'body.m42-bokehspeed-fast.m4-fx-bokeh .card:before{animation-duration:3.2s!important;}',

            '/* EXTRA COLOR SCHEMES */',
            'body.m4-scheme-neonpurple{--m4-bg:#10091b;--m4-panel-rgb:35,20,55;--m4-text:#fbf5ff;--m4-muted:#bca6ca;}',
            'body.m4-scheme-teal{--m4-bg:#061615;--m4-panel-rgb:12,43,41;--m4-text:#f1fffd;--m4-muted:#9bc8c3;}',
            'body.m4-scheme-rose{--m4-bg:#190d14;--m4-panel-rgb:48,25,38;--m4-text:#fff5fa;--m4-muted:#c9a6b7;}',
            'body.m4-scheme-bronze{--m4-bg:#18120b;--m4-panel-rgb:49,37,21;--m4-text:#fff8e9;--m4-muted:#c8b28e;}',
            'body.m4-scheme-ice{--m4-bg:#0b151b;--m4-panel-rgb:19,41,53;--m4-text:#f5fcff;--m4-muted:#a9c2ce;}',

            '/* LIVE PREVIEW */',
            '#morph42-preview{position:fixed;right:2em;bottom:2em;width:18em;padding:1em;z-index:9998;background:rgba(var(--m4-panel-rgb),.97);border:1px solid rgba(255,255,255,.13);border-radius:1em;box-shadow:0 1em 3em rgba(0,0,0,.45);color:var(--m4-text);font-family:var(--m4-font);}',
            '#morph42-preview .m42-preview-title{font-size:.88em;font-weight:700;margin-bottom:.7em;color:var(--m4-muted);}',
            '#morph42-preview .card{width:100%!important;margin:0!important;}',
            '#morph42-preview .card__view{height:8.5em!important;background:linear-gradient(140deg,rgba(var(--m4-accent-rgb),.30),rgba(var(--m4-panel-rgb),1));}',
            '#morph42-preview .card__quality{position:absolute;right:-.45em;top:.55em;padding:.2em .38em;background:#111;border-radius:.2em;}',
            '#morph42-preview .m42-preview-menu{position:relative;margin-top:.85em;padding:.65em .85em;border-radius:.7em;background:rgba(var(--m4-panel-rgb),.72);}',

            '/* ===================================================== */',
            '/* v4.3 GLOBAL POLISH                                    */',
            '/* ===================================================== */',

            'body.m4-ui{',
            '--m43-ui-radius:.65em;',
            '--m43-control-radius:.45em;',
            '--m43-motion:.24s;',
            '--m43-icon:var(--m4-text);',
            '--m43-icon-focus:#fff;',
            '}',

            '/* ICON CONTRAST · fixes black SVG icons */',
            'body.m43-icons-auto{--m43-icon:var(--m4-text);--m43-icon-focus:#fff;}',
            'body.m43-icons-white{--m43-icon:#f7f8fb;--m43-icon-focus:#fff;}',
            'body.m43-icons-accent{--m43-icon:var(--m4-muted);--m43-icon-focus:var(--m4-accent);}',

            'body.m4-ui .menu__ico,body.m4-ui .menu__icon,body.m4-ui .head__action,body.m4-ui .head__actions,',
            'body.m4-ui .settings-param__ico,body.m4-ui .settings-param__icon,body.m4-ui .selectbox__icon,',
            'body.m4-ui .simple-button,body.m4-ui .full-start__button,body.m4-ui .full-start-new__button,',
            'body.m4-ui .player-panel__button,body.m4-ui .player-panel__ico{color:var(--m43-icon)!important;}',

            'body.m4-ui .menu__item.focus .menu__ico,body.m4-ui .menu__item.focus .menu__icon,',
            'body.m4-ui .head__action.focus,body.m4-ui .settings-param.focus .settings-param__ico,',
            'body.m4-ui .settings-param.focus .settings-param__icon,body.m4-ui .simple-button.focus,',
            'body.m4-ui .full-start__button.focus,body.m4-ui .full-start-new__button.focus,',
            'body.m4-ui .player-panel__button.focus{color:var(--m43-icon-focus)!important;}',

            'body.m4-ui .menu__ico svg:not([fill="none"]),body.m4-ui .menu__icon svg:not([fill="none"]),',
            'body.m4-ui .head__action svg:not([fill="none"]),body.m4-ui .settings-param__ico svg:not([fill="none"]),',
            'body.m4-ui .settings-param__icon svg:not([fill="none"]),body.m4-ui .simple-button svg:not([fill="none"]),',
            'body.m4-ui .full-start__button svg:not([fill="none"]),body.m4-ui .full-start-new__button svg:not([fill="none"]),',
            'body.m4-ui .player-panel__button svg:not([fill="none"]){fill:currentColor!important;}',

            'body.m4-ui .menu__ico svg [stroke]:not([stroke="none"]),body.m4-ui .menu__icon svg [stroke]:not([stroke="none"]),',
            'body.m4-ui .head__action svg [stroke]:not([stroke="none"]),body.m4-ui .settings-param__ico svg [stroke]:not([stroke="none"]),',
            'body.m4-ui .settings-param__icon svg [stroke]:not([stroke="none"]),body.m4-ui .simple-button svg [stroke]:not([stroke="none"]),',
            'body.m4-ui .full-start__button svg [stroke]:not([stroke="none"]),body.m4-ui .full-start-new__button svg [stroke]:not([stroke="none"]),',
            'body.m4-ui .player-panel__button svg [stroke]:not([stroke="none"]){stroke:currentColor!important;}',

            '/* GLOBAL UI ROUNDING */',
            'body.m43-uiradius-square{--m43-ui-radius:0px;--m43-control-radius:0px;}',
            'body.m43-uiradius-subtle{--m43-ui-radius:.32em;--m43-control-radius:.24em;}',
            'body.m43-uiradius-soft{--m43-ui-radius:.68em;--m43-control-radius:.46em;}',
            'body.m43-uiradius-round{--m43-ui-radius:1.05em;--m43-control-radius:.72em;}',
            'body.m43-uiradius-extra{--m43-ui-radius:1.45em;--m43-control-radius:1.05em;}',

            'body.m4-ui .settings__content,body.m4-ui .selectbox__content,body.m4-ui .modal__content,',
            'body.m4-ui .modal__body,body.m4-ui .keyboard,body.m4-ui .noty,body.m4-ui .noty__body,',
            'body.m4-ui .menu{border-radius:var(--m43-ui-radius)!important;-webkit-border-radius:var(--m43-ui-radius)!important;}',

            'body.m4-ui .settings-param,body.m4-ui .selectbox-item,body.m4-ui .selectbox__item,',
            'body.m4-ui .simple-button,body.m4-ui .full-start__button,body.m4-ui .full-start-new__button,',
            'body.m4-ui input,body.m4-ui .search__input,body.m4-ui .simple-input,body.m4-ui .keyboard__key,',
            'body.m4-ui .keyboard__button{border-radius:var(--m43-control-radius)!important;-webkit-border-radius:var(--m43-control-radius)!important;}',

            '/* GLOBAL PANEL DEPTH */',
            'body.m43-depth-flat .settings__content,body.m43-depth-flat .selectbox__content,body.m43-depth-flat .modal__content,body.m43-depth-flat .menu{box-shadow:none!important;}',
            'body.m43-depth-soft .settings__content,body.m43-depth-soft .selectbox__content,body.m43-depth-soft .modal__content,body.m43-depth-soft .menu{box-shadow:0 .8em 2.4em rgba(0,0,0,.20)!important;}',
            'body.m43-depth-deep .settings__content,body.m43-depth-deep .selectbox__content,body.m43-depth-deep .modal__content,body.m43-depth-deep .menu{box-shadow:0 1.3em 4em rgba(0,0,0,.42)!important;}',

            '/* CARD FOCUS FRAME · independent from base border and glow */',
            'body.m43-focusframe-none .card.focus .card__view,body.m43-focusframe-none .card.selector.focus .card__view{outline:none!important;}',

            'body.m43-focusframe-solid .card.focus .card__view,body.m43-focusframe-solid .card.selector.focus .card__view{',
            'outline:var(--m43-focus-width) solid var(--m4-accent)!important;outline-offset:var(--m43-focus-offset)!important;',
            '}',

            'body.m43-focusframe-white .card.focus .card__view,body.m43-focusframe-white .card.selector.focus .card__view{',
            'outline:var(--m43-focus-width) solid #fff!important;outline-offset:var(--m43-focus-offset)!important;',
            '}',

            'body.m43-focusframe-dashed .card.focus .card__view,body.m43-focusframe-dashed .card.selector.focus .card__view{',
            'outline:var(--m43-focus-width) dashed var(--m4-accent)!important;outline-offset:var(--m43-focus-offset)!important;',
            '}',

            'body.m43-focusframe-dotted .card.focus .card__view,body.m43-focusframe-dotted .card.selector.focus .card__view{',
            'outline:var(--m43-focus-width) dotted var(--m4-accent)!important;outline-offset:var(--m43-focus-offset)!important;',
            '}',

            'body.m43-focusframe-double .card.focus .card__view,body.m43-focusframe-double .card.selector.focus .card__view{',
            'outline:var(--m43-focus-width) double var(--m4-accent)!important;outline-offset:var(--m43-focus-offset)!important;',
            '}',

            'body.m43-focusframe-neon .card.focus .card__view,body.m43-focusframe-neon .card.selector.focus .card__view{',
            'outline:var(--m43-focus-width) solid var(--m4-accent)!important;outline-offset:var(--m43-focus-offset)!important;',
            'box-shadow:0 0 1.4em rgba(var(--m4-accent-rgb),.55),0 .8em 2.2em rgba(0,0,0,.38)!important;',
            '}',

            'body.m43-focusframe-breathe .card.focus .card__view,body.m43-focusframe-breathe .card.selector.focus .card__view{',
            'outline:var(--m43-focus-width) solid var(--m4-accent)!important;outline-offset:var(--m43-focus-offset)!important;',
            'animation:m43FocusFrameBreath 1.45s ease-in-out infinite;',
            '}',

            'body.m43-focuswidth-1{--m43-focus-width:1px;}',
            'body.m43-focuswidth-2{--m43-focus-width:2px;}',
            'body.m43-focuswidth-3{--m43-focus-width:3px;}',
            'body.m43-focuswidth-4{--m43-focus-width:4px;}',
            'body.m43-focusoffset-0{--m43-focus-offset:0px;}',
            'body.m43-focusoffset-2{--m43-focus-offset:2px;}',
            'body.m43-focusoffset-4{--m43-focus-offset:4px;}',
            'body.m43-focusoffset-6{--m43-focus-offset:6px;}',
            '@keyframes m43FocusFrameBreath{0%,100%{outline-color:rgba(var(--m4-accent-rgb),.38);outline-offset:var(--m43-focus-offset);}50%{outline-color:var(--m4-accent);outline-offset:6px;}}',

            '/* GLOBAL FOCUS STYLE FOR SETTINGS / BUTTONS / SELECTBOX */',
            'body.m43-uifocus-line .settings-param.focus,body.m43-uifocus-line .selectbox-item.focus,body.m43-uifocus-line .selectbox__item.focus,body.m43-uifocus-line .simple-button.focus{background:transparent!important;box-shadow:inset .18em 0 0 var(--m4-accent)!important;}',
            'body.m43-uifocus-pill .settings-param.focus,body.m43-uifocus-pill .selectbox-item.focus,body.m43-uifocus-pill .selectbox__item.focus,body.m43-uifocus-pill .simple-button.focus{background:rgba(var(--m4-accent-rgb),.13)!important;box-shadow:none!important;}',
            'body.m43-uifocus-outline .settings-param.focus,body.m43-uifocus-outline .selectbox-item.focus,body.m43-uifocus-outline .selectbox__item.focus,body.m43-uifocus-outline .simple-button.focus{background:transparent!important;box-shadow:inset 0 0 0 1px var(--m4-accent)!important;}',
            'body.m43-uifocus-glow .settings-param.focus,body.m43-uifocus-glow .selectbox-item.focus,body.m43-uifocus-glow .selectbox__item.focus,body.m43-uifocus-glow .simple-button.focus{background:rgba(var(--m4-accent-rgb),.08)!important;box-shadow:0 0 1em rgba(var(--m4-accent-rgb),.26),inset 0 0 0 1px rgba(var(--m4-accent-rgb),.28)!important;}',
            'body.m43-uifocus-minimal .settings-param.focus,body.m43-uifocus-minimal .selectbox-item.focus,body.m43-uifocus-minimal .selectbox__item.focus,body.m43-uifocus-minimal .simple-button.focus{background:transparent!important;box-shadow:none!important;color:var(--m4-accent)!important;}',

            '/* GLOBAL MOTION ENGINE */',
            'body.m43-motionspeed-slow{--m43-motion:.38s;}',
            'body.m43-motionspeed-normal{--m43-motion:.24s;}',
            'body.m43-motionspeed-fast{--m43-motion:.13s;}',

            'body.m43-motion-soft .activity,body.m43-motion-soft.settings--open .settings__content,body.m43-motion-soft.selectbox--open .selectbox__content,body.m43-motion-soft.modal--open .modal__content,body.m43-motion-soft.keyboard-input--visible .keyboard,body.m43-motion-soft .noty{animation:m43Fade var(--m43-motion) ease-out both;}',
            'body.m43-motion-slide .activity,body.m43-motion-slide.settings--open .settings__content,body.m43-motion-slide.selectbox--open .selectbox__content,body.m43-motion-slide.modal--open .modal__content,body.m43-motion-slide.keyboard-input--visible .keyboard,body.m43-motion-slide .noty{animation:m43Slide var(--m43-motion) ease-out both;}',
            'body.m43-motion-scale .activity,body.m43-motion-scale.settings--open .settings__content,body.m43-motion-scale.selectbox--open .selectbox__content,body.m43-motion-scale.modal--open .modal__content,body.m43-motion-scale.keyboard-input--visible .keyboard,body.m43-motion-scale .noty{animation:m43Scale var(--m43-motion) ease-out both;}',
            'body.m43-motion-cinema .activity,body.m43-motion-cinema.settings--open .settings__content,body.m43-motion-cinema.selectbox--open .selectbox__content,body.m43-motion-cinema.modal--open .modal__content,body.m43-motion-cinema.keyboard-input--visible .keyboard,body.m43-motion-cinema .noty{animation:m43Cinema var(--m43-motion) ease-out both;}',
            'body.m43-motion-snappy .activity,body.m43-motion-snappy.settings--open .settings__content,body.m43-motion-snappy.selectbox--open .selectbox__content,body.m43-motion-snappy.modal--open .modal__content,body.m43-motion-snappy.keyboard-input--visible .keyboard,body.m43-motion-snappy .noty{animation:m43Snap .14s ease-out both;}',

            'body.m43-motion-soft .menu__item,body.m43-motion-soft .settings-param,body.m43-motion-soft .selectbox-item,body.m43-motion-soft .selectbox__item,body.m43-motion-soft .simple-button,',
            'body.m43-motion-slide .menu__item,body.m43-motion-slide .settings-param,body.m43-motion-slide .selectbox-item,body.m43-motion-slide .selectbox__item,body.m43-motion-slide .simple-button,',
            'body.m43-motion-scale .menu__item,body.m43-motion-scale .settings-param,body.m43-motion-scale .selectbox-item,body.m43-motion-scale .selectbox__item,body.m43-motion-scale .simple-button,',
            'body.m43-motion-cinema .menu__item,body.m43-motion-cinema .settings-param,body.m43-motion-cinema .selectbox-item,body.m43-motion-cinema .selectbox__item,body.m43-motion-cinema .simple-button{transition:transform var(--m43-motion) ease,background var(--m43-motion) ease,box-shadow var(--m43-motion) ease,color var(--m43-motion) ease,opacity var(--m43-motion) ease!important;}',

            'body.m43-motion-slide .settings-param.focus,body.m43-motion-slide .selectbox-item.focus,body.m43-motion-slide .selectbox__item.focus,body.m43-motion-slide .simple-button.focus{transform:translateX(.14em);}',
            'body.m43-motion-scale .settings-param.focus,body.m43-motion-scale .selectbox-item.focus,body.m43-motion-scale .selectbox__item.focus,body.m43-motion-scale .simple-button.focus{transform:scale(1.012);}',
            'body.m43-motion-cinema .settings-param.focus,body.m43-motion-cinema .selectbox-item.focus,body.m43-motion-cinema .selectbox__item.focus,body.m43-motion-cinema .simple-button.focus{transform:translateY(-.06em) scale(1.008);}',

            'body.m43-motion-off .activity,body.m43-motion-off .settings__content,body.m43-motion-off .selectbox__content,body.m43-motion-off .modal__content,body.m43-motion-off .keyboard,body.m43-motion-off .noty,body.m43-motion-off .menu__item,body.m43-motion-off .settings-param,body.m43-motion-off .selectbox-item,body.m43-motion-off .simple-button{animation:none!important;transition:none!important;}',

            '@keyframes m43Fade{0%{opacity:0;}100%{opacity:1;}}',
            '@keyframes m43Slide{0%{opacity:0;transform:translateY(.75em);}100%{opacity:1;transform:translateY(0);}}',
            '@keyframes m43Scale{0%{opacity:0;transform:scale(.975);}100%{opacity:1;transform:scale(1);}}',
            '@keyframes m43Cinema{0%{opacity:0;transform:translateY(1em) scale(.988);}100%{opacity:1;transform:translateY(0) scale(1);}}',
            '@keyframes m43Snap{0%{opacity:.25;transform:scale(.985);}100%{opacity:1;transform:scale(1);}}',

            '/* Keep statuses above every new frame/effect */',
            'body.m4-ui .card__vote,body.m4-ui .card__age,body.m4-ui .card__type,body.m4-ui .card__quality,body.m4-ui .card__status,body.m4-ui .card__marker,body.m4-ui .card__favorite,body.m4-ui .card__icons{z-index:20!important;}',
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

    function clearBodyClasses() {
        if (!document.body) return;
        removeClassesByPrefix(document.body, 'm4-');
        removeClassesByPrefix(document.body, 'm42-');
        removeClassesByPrefix(document.body, 'm43-');
    }

    function apply() {
        if (!document.body) return;
        clearBodyClasses();

        if (!yes(get(KEY_ENABLED, true)) || lsGet(KEY_SAFE) === '1') return;

        addClass(document.body, 'm4-ui');
        addClass(document.body, 'm4-scheme-' + get('m4_scheme', 'graphite'));
        addClass(document.body, 'm4-alpha-' + get('m4_alpha', '90'));
        addClass(document.body, 'm43-uiradius-' + get('m43_ui_radius', 'soft'));
        addClass(document.body, 'm43-depth-' + get('m43_depth', 'soft'));
        addClass(document.body, 'm43-icons-' + get('m43_icon_color', 'auto'));
        addClass(document.body, 'm43-uifocus-' + get('m43_ui_focus', 'line'));
        addClass(document.body, 'm4-accent-' + get('m4_accent', 'cyan'));
        addClass(document.body, 'm4-font-' + get('m4_font', 'system'));
        addClass(document.body, 'm42-fontsize-' + get('m42_font_size', 'normal'));
        addClass(document.body, 'm42-fontweight-' + get('m42_font_weight', 'medium'));
        addClass(document.body, 'm42-fontspace-' + get('m42_font_spacing', 'normal'));
        addClass(document.body, 'm4-radius-' + get('m4_radius', '12'));
        addClass(document.body, 'm4-cardanim-' + get('m4_card_anim', 'zoom'));
        addClass(document.body, 'm42-bordertype-' + get('m42_border_type', 'solid'));
        addClass(document.body, 'm42-bordergap-' + get('m42_border_gap', '0'));
        addClass(document.body, 'm42-borderradius-' + get('m42_border_radius', 'match'));
        addClass(document.body, 'm42-cardspeed-' + get('m42_card_speed', 'normal'));
        addClass(document.body, 'm43-focusframe-' + get('m43_focus_frame', 'solid'));
        addClass(document.body, 'm43-focuswidth-' + get('m43_focus_width', '2'));
        addClass(document.body, 'm43-focusoffset-' + get('m43_focus_offset', '2'));
        addClass(document.body, 'm4-borderw-' + get('m4_border_width', '1'));
        addClass(document.body, 'm4-border-' + get('m4_border_color', 'soft'));
        addClass(document.body, 'm4-glow-' + get('m4_glow', 'off'));
        addClass(document.body, 'm4-menustyle-' + get('m4_menu_style', 'panel'));
        addClass(document.body, 'm4-menuhi-' + get('m4_menu_highlight', 'pill'));
        addClass(document.body, 'm42-menuhi-' + get('m42_menu_highlight', 'microbar'));
        addClass(document.body, 'm42-menutext-' + get('m42_menu_text', 'auto'));
        addClass(document.body, 'm4-menuopacity-' + get('m4_menu_opacity', '90'));
        addClass(document.body, 'm4-menuwidth-' + get('m4_menu_width', 'normal'));
        addClass(document.body, 'm4-fx-' + get('m4_fx', 'bokeh'));
        addClass(document.body, 'm42-bokeh-' + get('m42_bokeh_intensity', 'medium'));
        addClass(document.body, 'm42-bokeh-' + get('m42_bokeh_size', 'normal'));
        addClass(document.body, 'm42-bokehspeed-' + get('m42_bokeh_speed', 'normal'));
        addClass(document.body, 'm4-loader-' + get('m4_loader', 'orbit'));
        addClass(document.body, 'm43-motion-' + get('m43_global_motion', 'soft'));
        addClass(document.body, 'm43-motionspeed-' + get('m43_motion_speed', 'normal'));

        if (!yes(get('m4_motion', true))) {
            addClass(document.body, 'm4-reduce-motion');
            addClass(document.body, 'm43-motion-off');
        }

        updateFx();
        if (get('m4_loader', 'native') === 'native') hideMorphLoader();
        else if (runtime.loadingDepth > 0) showMorphLoader();
    }

    function updateFx() {
        removeNode(document.getElementById(FX_ID));
    }

    function loaderMode() {
        return get('m4_loader', 'orbit');
    }

    function showMorphLoader() {
        if (!document.body || lsGet(KEY_SAFE) === '1' || !yes(get(KEY_ENABLED, true))) return;
        if (loaderMode() === 'native') return;

        var node = document.getElementById(LOADER_ID);
        if (!node) {
            node = document.createElement('div');
            node.id = LOADER_ID;
            document.body.appendChild(node);
        }
        node.style.display = 'block';
    }

    function hideMorphLoader() {
        removeNode(document.getElementById(LOADER_ID));
    }

    function patchLoading() {
        if (runtime.loadingPatched) return;
        if (!window.Lampa || !Lampa.Loading ||
            typeof Lampa.Loading.start !== 'function' ||
            typeof Lampa.Loading.stop !== 'function') return;

        runtime.loadingStartOriginal = Lampa.Loading.start;
        runtime.loadingStopOriginal = Lampa.Loading.stop;

        Lampa.Loading.start = function () {
            var result = runtime.loadingStartOriginal.apply(this, arguments);
            runtime.loadingDepth++;
            setTimeout(showMorphLoader, 0);
            return result;
        };

        Lampa.Loading.stop = function () {
            var result = runtime.loadingStopOriginal.apply(this, arguments);
            runtime.loadingDepth--;
            if (runtime.loadingDepth < 0) runtime.loadingDepth = 0;
            if (!runtime.loadingDepth) hideMorphLoader();
            return result;
        };

        runtime.loadingPatched = true;
        log('Lampa.Loading patched');
    }

    function unpatchLoading() {
        if (!runtime.loadingPatched || !window.Lampa || !Lampa.Loading) {
            hideMorphLoader();
            return;
        }

        try {
            if (runtime.loadingStartOriginal) Lampa.Loading.start = runtime.loadingStartOriginal;
            if (runtime.loadingStopOriginal) Lampa.Loading.stop = runtime.loadingStopOriginal;
        } catch (e) {}

        runtime.loadingPatched = false;
        runtime.loadingStartOriginal = null;
        runtime.loadingStopOriginal = null;
        runtime.loadingDepth = 0;
        hideMorphLoader();
    }

    function removeStudioPreview() {
        removeNode(document.getElementById('morph42-preview'));
    }

    function showStudioPreview() {
        removeStudioPreview();

        if (!document.body) return;

        var box = document.createElement('div');
        box.id = 'morph42-preview';
        box.innerHTML =
            '<div class="m42-preview-title">Morph UI · Live Preview</div>' +
            '<div class="card focus"><div class="card__view"><div class="card__img"><div class="card__quality">4K HDR</div></div></div><div class="card__title">Тестовая карточка</div></div>' +
            '<div class="menu__item focus m42-preview-menu"><div class="menu__text">Выделенный пункт меню</div></div>';

        document.body.appendChild(box);

        setTimeout(function () {
            removeStudioPreview();
        }, 4500);
    }

    function previewLoader() {
        hideMorphLoader();

        if (get('m4_loader', 'native') === 'native') {
            try {
                if (Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('Сейчас выбран стандартный loader LAMPA');
                }
            } catch (e) {}
            return;
        }

        showMorphLoader();
        setTimeout(hideMorphLoader, 2200);
    }

    function showDiagnostics() {
        var lines = [];
        lines.push('Morph UI ' + VERSION);
        lines.push('Safe Mode: ' + (lsGet(KEY_SAFE) === '1' ? 'ON' : 'OFF'));
        lines.push('Loading patch: ' + (runtime.loadingPatched ? 'ON' : 'OFF'));
        lines.push('Loader: ' + get('m4_loader', 'native'));
        lines.push('FX: ' + get('m4_fx', 'bokeh'));
        lines.push('Border: ' + get('m42_border_type', 'solid') + ' / ' + get('m4_border_width', '1') + 'px');
        lines.push('Font: ' + get('m4_font', 'system'));
        lines.push('UI Radius: ' + get('m43_ui_radius', 'soft'));
        lines.push('Global Motion: ' + get('m43_global_motion', 'soft'));
        lines.push('Focus Frame: ' + get('m43_focus_frame', 'solid'));

        try {
            lines.push('Maker API: ' + (Lampa.Maker ? 'OK' : 'нет'));
            lines.push('Menu API: ' + (Lampa.Menu && Lampa.Menu.addButton ? 'OK' : 'нет'));
            lines.push('Loading API: ' + (Lampa.Loading && Lampa.Loading.start && Lampa.Loading.stop ? 'OK' : 'нет'));
        } catch (e) {}

        try {
            if (Lampa.Noty && Lampa.Noty.show) {
                Lampa.Noty.show(lines.join(' · '));
            }
        } catch (e2) {}
    }

    function morphSettingsKeys() {
        return [
            'm4_radius','m4_glow','m4_border_color','m4_border_width','m4_card_anim',
            'm42_border_type','m42_border_gap','m42_border_radius','m42_card_speed',
            'm43_focus_frame','m43_focus_width','m43_focus_offset',
            'm4_scheme','m4_accent','m4_alpha','m43_ui_radius','m43_depth','m43_icon_color','m43_ui_focus',
            'm4_menu_style','m4_menu_highlight','m4_menu_opacity','m4_menu_width',
            'm42_menu_highlight','m42_menu_text',
            'm4_font','m42_font_size','m42_font_weight','m42_font_spacing',
            'm4_fx','m42_bokeh_intensity','m42_bokeh_size','m42_bokeh_speed',
            'm43_global_motion','m43_motion_speed','m4_loader','m4_motion'
        ];
    }

    function exportSettings() {
        var keys = morphSettingsKeys();
        var data = {};
        var i;
        var json = '';

        for (i = 0; i < keys.length; i++) data[keys[i]] = get(keys[i], null);

        try { json = JSON.stringify(data); } catch (e) {}

        window.MorphUIExport = json;

        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(json);
                if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('JSON Morph UI скопирован');
                return;
            }
        } catch (e2) {}

        try {
            if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('JSON сохранён в window.MorphUIExport');
        } catch (e3) {}
    }

    function importSettings() {
        var raw = '';
        var data;
        var keys;
        var i;

        try {
            if (window.prompt) raw = window.prompt('Вставьте JSON Morph UI', '') || '';
        } catch (e) {}

        if (!raw) {
            try { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Импорт отменён или prompt недоступен'); } catch (e2) {}
            return;
        }

        try { data = JSON.parse(raw); } catch (e3) {
            try { Lampa.Noty.show('Некорректный JSON'); } catch (e4) {}
            return;
        }

        keys = morphSettingsKeys();
        for (i = 0; i < keys.length; i++) {
            if (typeof data[keys[i]] !== 'undefined' && data[keys[i]] !== null) {
                set(keys[i], data[keys[i]]);
            }
        }

        apply();
        try { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Настройки импортированы'); } catch (e5) {}
    }

    function addParam(config) {
        try { if (Lampa.SettingsApi && Lampa.SettingsApi.addParam) Lampa.SettingsApi.addParam(config); } catch (e) {}
    }

    function addComponent(id, name, icon) {
        try {
            if (Lampa.SettingsApi && Lampa.SettingsApi.addComponent) {
                Lampa.SettingsApi.addComponent({component:id,name:name,icon:icon});
            }
        } catch (e) {}
    }

    function registerSettings() {
        if (!Lampa.SettingsApi || window.__morph4_settings_430) return;
        window.__morph4_settings_430 = true;

        var iconCards = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="9" width="17" height="30" rx="4" stroke="currentColor" stroke-width="3"/><rect x="26" y="9" width="17" height="30" rx="4" stroke="currentColor" stroke-width="3"/></svg>';
        var iconUi = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="17" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="7" stroke="currentColor" stroke-width="3"/></svg>';
        var iconMenu = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 13H39M9 24H33M9 35H26" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
        var iconFont = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 39L21 9H27L40 39M13 29H35" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
        var iconAnim = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 28C14 12 22 36 28 19C32 8 36 18 39 12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="10" cy="35" r="3" fill="currentColor"/><circle cx="29" cy="34" r="2" fill="currentColor"/></svg>';
        var iconSystem = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="7" stroke="currentColor" stroke-width="3"/><path d="M24 7V12M24 36V41M7 24H12M36 24H41M12 12L16 16M32 32L36 36M36 12L32 16M16 32L12 36" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

        addComponent('m4_root', 'Morph UI · v4.3', iconSystem);
        addComponent('m4_cards', 'Morph UI · Карточки', iconCards);
        addComponent('m4_interface', 'Morph UI · Интерфейс', iconUi);
        addComponent('m4_menu', 'Morph UI · Меню', iconMenu);
        addComponent('m4_fonts', 'Morph UI · Шрифты', iconFont);
        addComponent('m4_animation', 'Morph UI · Анимации', iconAnim);
        addComponent('m4_system', 'Morph UI · Система', iconSystem);

        addParam({
            component:'m4_root',
            param:{name:'m4_root_status',type:'trigger'},
            field:{
                name:'Morph UI работает',
                description:'Версия 4.3 Global Polish. Этот раздел должен оставаться видимым даже после ошибки визуальной части.'
            },
            onChange:function(){
                try { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI ' + VERSION); } catch(e){}
            }
        });

        addParam({
            component:'m4_root',
            param:{name:'m4_root_reapply',type:'trigger'},
            field:{
                name:'Повторно применить оформление',
                description:'Пересоздаёт CSS без перезапуска LAMPA.'
            },
            onChange:function(){
                try {
                    lsRemove(KEY_SAFE);
                    injectStyle();
                    apply();
                    if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI применён');
                } catch(e) {
                    log('reapply failed: ' + (e && e.message ? e.message : e));
                }
            }
        });

        addParam({component:'m4_cards',param:{name:'m4_radius',type:'select',values:{'0':'0 · квадрат','4':'4','8':'8','12':'12','18':'18','26':'26'},'default':'12'},field:{name:'Закругление карточек',description:'Радиус применяется к контейнеру и внутренним изображениям.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m4_glow',type:'select',values:{off:'Выключено',low:'Слабое',medium:'Среднее',high:'Сильное'},'default':'off'},field:{name:'Свечение карточек',description:'Цвет свечения берётся из акцентного цвета интерфейса.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m4_border_color',type:'select',values:{none:'Без обводки',soft:'Мягкая',accent:'Акцентная',white:'Белая',dark:'Тёмная'},'default':'soft'},field:{name:'Цвет обводки',description:'Отдельно от свечения и фокуса.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m4_border_width',type:'select',values:{'0':'0 px','1':'1 px','2':'2 px','3':'3 px','4':'4 px'},'default':'1'},field:{name:'Толщина обводки',description:'Толщина рамки всех карточек.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m4_card_anim',type:'select',values:{none:'Без движения',zoom:'Zoom',lift:'Lift',tilt:'Tilt',snap:'Snap',float:'Float',pulse:'Pulse'},'default':'zoom'},field:{name:'Анимация выделенной карточки',description:'Как карточка реагирует при переключении фокуса.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m42_border_type',type:'select',values:{none:'None',solid:'Solid',dashed:'Dashed',dotted:'Dotted',double:'Double',soft:'Soft',corners:'Corners',neon:'Neon'},'default':'solid'},field:{name:'Вид обводки',description:'Настоящий отдельный border-слой, независимый от свечения.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m42_border_gap',type:'select',values:{'0':'0 px','1':'1 px','2':'2 px','4':'4 px','6':'6 px'},'default':'0'},field:{name:'Отступ обводки',description:'Вынос рамки наружу от края изображения.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m42_border_radius',type:'select',values:{match:'Как у карточки',square:'Square',soft:'Soft',round:'Round'},'default':'match'},field:{name:'Радиус обводки',description:'Форма рамки может отличаться от карточки.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m42_card_speed',type:'select',values:{slow:'Slow',normal:'Normal',fast:'Fast',instant:'Instant'},'default':'normal'},field:{name:'Скорость переключения',description:'Скорость анимации при переходе между карточками.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m43_focus_frame',type:'select',values:{none:'None',solid:'Accent Solid',white:'White Solid',dashed:'Dashed',dotted:'Dotted',double:'Double',neon:'Neon',breathe:'Breathing'},'default':'solid'},field:{name:'Рамка выделенной карточки',description:'Отдельная рамка только при фокусе. Она не зависит от обычной обводки всех карточек.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m43_focus_width',type:'select',values:{'1':'1 px','2':'2 px','3':'3 px','4':'4 px'},'default':'2'},field:{name:'Толщина рамки фокуса',description:'Толщина линии выбранной карточки.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m43_focus_offset',type:'select',values:{'0':'0 px','2':'2 px','4':'4 px','6':'6 px'},'default':'2'},field:{name:'Отступ рамки фокуса',description:'Выносит рамку выделенной карточки наружу.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m42_card_preview',type:'trigger'},field:{name:'Предпросмотр карточки',description:'На несколько секунд показывает тестовую карточку и статус 4K HDR.'},onChange:showStudioPreview});
        addParam({component:'m4_cards',param:{name:'m42_reset_cards',type:'trigger'},field:{name:'Сбросить карточки',description:'Сбрасывает только раздел карточек.'},onChange:function(){set('m4_radius','12');set('m4_glow','off');set('m4_border_color','soft');set('m4_border_width','1');set('m4_card_anim','zoom');set('m42_border_type','solid');set('m42_border_gap','0');set('m42_border_radius','match');set('m42_card_speed','normal');set('m43_focus_frame','solid');set('m43_focus_width','2');set('m43_focus_offset','2');apply();}});

        addParam({component:'m4_interface',param:{name:'m4_scheme',type:'select',values:{graphite:'Graphite',midnight:'Midnight',oled:'OLED Black',warm:'Warm',glass:'Glass Dark',slate:'Slate',ocean:'Ocean',cobalt:'Cobalt',plum:'Plum',emerald:'Emerald',forest:'Forest',crimson:'Crimson',sand:'Sand',arctic:'Arctic',coffee:'Coffee',night:'Night',neonpurple:'Neon Purple',teal:'Teal',rose:'Rose',bronze:'Bronze',ice:'Ice'},'default':'graphite'},field:{name:'Цветовая схема',description:'Базовые фон, панели, текст и системные окна.'},onChange:apply});
        addParam({component:'m4_interface',param:{name:'m4_accent',type:'select',values:{cyan:'Cyan',violet:'Violet',red:'Red',green:'Green',amber:'Amber',pink:'Pink',white:'White'},'default':'cyan'},field:{name:'Акцентный цвет',description:'Используется для свечения, фокуса и декоративных эффектов.'},onChange:apply});
        addParam({component:'m4_interface',param:{name:'m4_alpha',type:'select',values:{'100':'100%','90':'90%','80':'80%','70':'70%','60':'60%'},'default':'90'},field:{name:'Прозрачность интерфейса',description:'Прозрачность панелей, настроек, модальных окон и selectbox.'},onChange:apply});
        addParam({component:'m4_interface',param:{name:'m43_ui_radius',type:'select',values:{square:'Square',subtle:'Subtle',soft:'Soft',round:'Round',extra:'Extra Round'},'default':'soft'},field:{name:'Закругление всего интерфейса',description:'Меню, настройки, модалки, selectbox, клавиатура, кнопки и поля ввода. Радиус карточек остаётся отдельным.'},onChange:apply});
        addParam({component:'m4_interface',param:{name:'m43_depth',type:'select',values:{flat:'Flat',soft:'Soft Shadow',deep:'Deep Shadow'},'default':'soft'},field:{name:'Глубина панелей',description:'Общая тень меню, настроек и всплывающих окон.'},onChange:apply});
        addParam({component:'m4_interface',param:{name:'m43_icon_color',type:'select',values:{auto:'Auto Contrast',white:'White',accent:'Accent Focus'},'default':'auto'},field:{name:'Цвет иконок',description:'Исправляет чёрные SVG-иконки и задаёт цвет при фокусе.'},onChange:apply});
        addParam({component:'m4_interface',param:{name:'m43_ui_focus',type:'select',values:{line:'Thin Line',pill:'Soft Fill',outline:'Outline',glow:'Glow',minimal:'Minimal'},'default':'line'},field:{name:'Выделение системного интерфейса',description:'Настройки, selectbox и кнопки используют единый стиль фокуса по всему приложению.'},onChange:apply});

        addParam({component:'m4_menu',param:{name:'m4_menu_style',type:'select',values:{classic:'Classic',panel:'Panel',glass:'Glass',minimal:'Transparent',rail:'Rail'},'default':'minimal'},field:{name:'Вид меню',description:'Геометрия и фон бокового меню.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m4_menu_highlight',type:'select',values:{pill:'Soft Pill',dot:'Accent Dot',edge:'Edge Gradient',glasspill:'Glass Pill',bracket:'Brackets',underline:'Underline',spotlight:'Spotlight'},'default':'pill'},field:{name:'Выделение меню',description:'Как выглядит активный пункт меню.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m4_menu_opacity',type:'select',values:{'100':'100%','90':'90%','80':'80%','70':'70%','50':'50%','0':'0%'},'default':'0'},field:{name:'Прозрачность меню',description:'Отдельная прозрачность боковой панели.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m4_menu_width',type:'select',values:{compact:'Компактное',normal:'Обычное',wide:'Широкое'},'default':'normal'},field:{name:'Ширина меню',description:'Подходит для разных размеров ТВ и длинных переводов.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m42_menu_highlight',type:'select',values:{microbar:'Micro Bar',textglow:'Text Glow',chevron:'Chevron',corners:'Corner Marks',none:'Не добавлять'},'default':'microbar'},field:{name:'Дополнительное выделение',description:'Второй лёгкий слой выделения без стандартной большой плашки.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m42_menu_text',type:'select',values:{auto:'Auto Contrast',white:'White',muted:'Muted',accent:'Accent Focus'},'default':'auto'},field:{name:'Цвет текста меню',description:'Гарантирует читаемый текст на выделенном пункте.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m42_menu_preview',type:'trigger'},field:{name:'Предпросмотр меню',description:'Показывает тестовый выделенный пункт меню.'},onChange:showStudioPreview});
        addParam({component:'m4_menu',param:{name:'m42_reset_menu',type:'trigger'},field:{name:'Сбросить меню',description:'Сбрасывает только оформление меню.'},onChange:function(){set('m4_menu_style','minimal');set('m4_menu_highlight','pill');set('m4_menu_opacity','0');set('m4_menu_width','normal');set('m42_menu_highlight','microbar');set('m42_menu_text','auto');apply();}});

        addParam({component:'m4_fonts',param:{name:'m4_font',type:'select',values:{system:'System UI',noto:'Noto Multilingual',humanist:'Humanist',rounded:'Rounded',compact:'Compact',wide:'Wide',serif:'Serif',mono:'Mono'},'default':'system'},field:{name:'Шрифт интерфейса',description:'Мультиязычные fallback-стэки плюс заметные различия в ширине и межбуквенном интервале для LG.'},onChange:apply});
        addParam({component:'m4_fonts',param:{name:'m42_font_size',type:'select',values:{small:'Small',normal:'Normal',large:'Large'},'default':'normal'},field:{name:'Размер текста',description:'Гарантированно меняет размер даже если выбранный font-family отсутствует на LG.'},onChange:apply});
        addParam({component:'m4_fonts',param:{name:'m42_font_weight',type:'select',values:{normal:'Normal',medium:'Medium',bold:'Bold'},'default':'medium'},field:{name:'Толщина текста',description:'Отдельный вес подписей карточек и меню.'},onChange:apply});
        addParam({component:'m4_fonts',param:{name:'m42_font_spacing',type:'select',values:{tight:'Tight',normal:'Normal',wide:'Wide'},'default':'normal'},field:{name:'Межбуквенный интервал',description:'Позволяет сделать шрифт компактнее или воздушнее.'},onChange:apply});
        addParam({component:'m4_fonts',param:{name:'m42_reset_fonts',type:'trigger'},field:{name:'Сбросить шрифты',description:'Сбрасывает только типографику.'},onChange:function(){set('m4_font','system');set('m42_font_size','normal');set('m42_font_weight','medium');set('m42_font_spacing','normal');apply();}});

        addParam({component:'m4_animation',param:{name:'m4_fx',type:'select',values:{off:'Выключено',bokeh:'Плавающее боке',aurora:'Aurora',pulse:'Pulse Aura',sweep:'Light Sweep',mist:'Soft Mist'},'default':'bokeh'},field:{name:'Анимация позади карточек',description:'Эффект существует только вокруг карточек и больше не рисуется на фоне всего приложения.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m42_bokeh_intensity',type:'select',values:{low:'Low',medium:'Medium',high:'High'},'default':'medium'},field:{name:'Интенсивность Bokeh',description:'Яркость эффекта позади карточек.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m42_bokeh_size',type:'select',values:{small:'Small',normal:'Normal',large:'Large'},'default':'normal'},field:{name:'Размер Bokeh',description:'Размер и размытие световых пятен.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m42_bokeh_speed',type:'select',values:{slow:'Slow',normal:'Normal',fast:'Fast'},'default':'normal'},field:{name:'Скорость Bokeh',description:'Скорость движения эффекта.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m43_global_motion',type:'select',values:{off:'Off',soft:'Soft Fade',slide:'Slide',scale:'Scale',cinema:'Cinematic',snappy:'Snappy'},'default':'soft'},field:{name:'Анимация всего интерфейса',description:'Работает не только на главной: activity-экраны, настройки, selectbox, модалки, клавиатура, уведомления и элементы фокуса.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m43_motion_speed',type:'select',values:{slow:'Slow',normal:'Normal',fast:'Fast'},'default':'normal'},field:{name:'Скорость глобальных анимаций',description:'Единая скорость переходов всего интерфейса.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m4_loader',type:'select',values:{native:'Стандартная LAMPA',dots:'Dots',pulse:'Pulse',orbit:'Orbit',bars:'Bars',ripple:'Ripple',equalizer:'Equalizer',film:'Film Frame',shimmer:'Shimmer'},'default':'native'},field:{name:'Анимация загрузки',description:'Перехватывает Lampa.Loading и показывает выбранную реальную анимацию поверх штатного загрузчика.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m42_loader_preview',type:'trigger'},field:{name:'Предпросмотр загрузчика',description:'Показывает выбранный loader примерно на две секунды.'},onChange:previewLoader});
        addParam({component:'m4_animation',param:{name:'m42_reset_animation',type:'trigger'},field:{name:'Сбросить анимации',description:'Сбрасывает только эффекты и loader.'},onChange:function(){set('m4_fx','bokeh');set('m42_bokeh_intensity','medium');set('m42_bokeh_size','normal');set('m42_bokeh_speed','normal');set('m43_global_motion','soft');set('m43_motion_speed','normal');set('m4_loader','native');set('m4_motion',true);apply();}});
        addParam({component:'m4_animation',param:{name:'m4_motion',type:'trigger','default':true},field:{name:'Анимации интерфейса',description:'Можно отключить все дополнительные переходы.'},onChange:apply});

        addParam({component:'m4_system',param:{name:'m4_open_collections',type:'trigger'},field:{name:'Открыть коллекции',description:'Папки, подпапки и сохранённые тайтлы.'},onChange:function(){openCollections(null);}});
        addParam({component:'m4_system',param:{name:'m4_version',type:'trigger'},field:{name:'Проверить версию',description:'Должно показать Morph UI 4.3.0-global-polish.'},onChange:function(){try{Lampa.Noty.show('Morph UI ' + VERSION);}catch(e){}}});
        addParam({component:'m4_system',param:{name:'m42_diagnostics',type:'trigger'},field:{name:'Диагностика',description:'Показывает состояние Safe Mode, Loading API, FX и коллекций.'},onChange:showDiagnostics});
        addParam({component:'m4_system',param:{name:'m42_export',type:'trigger'},field:{name:'Экспорт настроек',description:'Копирует JSON, если clipboard доступен, либо сохраняет в window.MorphUIExport.'},onChange:exportSettings});
        addParam({component:'m4_system',param:{name:'m42_import',type:'trigger'},field:{name:'Импорт настроек',description:'Вставка ранее экспортированного JSON через системный prompt.'},onChange:importSettings});
        addParam({component:'m4_system',param:{name:'m4_reset',type:'trigger'},field:{name:'Сбросить Morph UI',description:'Сбрасывает только настройки этой чистой версии.'},onChange:resetSettings});
        addParam({component:'m4_system',param:{name:'m4_safe',type:'trigger'},field:{name:'Safe Mode',description:'Немедленно отключает стили и эффекты, оставляя настройки доступными.'},onChange:function(){enterSafeMode('manual');}});
        addParam({component:'m4_system',param:{name:'m4_exit_safe',type:'trigger'},field:{name:'Выйти из Safe Mode',description:'Повторно включает чистое ядро Morph UI.'},onChange:exitSafeMode});
    }

    function resetSettings() {
        set(KEY_ENABLED, true);
        set('m4_radius', '12');
        set('m4_glow', 'off');
        set('m4_border_color', 'soft');
        set('m4_border_width', '1');
        set('m4_card_anim', 'zoom');
        set('m42_border_type', 'solid');
        set('m42_border_gap', '0');
        set('m42_border_radius', 'match');
        set('m42_card_speed', 'normal');
        set('m43_focus_frame', 'solid');
        set('m43_focus_width', '2');
        set('m43_focus_offset', '2');
        set('m4_scheme', 'graphite');
        set('m4_accent', 'cyan');
        set('m4_alpha', '90');
        set('m43_ui_radius', 'soft');
        set('m43_depth', 'soft');
        set('m43_icon_color', 'auto');
        set('m43_ui_focus', 'line');
        set('m4_menu_style', 'minimal');
        set('m4_menu_highlight', 'pill');
        set('m4_menu_opacity', '0');
        set('m4_menu_width', 'normal');
        set('m42_menu_highlight', 'microbar');
        set('m42_menu_text', 'auto');
        set('m4_font', 'system');
        set('m42_font_size', 'normal');
        set('m42_font_weight', 'medium');
        set('m42_font_spacing', 'normal');
        set('m4_fx', 'bokeh');
        set('m42_bokeh_intensity', 'medium');
        set('m42_bokeh_size', 'normal');
        set('m42_bokeh_speed', 'normal');
        set('m43_global_motion', 'soft');
        set('m43_motion_speed', 'normal');
        set('m4_loader', 'native');
        set('m4_motion', true);
        lsRemove(KEY_SAFE);
        lsRemove(KEY_BOOT);
        injectStyle();
        apply();
        try { Lampa.Noty.show('Morph UI сброшен'); } catch (e) {}
    }

    function enterSafeMode(reason) {
        lsSet(KEY_SAFE, '1');
        lsSet(KEY_BOOT, 'safe');
        unpatchLoading();
        purgeLegacy();
        log('safe mode: ' + reason);
        try { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI: Safe Mode'); } catch (e) {}
    }

    function exitSafeMode() {
        lsRemove(KEY_SAFE);
        lsRemove(KEY_BOOT);
        set(KEY_ENABLED, true);
        injectStyle();
        patchLoading();
        apply();
        try { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI включён'); } catch (e) {}
    }

    /* ---------------- COLLECTIONS ---------------- */

    function emptyCollections() {
        return {version:1,root:[],nodes:{}};
    }

    function loadCollections() {
        var data;
        try { data = Lampa.Storage.get(KEY_COLLECTIONS, emptyCollections()); } catch (e) { data = emptyCollections(); }
        if (typeof data === 'string') {
            try { data = JSON.parse(data); } catch (e2) { data = emptyCollections(); }
        }
        if (!data || typeof data !== 'object') data = emptyCollections();
        if (!Array.isArray(data.root)) data.root = [];
        if (!data.nodes || typeof data.nodes !== 'object') data.nodes = {};
        return data;
    }

    function saveCollections(data) {
        try { Lampa.Storage.set(KEY_COLLECTIONS, data); } catch (e) {}
    }

    function uid() {
        return 'm4c_' + new Date().getTime() + '_' + Math.floor(Math.random() * 100000);
    }

    function makeFolder(parentId, name) {
        var data = loadCollections();
        var id = uid();
        data.nodes[id] = {id:id,name:name,parent:parentId || null,children:[],items:[]};
        if (parentId && data.nodes[parentId]) data.nodes[parentId].children.push(id);
        else data.root.push(id);
        saveCollections(data);
        return id;
    }

    function folderPath(data, id) {
        var parts = [];
        var cursor = data.nodes[id];
        var guard = 0;
        while (cursor && guard < 20) {
            parts.unshift(cursor.name);
            cursor = cursor.parent ? data.nodes[cursor.parent] : null;
            guard++;
        }
        return parts.join(' / ');
    }

    function removeFolderRecursive(data, id) {
        var folder = data.nodes[id];
        if (!folder) return;
        var children = folder.children ? folder.children.slice(0) : [];
        var i;
        for (i = 0; i < children.length; i++) removeFolderRecursive(data, children[i]);
        if (folder.parent && data.nodes[folder.parent]) {
            data.nodes[folder.parent].children = data.nodes[folder.parent].children.filter(function (x) { return x !== id; });
        } else {
            data.root = data.root.filter(function (x) { return x !== id; });
        }
        delete data.nodes[id];
    }

    function itemKey(item) {
        if (!item) return '';
        return String(item.media_type || (item.name ? 'tv' : 'movie')) + ':' + String(item.id || item.tmdb_id || item.title || item.name || '');
    }

    function cloneItem(item) {
        var keep = [
            'id','tmdb_id','title','original_title','name','original_name','media_type','poster_path','backdrop_path',
            'release_date','first_air_date','vote_average','overview','genre_ids','adult','original_language','number_of_seasons'
        ];
        var result = {};
        var i, key;
        for (i = 0; i < keep.length; i++) {
            key = keep[i];
            if (typeof item[key] !== 'undefined') result[key] = item[key];
        }
        if (!result.media_type) result.media_type = item.name || item.original_name ? 'tv' : 'movie';
        return result;
    }

    function toggleItem(folderId, item) {
        var data = loadCollections();
        var folder = data.nodes[folderId];
        if (!folder || !item) return false;
        if (!Array.isArray(folder.items)) folder.items = [];
        var key = itemKey(item);
        var found = -1;
        var i;
        for (i = 0; i < folder.items.length; i++) {
            if (itemKey(folder.items[i]) === key) { found = i; break; }
        }
        if (found >= 0) folder.items.splice(found, 1);
        else folder.items.push(cloneItem(item));
        saveCollections(data);
        return found < 0;
    }

    function containsItem(folderId, item) {
        var data = loadCollections();
        var folder = data.nodes[folderId];
        if (!folder || !Array.isArray(folder.items)) return false;
        var key = itemKey(item);
        var i;
        for (i = 0; i < folder.items.length; i++) if (itemKey(folder.items[i]) === key) return true;
        return false;
    }

    function flattenFolders() {
        var data = loadCollections();
        var result = [];
        function walk(ids, depth) {
            var i, id, f;
            for (i = 0; i < ids.length; i++) {
                id = ids[i];
                f = data.nodes[id];
                if (!f) continue;
                result.push({id:id,name:f.name,path:folderPath(data,id),depth:depth});
                walk(f.children || [], depth + 1);
            }
        }
        walk(data.root, 0);
        return result;
    }

    function inputText(title, value, callback) {
        try {
            Lampa.Input.edit({title:title,value:value || '',free:true,nosave:true}, function (result) {
                result = String(result || '').replace(/^\s+|\s+$/g, '');
                if (result) callback(result);
                else try { Lampa.Controller.toggle('content'); } catch (e) {}
            });
        } catch (e) {
            try { Lampa.Noty.show('Input API недоступен'); } catch (e2) {}
        }
    }

    function createFolderPrompt(parentId) {
        inputText(parentId ? 'Название подпапки' : 'Название коллекции', '', function (name) {
            makeFolder(parentId, name);
            try { Lampa.Controller.toggle('content'); } catch (e) {}
            setTimeout(function () { openCollections(parentId); }, 60);
        });
    }

    function renameFolderPrompt(folderId) {
        var data = loadCollections();
        var folder = data.nodes[folderId];
        if (!folder) return;
        inputText('Новое название', folder.name, function (name) {
            var current = loadCollections();
            if (current.nodes[folderId]) current.nodes[folderId].name = name;
            saveCollections(current);
            try { Lampa.Controller.toggle('content'); } catch (e) {}
            setTimeout(function () { openCollections(folderId); }, 60);
        });
    }

    function openTitle(item) {
        try {
            if (Lampa.Router && Lampa.Router.call) {
                Lampa.Router.call('full', item);
                return;
            }
        } catch (e) {}
        try {
            Lampa.Activity.push({url:'',title:item.title || item.name || '',component:'full',card:item,movie:item,page:1});
        } catch (e2) {
            try { Lampa.Noty.show('Не удалось открыть тайтл'); } catch (e3) {}
        }
    }

    function startSearchForFolder(folderId) {
        var data = loadCollections();
        var folder = data.nodes[folderId];
        if (!folder) return;
        inputText('Найти тайтлы для «' + folder.name + '»', '', function (query) {
            runtime.searchTarget = folderId;
            try { Lampa.Controller.toggle('content'); } catch (e) {}
            try {
                Lampa.Noty.show('В поиске: удерживай OK на карточке и отметь коллекцию «' + folder.name + '»');
            } catch (e2) {}
            setTimeout(function () {
                try {
                    if (Lampa.Router && Lampa.Router.call) {
                        Lampa.Router.call('search', {search:query,title:query});
                    } else {
                        Lampa.Activity.push({url:'',title:'Поиск: ' + query,component:'search',search:query,page:1});
                    }
                } catch (e3) {
                    try { Lampa.Activity.push({url:'',title:'Поиск: ' + query,component:'search',search:query,page:1}); } catch (e4) {}
                }
            }, 80);
        });
    }

    function addCurrentTitle(folderId) {
        var active;
        try { active = Lampa.Activity.active(); } catch (e) { active = null; }
        var item = active ? (active.card || active.movie) : null;
        if (!item || (!item.id && !item.tmdb_id)) {
            try { Lampa.Noty.show('Сейчас не открыта карточка фильма или сериала'); } catch (e2) {}
            return;
        }
        var added = toggleItem(folderId, item);
        try { Lampa.Noty.show(added ? 'Добавлено в коллекцию' : 'Удалено из коллекции'); } catch (e3) {}
    }

    function showTitleActions(folderId, item) {
        try {
            Lampa.Select.show({
                title:item.title || item.name || 'Тайтл',
                items:[
                    {title:'Открыть',m4_action:'open'},
                    {title:'Удалить из этой папки',m4_action:'remove'}
                ],
                onBack:function(){setTimeout(function(){openCollections(folderId);},30);},
                onSelect:function(choice){
                    if (!choice) return;
                    if (choice.m4_action === 'open') openTitle(item);
                    else if (choice.m4_action === 'remove') {
                        toggleItem(folderId, item);
                        try { Lampa.Noty.show('Удалено из коллекции'); } catch (e) {}
                        setTimeout(function(){openCollections(folderId);},40);
                    }
                }
            });
        } catch (e2) { openTitle(item); }
    }

    function confirmDeleteFolder(folderId) {
        var data = loadCollections();
        var folder = data.nodes[folderId];
        if (!folder) return;
        try {
            Lampa.Select.show({
                title:'Удалить «' + folder.name + '» вместе с подпапками?',
                items:[{title:'Нет',m4_action:'no'},{title:'Да, удалить',m4_action:'yes'}],
                onBack:function(){setTimeout(function(){openCollections(folderId);},30);},
                onSelect:function(choice){
                    if (!choice || choice.m4_action !== 'yes') { setTimeout(function(){openCollections(folderId);},30); return; }
                    var current = loadCollections();
                    var parent = current.nodes[folderId] ? current.nodes[folderId].parent : null;
                    removeFolderRecursive(current, folderId);
                    saveCollections(current);
                    try { Lampa.Noty.show('Папка удалена'); } catch (e) {}
                    setTimeout(function(){openCollections(parent);},40);
                }
            });
        } catch (e2) {}
    }

    function openCollections(folderId) {
        if (!Lampa.Select || !Lampa.Select.show) {
            try { Lampa.Noty.show('Select API недоступен'); } catch (e) {}
            return;
        }
        var data = loadCollections();
        var folder = folderId ? data.nodes[folderId] : null;
        var childIds = folder ? (folder.children || []) : data.root;
        var items = [];
        var i, child, title;

        items.push({title:'＋ ' + (folder ? 'Создать подпапку' : 'Создать коллекцию'),m4_action:'create'});
        if (folder) {
            items.push({title:'⌕ Найти и добавить тайтлы',m4_action:'search'});
            items.push({title:'＋ Добавить открытый сейчас тайтл',m4_action:'current'});
        }

        for (i = 0; i < childIds.length; i++) {
            child = data.nodes[childIds[i]];
            if (!child) continue;
            title = '▸ ' + child.name + '   [' + ((child.items || []).length) + ']';
            items.push({title:title,m4_action:'folder',m4_id:child.id});
        }

        if (folder && Array.isArray(folder.items)) {
            for (i = 0; i < folder.items.length; i++) {
                items.push({
                    title:'• ' + (folder.items[i].title || folder.items[i].name || 'Без названия'),
                    m4_action:'title',
                    m4_item:folder.items[i]
                });
            }
        }

        if (folder) {
            items.push({title:'✎ Переименовать папку',m4_action:'rename'});
            items.push({title:'× Удалить папку',m4_action:'delete'});
        }

        Lampa.Select.show({
            title: folder ? folderPath(data, folderId) : 'Morph · Коллекции',
            items: items,
            onBack: function () {
                if (folder && folder.parent) setTimeout(function(){openCollections(folder.parent);},40);
                else if (folder) setTimeout(function(){openCollections(null);},40);
                else try { Lampa.Controller.toggle('menu'); } catch (e) {}
            },
            onSelect: function (selected) {
                if (!selected) return;
                if (selected.m4_action === 'create') createFolderPrompt(folderId);
                else if (selected.m4_action === 'search') startSearchForFolder(folderId);
                else if (selected.m4_action === 'current') { addCurrentTitle(folderId); setTimeout(function(){openCollections(folderId);},50); }
                else if (selected.m4_action === 'folder') setTimeout(function(){openCollections(selected.m4_id);},30);
                else if (selected.m4_action === 'title') showTitleActions(folderId, selected.m4_item);
                else if (selected.m4_action === 'rename') renameFolderPrompt(folderId);
                else if (selected.m4_action === 'delete') confirmDeleteFolder(folderId);
            }
        });
    }

    function patchCardCollectionsMenu() {
        if (runtime.cardMenuPatched) return;
        try {
            if (!Lampa.Maker || !Lampa.Maker.map) return;
            var cardModule = Lampa.Maker.map('Card');
            if (!cardModule || !cardModule.Menu || typeof cardModule.Menu.onCreate !== 'function') return;
            runtime.cardMenuOriginal = cardModule.Menu.onCreate;
            cardModule.Menu.onCreate = function () {
                var self = this;
                try {
                    var favoriteList = this.menu_list && this.menu_list.filter ? this.menu_list.filter(function (menu) {
                        return menu.title === Lampa.Lang.translate('settings_input_links');
                    })[0] : null;
                    if (favoriteList && typeof favoriteList.menu === 'function') {
                        var oldMenu = favoriteList.menu;
                        favoriteList.menu = function () {
                            var oldItems = oldMenu.apply(favoriteList, arguments) || [];
                            var folders = flattenFolders();
                            var newItems = [];
                            var i;
                            for (i = 0; i < folders.length; i++) {
                                (function (folderInfo) {
                                    newItems.push({
                                        checkbox:true,
                                        checked:containsItem(folderInfo.id, self.data) ? itemKey(self.data) : undefined,
                                        title:'Morph · ' + folderInfo.path,
                                        onCheck:function () {
                                            var added = toggleItem(folderInfo.id, self.data);
                                            try { Lampa.Noty.show(added ? 'Добавлено: ' + folderInfo.path : 'Удалено: ' + folderInfo.path); } catch (e) {}
                                        }
                                    });
                                })(folders[i]);
                            }
                            return newItems.concat(oldItems);
                        };
                    }
                } catch (e) {}
                return runtime.cardMenuOriginal.apply(this, arguments);
            };
            runtime.cardMenuPatched = true;
            log('card collections menu patched');
        } catch (e2) {
            log('card menu patch unavailable');
        }
    }

    function addCollectionsMainMenu() {
        if (runtime.menuButton) return;
        var svg = '<svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 10C5 8.89543 5.89543 8 7 8H15L18 11H29C30.1046 11 31 11.8954 31 13V27C31 28.1046 30.1046 29 29 29H7C5.89543 29 5 28.1046 5 27V10Z" stroke="currentColor" stroke-width="2.4"/><path d="M12 18H24M18 14V22" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
        try {
            if (Lampa.Menu && Lampa.Menu.addButton) {
                runtime.menuButton = Lampa.Menu.addButton(svg, Lampa.Lang && Lampa.Lang.translate ? Lampa.Lang.translate('m4_collections') : 'Коллекции', function () { openCollections(null); });
                if (runtime.menuButton && runtime.menuButton.addClass) runtime.menuButton.addClass('m4-collections-menu');
                log('collections main menu added');
            }
        } catch (e) {
            log('main menu API unavailable');
        }
    }

    function observeDom() {
        if (!window.MutationObserver || runtime.observer) return;
        try {
            runtime.observer = new MutationObserver(function () {
                if (runtime.applyTimer) clearTimeout(runtime.applyTimer);
                runtime.applyTimer = setTimeout(function () {
                    runtime.applyTimer = null;
                    if (document.body && yes(get(KEY_ENABLED, true)) && lsGet(KEY_SAFE) !== '1') {
                        if (!document.getElementById(STYLE_ID)) injectStyle();
                    }
                }, 150);
            });
            runtime.observer.observe(document.body, {subtree:true,childList:true});
        } catch (e) {}
    }

    function registerLanguage() {
        try {
            if (Lampa.Lang && Lampa.Lang.add) {
                Lampa.Lang.add({
                    m4_collections:{ru:'Коллекции',en:'Collections',uk:'Колекції',de:'Sammlungen',fr:'Collections',es:'Colecciones'},
                    m4_add_titles:{ru:'Добавить тайтлы',en:'Add titles',uk:'Додати тайтли',de:'Titel hinzufügen',fr:'Ajouter des titres',es:'Añadir títulos'}
                });
            }
        } catch (e) {}
    }

    function markHealthy() {
        lsSet(KEY_BOOT, 'healthy:' + VERSION);
        runtime.started = true;
        log('healthy');
    }

    function retryRegisterSettings() {
        var attempts = 0;
        var timer = setInterval(function () {
            attempts++;

            try {
                if (window.Lampa && Lampa.SettingsApi &&
                    typeof Lampa.SettingsApi.addComponent === 'function' &&
                    typeof Lampa.SettingsApi.addParam === 'function') {
                    registerSettings();
                }
            } catch (e) {}

            if (window.__morph4_settings_430 || attempts > 20) {
                clearInterval(timer);
            }
        }, 500);
    }

    function delayedLoadingPatch() {
        setTimeout(function () {
            try {
                if (lsGet(KEY_SAFE) !== '1' &&
                    yes(get(KEY_ENABLED, true)) &&
                    get('m4_loader', 'native') !== 'native') {
                    patchLoading();
                }
            } catch (e) {
                log('Loading patch skipped: ' + (e && e.message ? e.message : e));
            }
        }, 2500);
    }

    function start() {
        var previous = lsGet(KEY_BOOT) || '';

        /*
          Rescue principle:
          settings registration comes first and is never tied to visual startup.
        */
        try { registerLanguage(); } catch (e0) {}
        try { registerSettings(); } catch (e1) {}
        retryRegisterSettings();

        /*
          Old unfinished boots no longer force persistent Safe Mode.
          We only clean visual residue and continue.
        */
        if (previous.indexOf('booting:') === 0) {
            try { unpatchLoading(); } catch (e2) {}
            try { purgeLegacy(); } catch (e3) {}
            lsRemove(KEY_SAFE);
            lsSet(KEY_BOOT, 'recovered:' + VERSION);
            log('recovered from unfinished boot');
        } else {
            try { purgeLegacy(); } catch (e4) {}
        }

        try { addCollectionsMainMenu(); } catch (e5) { log('collections menu skipped'); }
        try { patchCardCollectionsMenu(); } catch (e6) { log('card collections patch skipped'); }

        if (lsGet(KEY_SAFE) === '1') {
            log('manual safe mode active');
            return;
        }

        if (!yes(get(KEY_ENABLED, true))) {
            log('disabled by setting');
            return;
        }

        try {
            lsSet(KEY_BOOT, 'booting:' + VERSION + ':' + new Date().getTime());

            injectStyle();
            apply();

            /*
              Mark the visual core healthy before optional integrations.
              This prevents one optional hook from making Morph UI disappear.
            */
            setTimeout(markHealthy, 1200);

            try { observeDom(); } catch (e7) { log('observer skipped'); }
            delayedLoadingPatch();

            log('started');
        } catch (e) {
            /*
              Runtime visual failure: remove only visual residue.
              DO NOT persist Safe Mode and DO NOT remove registered settings.
            */
            try { unpatchLoading(); } catch (e8) {}
            try { removeNode(document.getElementById(STYLE_ID)); } catch (e9) {}
            try { removeNode(document.getElementById(FX_ID)); } catch (e10) {}
            try { removeNode(document.getElementById(LOADER_ID)); } catch (e11) {}
            try { clearClasses(); } catch (e12) {}

            lsRemove(KEY_SAFE);
            lsSet(KEY_BOOT, 'visual-error:' + VERSION);

            log('visual startup exception: ' + (e && e.message ? e.message : e));

            try {
                if (Lampa.Noty && Lampa.Noty.show) {
                    Lampa.Noty.show('Morph UI: оформление отключено, настройки сохранены');
                }
            } catch (e13) {}
        }
    }

    ready(start);
})();
