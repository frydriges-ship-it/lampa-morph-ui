/* Lampa. Morph UI v4.0.0 CLEAN CORE */
(function () {
    'use strict';

    var VERSION = '4.0.0-clean-core';
    var STYLE_ID = 'morph4-style';
    var FX_ID = 'morph4-fx';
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
        searchTarget: null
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
            'morph4-style', 'morph4-fx'
        ];
        var i;
        for (i = 0; i < ids.length; i++) removeNode(document.getElementById(ids[i]));
        if (document.body) {
            removeClassesByPrefix(document.body, 'morph-');
            removeClassesByPrefix(document.body, 'm4-');
        }
    }

    function ready(callback) {
        if (window.Lampa && Lampa.Storage) {
            callback();
            return;
        }
        var attempts = 0;
        var timer = setInterval(function () {
            attempts++;
            if (window.Lampa && Lampa.Storage) {
                clearInterval(timer);
                callback();
            } else if (attempts > 120) {
                clearInterval(timer);
                log('Lampa API timeout');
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
            'background:var(--m4-bg)!important;',
            'color:var(--m4-text)!important;',
            'font-family:var(--m4-font)!important;',
            '}',

            'body.m4-ui #app,body.m4-ui .app{',
            'background:transparent!important;',
            'color:var(--m4-text)!important;',
            'font-family:var(--m4-font)!important;',
            '}',

            'body.m4-ui *{font-family:var(--m4-font)!important;}',
            'body.m4-ui .activity,body.m4-ui .activity__body{background:transparent!important;}',
            'body.m4-ui .head{background:rgba(var(--m4-panel-rgb),var(--m4-alpha))!important;border-bottom:1px solid rgba(255,255,255,.06);}',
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
            'body.m4-font-system{--m4-font:system-ui,-apple-system,"Segoe UI",Arial,sans-serif;}',
            'body.m4-font-noto{--m4-font:"Noto Sans","Noto Sans CJK SC","Noto Sans Arabic","Segoe UI",Arial,sans-serif;}',
            'body.m4-font-arial{--m4-font:Arial,"Arial Unicode MS","Segoe UI",sans-serif;}',
            'body.m4-font-tahoma{--m4-font:Tahoma,"Segoe UI",Arial,sans-serif;}',
            'body.m4-font-verdana{--m4-font:Verdana,"Segoe UI",Arial,sans-serif;}',
            'body.m4-font-trebuchet{--m4-font:"Trebuchet MS","Segoe UI",Arial,sans-serif;}',
            'body.m4-font-serif{--m4-font:Georgia,"Times New Roman",serif;}',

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

            '/* CARDS */',
            'body.m4-ui .card__view{',
            'position:relative;',
            'overflow:hidden!important;',
            'border-radius:var(--m4-radius)!important;',
            '-webkit-border-radius:var(--m4-radius)!important;',
            'border:var(--m4-border-w) solid var(--m4-border)!important;',
            'box-shadow:0 0 var(--m4-glow-size) rgba(var(--m4-accent-rgb),var(--m4-glow-alpha));',
            'transition:transform .17s ease,border-color .17s ease,box-shadow .17s ease!important;',
            '}',

            'body.m4-ui .card__img,body.m4-ui .card__poster,body.m4-ui .card__preview,',
            'body.m4-ui .card__img img,body.m4-ui .card__view img,body.m4-ui .card__poster img,body.m4-ui .card__preview img,',
            'body.m4-ui .card__view>div,body.m4-ui .card__img>div{',
            'border-radius:var(--m4-radius)!important;',
            '-webkit-border-radius:var(--m4-radius)!important;',
            '}',

            'body.m4-ui .card.focus .card__view,body.m4-ui .card.selector.focus .card__view{',
            'transform:scale(1.055);',
            'box-shadow:0 0 1.35em rgba(var(--m4-accent-rgb),.36),0 .8em 2.2em rgba(0,0,0,.38);',
            '}',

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

            '/* CARD GLOW */',
            'body.m4-glow-off{--m4-glow-alpha:0;--m4-glow-size:0em;}',
            'body.m4-glow-low{--m4-glow-alpha:.18;--m4-glow-size:.65em;}',
            'body.m4-glow-medium{--m4-glow-alpha:.32;--m4-glow-size:1.15em;}',
            'body.m4-glow-high{--m4-glow-alpha:.48;--m4-glow-size:1.85em;}',
            'body.m4-glow-low .card.focus .card__view,body.m4-glow-low .card.selector.focus .card__view{box-shadow:0 0 1em rgba(var(--m4-accent-rgb),.30),0 .8em 2.2em rgba(0,0,0,.38)!important;}',
            'body.m4-glow-medium .card.focus .card__view,body.m4-glow-medium .card.selector.focus .card__view{box-shadow:0 0 1.7em rgba(var(--m4-accent-rgb),.46),0 .9em 2.5em rgba(0,0,0,.42)!important;}',
            'body.m4-glow-high .card.focus .card__view,body.m4-glow-high .card.selector.focus .card__view{box-shadow:0 0 2.5em rgba(var(--m4-accent-rgb),.62),0 1em 2.8em rgba(0,0,0,.46)!important;}',

            '/* MENU BASE */',
            'body.m4-ui .menu{',
            'background:rgba(var(--m4-panel-rgb),var(--m4-menu-alpha))!important;',
            'border:1px solid rgba(255,255,255,.08)!important;',
            'transition:background .16s ease,transform .16s ease,opacity .16s ease!important;',
            '}',
            'body.m4-menuopacity-100{--m4-menu-alpha:1;}',
            'body.m4-menuopacity-90{--m4-menu-alpha:.90;}',
            'body.m4-menuopacity-80{--m4-menu-alpha:.80;}',
            'body.m4-menuopacity-70{--m4-menu-alpha:.70;}',

            'body.m4-menustyle-classic .menu{border-radius:0!important;box-shadow:none!important;}',
            'body.m4-menustyle-panel .menu{margin:.55em!important;border-radius:1em!important;box-shadow:0 1em 3em rgba(0,0,0,.28)!important;}',
            'body.m4-menustyle-glass .menu{margin:.6em!important;border-radius:1.25em!important;background:rgba(var(--m4-panel-rgb),.72)!important;box-shadow:0 1em 3.4em rgba(0,0,0,.26)!important;}',
            'body.m4-menustyle-minimal .menu{background:rgba(var(--m4-panel-rgb),.40)!important;border-color:transparent!important;box-shadow:none!important;}',
            'body.m4-menustyle-rail .menu{margin:.8em .2em!important;border-radius:1.3em!important;}',
            'body.m4-menustyle-rail .menu__text{opacity:.35;}',
            'body.m4-menustyle-rail .menu__item.focus .menu__text{opacity:1;}',

            '/* MENU HIGHLIGHT */',
            'body.m4-ui .menu__item{transition:background .14s ease,box-shadow .14s ease,transform .14s ease!important;}',
            'body.m4-menuhi-block .menu__item.focus,body.m4-menuhi-block .menu__item.selector.focus{background:rgba(var(--m4-accent-rgb),.16)!important;border-radius:.55em!important;}',
            'body.m4-menuhi-line .menu__item.focus,body.m4-menuhi-line .menu__item.selector.focus{background:rgba(255,255,255,.05)!important;box-shadow:inset .20em 0 0 var(--m4-accent)!important;}',
            'body.m4-menuhi-glow .menu__item.focus,body.m4-menuhi-glow .menu__item.selector.focus{background:rgba(var(--m4-accent-rgb),.11)!important;box-shadow:0 0 1.1em rgba(var(--m4-accent-rgb),.34),inset 0 0 0 1px rgba(var(--m4-accent-rgb),.44)!important;border-radius:.65em!important;}',
            'body.m4-menuhi-scale .menu__item.focus,body.m4-menuhi-scale .menu__item.selector.focus{background:rgba(255,255,255,.07)!important;transform:scale(1.045) translateX(.10em);border-radius:.55em!important;}',
            'body.m4-menuhi-outline .menu__item.focus,body.m4-menuhi-outline .menu__item.selector.focus{background:transparent!important;box-shadow:inset 0 0 0 2px var(--m4-accent)!important;border-radius:.55em!important;}',

            '/* MENU WIDTH */',
            'body.m4-menuwidth-compact .menu{max-width:10.5em!important;}',
            'body.m4-menuwidth-normal .menu{max-width:14em!important;}',
            'body.m4-menuwidth-wide .menu{max-width:18em!important;}',

            '/* FX BACKGROUND */',
            '#morph4-fx{position:fixed;left:0;top:0;right:0;bottom:0;overflow:hidden;pointer-events:none;z-index:0;background:var(--m4-bg);}',
            'body.m4-ui #app,body.m4-ui .app{position:relative;z-index:1;}',
            '#morph4-fx .m4-orb{position:absolute;border-radius:50%;background:rgba(var(--m4-accent-rgb),.18);filter:blur(10px);-webkit-filter:blur(10px);}',
            '#morph4-fx .m4-dot{position:absolute;width:.36em;height:.36em;border-radius:50%;background:rgba(var(--m4-accent-rgb),.42);box-shadow:0 0 1em rgba(var(--m4-accent-rgb),.45);}',
            '#morph4-fx .m4-wave{position:absolute;border:1px solid rgba(var(--m4-accent-rgb),.18);border-radius:50%;}',
            '#morph4-fx .m4-aurora{position:absolute;border-radius:50%;filter:blur(52px);-webkit-filter:blur(52px);background:rgba(var(--m4-accent-rgb),.16);}',

            'body.m4-fx-bokeh #morph4-fx .m4-orb{animation:m4Bokeh 10s ease-in-out infinite alternate;}',
            'body.m4-fx-particles #morph4-fx .m4-dot{animation:m4Float 8s linear infinite;}',
            'body.m4-fx-waves #morph4-fx .m4-wave{animation:m4Wave 8s ease-out infinite;}',
            'body.m4-fx-aurora #morph4-fx .m4-aurora{animation:m4Aurora 10s ease-in-out infinite alternate;}',

            '@keyframes m4Bokeh{0%{transform:translate3d(-1.2em,1em,0) scale(.92);opacity:.36;}100%{transform:translate3d(2em,-1.2em,0) scale(1.16);opacity:.82;}}',
            '@keyframes m4Float{0%{transform:translateY(7vh) translateX(0);opacity:0;}12%{opacity:.7;}88%{opacity:.45;}100%{transform:translateY(-105vh) translateX(4em);opacity:0;}}',
            '@keyframes m4Wave{0%{transform:scale(.35);opacity:.48;}100%{transform:scale(2.8);opacity:0;}}',
            '@keyframes m4Aurora{0%{transform:translate3d(-3em,2em,0) scale(.9);}100%{transform:translate3d(5em,-3em,0) scale(1.2);}}',

            '/* LOADER REPLACEMENTS */',
            'body.m4-loader-dots .loader,body.m4-loader-dots .activity__loader,body.m4-loader-dots .card__loader,',
            'body.m4-loader-pulse .loader,body.m4-loader-pulse .activity__loader,body.m4-loader-pulse .card__loader,',
            'body.m4-loader-orbit .loader,body.m4-loader-orbit .activity__loader,body.m4-loader-orbit .card__loader,',
            'body.m4-loader-bars .loader,body.m4-loader-bars .activity__loader,body.m4-loader-bars .card__loader,',
            'body.m4-loader-shimmer .loader,body.m4-loader-shimmer .activity__loader,body.m4-loader-shimmer .card__loader{',
            'position:relative!important;background-image:none!important;min-width:2.6em;min-height:2.6em;',
            '}',
            'body.m4-ui[class*="m4-loader-"] .loader>img,body.m4-ui[class*="m4-loader-"] .activity__loader>img,body.m4-ui[class*="m4-loader-"] .card__loader>img{opacity:0!important;}',

            'body.m4-loader-dots .loader:after,body.m4-loader-dots .activity__loader:after,body.m4-loader-dots .card__loader:after{content:"";position:absolute;left:50%;top:50%;width:.42em;height:.42em;margin:-.21em;border-radius:50%;background:var(--m4-accent);box-shadow:-.9em 0 0 rgba(var(--m4-accent-rgb),.25),.9em 0 0 rgba(var(--m4-accent-rgb),.65);animation:m4Dots .75s ease-in-out infinite alternate;}',
            '@keyframes m4Dots{0%{transform:scale(.75);opacity:.45;}100%{transform:scale(1.25);opacity:1;}}',

            'body.m4-loader-pulse .loader:after,body.m4-loader-pulse .activity__loader:after,body.m4-loader-pulse .card__loader:after{content:"";position:absolute;left:50%;top:50%;width:1.55em;height:1.55em;margin:-.78em;border-radius:50%;background:rgba(var(--m4-accent-rgb),.22);box-shadow:0 0 0 .16em rgba(var(--m4-accent-rgb),.38);animation:m4Pulse .9s ease-in-out infinite;}',
            '@keyframes m4Pulse{0%,100%{transform:scale(.68);opacity:.38;}50%{transform:scale(1.08);opacity:1;}}',

            'body.m4-loader-orbit .loader:after,body.m4-loader-orbit .activity__loader:after,body.m4-loader-orbit .card__loader:after{content:"";position:absolute;left:50%;top:50%;width:1.7em;height:1.7em;margin:-.85em;border-radius:50%;border:.16em solid rgba(var(--m4-accent-rgb),.18);border-top-color:var(--m4-accent);animation:m4Orbit .72s linear infinite;}',
            '@keyframes m4Orbit{to{transform:rotate(360deg);}}',

            'body.m4-loader-bars .loader:after,body.m4-loader-bars .activity__loader:after,body.m4-loader-bars .card__loader:after{content:"";position:absolute;left:50%;top:50%;width:.26em;height:1.35em;margin:-.68em -.13em;background:var(--m4-accent);box-shadow:-.55em 0 0 rgba(var(--m4-accent-rgb),.38),.55em 0 0 rgba(var(--m4-accent-rgb),.62);animation:m4Bars .7s ease-in-out infinite alternate;}',
            '@keyframes m4Bars{0%{transform:scaleY(.45);}100%{transform:scaleY(1.08);}}',

            'body.m4-loader-shimmer .loader:after,body.m4-loader-shimmer .activity__loader:after,body.m4-loader-shimmer .card__loader:after{content:"";position:absolute;left:10%;top:35%;width:80%;height:30%;border-radius:.35em;background:linear-gradient(90deg,rgba(var(--m4-accent-rgb),.08),rgba(var(--m4-accent-rgb),.55),rgba(var(--m4-accent-rgb),.08));background-size:200% 100%;animation:m4Shimmer .95s linear infinite;}',
            '@keyframes m4Shimmer{0%{background-position:200% 0;}100%{background-position:-200% 0;}}',

            '/* COLLECTIONS SELECT UI */',
            'body.m4-ui .m4-collection-count{float:right;color:var(--m4-muted);font-size:.82em;}',

            '/* LOW MOTION */',
            'body.m4-reduce-motion *,body.m4-reduce-motion *:before,body.m4-reduce-motion *:after{animation-duration:.001ms!important;transition-duration:.001ms!important;}',

            '@media (max-height:760px){body.m4-ui .menu{font-size:.94em;}body.m4-ui .card__title{font-size:.92em!important;}}'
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
    }

    function apply() {
        if (!document.body) return;
        clearBodyClasses();

        if (!yes(get(KEY_ENABLED, true)) || lsGet(KEY_SAFE) === '1') return;

        addClass(document.body, 'm4-ui');
        addClass(document.body, 'm4-scheme-' + get('m4_scheme', 'graphite'));
        addClass(document.body, 'm4-alpha-' + get('m4_alpha', '90'));
        addClass(document.body, 'm4-accent-' + get('m4_accent', 'cyan'));
        addClass(document.body, 'm4-font-' + get('m4_font', 'system'));
        addClass(document.body, 'm4-radius-' + get('m4_radius', '12'));
        addClass(document.body, 'm4-borderw-' + get('m4_border_width', '1'));
        addClass(document.body, 'm4-border-' + get('m4_border_color', 'soft'));
        addClass(document.body, 'm4-glow-' + get('m4_glow', 'off'));
        addClass(document.body, 'm4-menustyle-' + get('m4_menu_style', 'panel'));
        addClass(document.body, 'm4-menuhi-' + get('m4_menu_highlight', 'line'));
        addClass(document.body, 'm4-menuopacity-' + get('m4_menu_opacity', '90'));
        addClass(document.body, 'm4-menuwidth-' + get('m4_menu_width', 'normal'));
        addClass(document.body, 'm4-fx-' + get('m4_fx', 'bokeh'));
        addClass(document.body, 'm4-loader-' + get('m4_loader', 'orbit'));

        if (!yes(get('m4_motion', true))) addClass(document.body, 'm4-reduce-motion');

        updateFx();
    }

    function fxNode(className, left, top, size, delay, duration) {
        var node = document.createElement('div');
        node.className = className;
        node.style.left = left + '%';
        node.style.top = top + '%';
        if (size) {
            node.style.width = size + 'em';
            node.style.height = size + 'em';
        }
        if (delay !== null) node.style.animationDelay = delay + 's';
        if (duration) node.style.animationDuration = duration + 's';
        return node;
    }

    function updateFx() {
        removeNode(document.getElementById(FX_ID));
        if (!document.body || lsGet(KEY_SAFE) === '1' || !yes(get(KEY_ENABLED, true))) return;

        var mode = get('m4_fx', 'bokeh');
        if (mode === 'off') return;

        var layer = document.createElement('div');
        layer.id = FX_ID;
        var i, node;

        if (mode === 'bokeh') {
            var bokeh = [
                [7,18,5.8,-1.1,10],[18,72,3.6,-4.0,12],[33,30,7.2,-2.3,13],[47,82,4.2,-6.1,11],
                [59,14,6.4,-3.5,14],[70,61,3.2,-7.0,10],[83,25,5.0,-5.0,12],[92,77,7.5,-2.0,15],
                [12,48,2.8,-8.0,9],[40,57,3.4,-1.8,12],[66,39,4.8,-6.5,13],[88,49,2.7,-3.7,9]
            ];
            for (i = 0; i < bokeh.length; i++) {
                node = fxNode('m4-orb', bokeh[i][0], bokeh[i][1], bokeh[i][2], bokeh[i][3], bokeh[i][4]);
                layer.appendChild(node);
            }
        } else if (mode === 'particles') {
            for (i = 0; i < 18; i++) {
                node = fxNode('m4-dot', 5 + (i * 17) % 91, 100 + (i % 5) * 8, null, -(i * .55), 7 + (i % 6));
                layer.appendChild(node);
            }
        } else if (mode === 'waves') {
            for (i = 0; i < 5; i++) {
                node = fxNode('m4-wave', 48, 48, 8 + i * 2, -(i * 1.55), 8);
                node.style.marginLeft = -(4 + i) + 'em';
                node.style.marginTop = -(4 + i) + 'em';
                layer.appendChild(node);
            }
        } else if (mode === 'aurora') {
            var aurora = [[5,15,22,-2,10],[42,55,30,-5,13],[73,8,25,-7,11]];
            for (i = 0; i < aurora.length; i++) {
                node = fxNode('m4-aurora', aurora[i][0], aurora[i][1], aurora[i][2], aurora[i][3], aurora[i][4]);
                layer.appendChild(node);
            }
        }

        if (document.body.firstChild) document.body.insertBefore(layer, document.body.firstChild);
        else document.body.appendChild(layer);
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
        if (!Lampa.SettingsApi || window.__morph4_settings) return;
        window.__morph4_settings = true;

        var iconCards = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="9" width="17" height="30" rx="4" stroke="currentColor" stroke-width="3"/><rect x="26" y="9" width="17" height="30" rx="4" stroke="currentColor" stroke-width="3"/></svg>';
        var iconUi = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="17" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="24" r="7" stroke="currentColor" stroke-width="3"/></svg>';
        var iconMenu = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 13H39M9 24H33M9 35H26" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
        var iconFont = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 39L21 9H27L40 39M13 29H35" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';
        var iconAnim = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 28C14 12 22 36 28 19C32 8 36 18 39 12" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle cx="10" cy="35" r="3" fill="currentColor"/><circle cx="29" cy="34" r="2" fill="currentColor"/></svg>';
        var iconSystem = '<svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="24" cy="24" r="7" stroke="currentColor" stroke-width="3"/><path d="M24 7V12M24 36V41M7 24H12M36 24H41M12 12L16 16M32 32L36 36M36 12L32 16M16 32L12 36" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

        addComponent('m4_cards', 'Morph UI · Карточки', iconCards);
        addComponent('m4_interface', 'Morph UI · Интерфейс', iconUi);
        addComponent('m4_menu', 'Morph UI · Меню', iconMenu);
        addComponent('m4_fonts', 'Morph UI · Шрифты', iconFont);
        addComponent('m4_animation', 'Morph UI · Анимации', iconAnim);
        addComponent('m4_system', 'Morph UI · Система', iconSystem);

        addParam({component:'m4_cards',param:{name:'m4_radius',type:'select',values:{'0':'0 · квадрат','4':'4','8':'8','12':'12','18':'18','26':'26'},'default':'12'},field:{name:'Закругление карточек',description:'Радиус применяется к контейнеру и внутренним изображениям.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m4_glow',type:'select',values:{off:'Выключено',low:'Слабое',medium:'Среднее',high:'Сильное'},'default':'off'},field:{name:'Свечение карточек',description:'Цвет свечения берётся из акцентного цвета интерфейса.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m4_border_color',type:'select',values:{none:'Без обводки',soft:'Мягкая',accent:'Акцентная',white:'Белая',dark:'Тёмная'},'default':'soft'},field:{name:'Цвет обводки',description:'Отдельно от свечения и фокуса.'},onChange:apply});
        addParam({component:'m4_cards',param:{name:'m4_border_width',type:'select',values:{'0':'0 px','1':'1 px','2':'2 px','3':'3 px','4':'4 px'},'default':'1'},field:{name:'Толщина обводки',description:'Толщина рамки всех карточек.'},onChange:apply});

        addParam({component:'m4_interface',param:{name:'m4_scheme',type:'select',values:{graphite:'Graphite',midnight:'Midnight',oled:'OLED Black',warm:'Warm',glass:'Glass Dark'},'default':'graphite'},field:{name:'Цветовая схема',description:'Базовые фон, панели, текст и системные окна.'},onChange:apply});
        addParam({component:'m4_interface',param:{name:'m4_accent',type:'select',values:{cyan:'Cyan',violet:'Violet',red:'Red',green:'Green',amber:'Amber',pink:'Pink',white:'White'},'default':'cyan'},field:{name:'Акцентный цвет',description:'Используется для свечения, фокуса и декоративных эффектов.'},onChange:apply});
        addParam({component:'m4_interface',param:{name:'m4_alpha',type:'select',values:{'100':'100%','90':'90%','80':'80%','70':'70%','60':'60%'},'default':'90'},field:{name:'Прозрачность интерфейса',description:'Прозрачность панелей, настроек, модальных окон и selectbox.'},onChange:apply});

        addParam({component:'m4_menu',param:{name:'m4_menu_style',type:'select',values:{classic:'Classic',panel:'Panel',glass:'Glass',minimal:'Minimal',rail:'Rail'},'default':'panel'},field:{name:'Вид меню',description:'Геометрия и фон бокового меню.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m4_menu_highlight',type:'select',values:{block:'Block',line:'Line',glow:'Glow',scale:'Scale',outline:'Outline'},'default':'line'},field:{name:'Выделение меню',description:'Как выглядит активный пункт меню.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m4_menu_opacity',type:'select',values:{'100':'100%','90':'90%','80':'80%','70':'70%'},'default':'90'},field:{name:'Прозрачность меню',description:'Отдельная прозрачность боковой панели.'},onChange:apply});
        addParam({component:'m4_menu',param:{name:'m4_menu_width',type:'select',values:{compact:'Компактное',normal:'Обычное',wide:'Широкое'},'default':'normal'},field:{name:'Ширина меню',description:'Подходит для разных размеров ТВ и длинных переводов.'},onChange:apply});

        addParam({component:'m4_fonts',param:{name:'m4_font',type:'select',values:{system:'System UI',noto:'Noto / Unicode fallback',arial:'Arial / Unicode',tahoma:'Tahoma',verdana:'Verdana',trebuchet:'Trebuchet',serif:'Serif'},'default':'system'},field:{name:'Шрифт интерфейса',description:'Стэки подобраны с fallback для кириллицы, латиницы и других письменностей.'},onChange:apply});

        addParam({component:'m4_animation',param:{name:'m4_fx',type:'select',values:{off:'Выключено',bokeh:'Плавающее боке',aurora:'Aurora',particles:'Частицы',waves:'Волны'},'default':'bokeh'},field:{name:'Анимация позади карточек',description:'Фоновая анимация не перехватывает управление.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m4_loader',type:'select',values:{native:'Стандартная LAMPA',dots:'Точки',pulse:'Pulse',orbit:'Orbit',bars:'Bars',shimmer:'Shimmer'},'default':'orbit'},field:{name:'Анимация загрузки',description:'Подменяет визуальный вид стандартных loader-элементов.'},onChange:apply});
        addParam({component:'m4_animation',param:{name:'m4_motion',type:'trigger','default':true},field:{name:'Анимации интерфейса',description:'Можно отключить все дополнительные переходы.'},onChange:apply});

        addParam({component:'m4_system',param:{name:'m4_open_collections',type:'trigger'},field:{name:'Открыть коллекции',description:'Папки, подпапки и сохранённые тайтлы.'},onChange:function(){openCollections(null);}});
        addParam({component:'m4_system',param:{name:'m4_version',type:'trigger'},field:{name:'Проверить версию',description:'Должно показать Morph UI 4.0.0-clean-core.'},onChange:function(){try{Lampa.Noty.show('Morph UI ' + VERSION);}catch(e){}}});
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
        set('m4_scheme', 'graphite');
        set('m4_accent', 'cyan');
        set('m4_alpha', '90');
        set('m4_menu_style', 'panel');
        set('m4_menu_highlight', 'line');
        set('m4_menu_opacity', '90');
        set('m4_menu_width', 'normal');
        set('m4_font', 'system');
        set('m4_fx', 'bokeh');
        set('m4_loader', 'orbit');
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
        purgeLegacy();
        log('safe mode: ' + reason);
        try { if (Lampa.Noty && Lampa.Noty.show) Lampa.Noty.show('Morph UI: Safe Mode'); } catch (e) {}
    }

    function exitSafeMode() {
        lsRemove(KEY_SAFE);
        lsRemove(KEY_BOOT);
        set(KEY_ENABLED, true);
        injectStyle();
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
                        if (get('m4_fx', 'bokeh') !== 'off' && !document.getElementById(FX_ID)) updateFx();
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

    function start() {
        var previous = lsGet(KEY_BOOT) || '';
        purgeLegacy();
        registerLanguage();
        registerSettings();
        addCollectionsMainMenu();
        patchCardCollectionsMenu();

        if (previous.indexOf('booting:4.0.0-clean-core') === 0) {
            lsSet(KEY_SAFE, '1');
            lsSet(KEY_BOOT, 'safe');
            try { Lampa.Noty.show('Morph UI запущен в Safe Mode после незавершённого старта'); } catch (e0) {}
            return;
        }

        if (lsGet(KEY_SAFE) === '1') {
            log('safe mode active');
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
            observeDom();
            setTimeout(markHealthy, 3500);
            log('started');
        } catch (e) {
            lsSet(KEY_SAFE, '1');
            lsSet(KEY_BOOT, 'safe');
            purgeLegacy();
            log('startup exception: ' + (e && e.message ? e.message : e));
            try { Lampa.Noty.show('Morph UI: Safe Mode после ошибки'); } catch (e2) {}
        }
    }

    ready(start);
})();
