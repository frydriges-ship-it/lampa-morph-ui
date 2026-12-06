/*!
 * Lampa Studio 1.0.0
 * Настройки → Lampa Studio
 * Один файл. Служебные ключи хранятся с префиксом lampa_studio_.
 */
(function () {
    'use strict';

    var app = window.Lampa;
    var id = 'lampa_studio';
    var root = document.documentElement;
    var settings = {};
    var observer;
    var home;
    var banner;
    var focusedCard;
    var queued = false;
    var fullPage;
    var started = false;

    var themes = {
        graphite: ['#12141c', '#212534', '#9d8aff'],
        ocean: ['#0c1824', '#172c3c', '#60def2'],
        sunset: ['#211319', '#352027', '#ff967b'],
        emerald: ['#101d18', '#1d3028', '#79e3ab']
    };
    var layouts = { native: 'Штатная', cinematic: 'Кинозал', compact: 'Компактная' };
    var visibility = { inherit: 'По общим настройкам', show: 'Показать', hide: 'Скрыть' };
    var posterLayouts = { classic: 'Под постером', overlay: 'На постере', clean: 'Только постер' };
    var defaults = {
        enabled: true, palette: 'graphite', background: '', surface: '', accent: '',
        radius: '18', controlRadius: '12', focus: 'lift', motion: '180',
        banner: 'focus', bannerHeight: 'normal', bannerImage: '', bannerTitle: '', bannerText: '',
        posters: 'overlay', year: true, score: true, layout: 'cinematic',
        detailPoster: true, detailScore: true, detailBackdrop: true, tagline: true, reactions: true,
        description: true
    };
    var icons = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M3 9h18m-12 0v11"/></svg>';

    function read(key, fallback) {
        try {
            if (fallback === '' && typeof app.Storage.value === 'function') {
                return app.Storage.value(id + '_' + key, fallback);
            }
            return app.Storage.get(id + '_' + key, fallback);
        } catch (error) {
            return fallback;
        }
    }

    function write(key, value) {
        app.Storage.set(id + '_' + key, value);
    }

    function owns(object, key) {
        return Object.prototype.hasOwnProperty.call(object, key);
    }

    function member(options, value, fallback) {
        return owns(options, value) ? String(value) : fallback;
    }

    function flag(value, fallback) {
        if (value === true || value === 'true') return true;
        if (value === false || value === 'false') return false;
        return fallback;
    }

    function hex(value, fallback) {
        return typeof value === 'string' && /^#(?:[\da-f]{3}|[\da-f]{6})$/i.test(value.trim())
            ? value.trim() : fallback;
    }

    function number(value, min, max, fallback) {
        var result = parseInt(value, 10);
        return isFinite(result) ? Math.min(max, Math.max(min, result)) : Number(fallback);
    }

    function plain(value, limit) {
        return typeof value === 'string' || typeof value === 'number' ? String(value).trim().slice(0, limit) : '';
    }

    function imageUrl(value) {
        var url = plain(value, 2048);
        return /^https:\/\/[^\s<>"']+$/i.test(url) ? url : '';
    }

    function artwork(card, poster) {
        if (!card || card.adult || card.blocked || card.lgbt) return '';
        var path = poster ? card.poster_path : card.backdrop_path;
        var direct = poster ? card.poster || card.img : card.background_image || card.backdrop;
        if (typeof path === 'string' && /^\/[\w./-]+$/.test(path) && app.Api && app.Api.img) {
            try { return imageUrl(app.Api.img(path, poster ? 'w500' : 'w1280')); } catch (error) {}
        }
        return imageUrl(path) || imageUrl(direct) || (poster ? '' : artwork(card, true));
    }

    function node(value) {
        return value && (value.nodeType === 1 ? value : value[0]);
    }

    function element(tag, className, value) {
        var result = document.createElement(tag);
        result.className = className;
        if (value) result.textContent = value;
        return result;
    }

    function toggle(target, className, enabled) {
        if (enabled) target.classList.add(className);
        else target.classList.remove(className);
    }

    function notice(message) {
        if (app.Noty && app.Noty.show) app.Noty.show(message);
    }

    function safe(callback) {
        return function (event) {
            try { callback(event); } catch (error) {
                if (window.console) window.console.warn('[Lampa Studio]', error);
            }
        };
    }

    function updateSettings() {
        Object.keys(defaults).forEach(function (key) {
            var value = read(key, defaults[key]);
            settings[key] = typeof defaults[key] === 'boolean' ? flag(value, defaults[key]) : value;
        });
        var palette = themes[member(themes, settings.palette, defaults.palette)];
        root.style.setProperty('--ls-bg', hex(settings.background, palette[0]));
        root.style.setProperty('--ls-surface', hex(settings.surface, palette[1]));
        var accent = hex(settings.accent, palette[2]);
        root.style.setProperty('--ls-accent', accent);
        var digits = accent.slice(1);
        if (digits.length === 3) digits = digits.replace(/./g, '$&$&');
        var brightness = 0.299 * parseInt(digits.slice(0, 2), 16) +
            0.587 * parseInt(digits.slice(2, 4), 16) + 0.114 * parseInt(digits.slice(4), 16);
        root.style.setProperty('--ls-accent-text', brightness > 145 ? '#101217' : '#ffffff');
        root.style.setProperty('--ls-radius', number(settings.radius, 0, 40, defaults.radius) + 'px');
        root.style.setProperty('--ls-control', number(settings.controlRadius, 0, 28, defaults.controlRadius) + 'px');
        root.style.setProperty('--ls-speed', number(settings.motion, 0, 360, defaults.motion) + 'ms');
        root.style.setProperty('--ls-banner-height', settings.bannerHeight === 'short' ? '9em' :
            settings.bannerHeight === 'tall' ? '17em' : '13em');
        root.setAttribute('data-ls-focus', member(focusStyles, settings.focus, defaults.focus));
        root.setAttribute('data-ls-posters', member(posterLayouts, settings.posters, defaults.posters));
        toggle(root, 'ls-on', settings.enabled);
        toggle(root, 'ls-no-year', !settings.year);
        toggle(root, 'ls-no-score', !settings.score);
        var pages = document.querySelectorAll('[data-ls-layout]');
        for (var index = 0; index < pages.length; index += 1) {
            if (pages[index].lampaStudioPage) decorateFull(pages[index].lampaStudioPage);
        }
        watchHome();
    }

    var focusStyles = { native: 'Штатный', outline: 'Акцентная рамка', glow: 'Свечение', lift: 'Подъём и свечение', shine: 'Световой блик' };

    function steps(values, unit) {
        var options = {};
        values.forEach(function (value) { options[String(value)] = String(value) + unit; });
        return options;
    }

    function option(key, type, title, values, description) {
        var param = { name: id + '_' + key, type: type, default: defaults[key] };
        if (values) param.values = values;
        if (type === 'input') {
            param.values = '';
            param.placeholder = description || '';
        }
        app.SettingsApi.addParam({
            component: id,
            param: param,
            field: { name: title, description: description },
            onRender: type === 'input' ? function (item) { item.attr('data-string', 'true'); } : undefined,
            onChange: safe(updateSettings)
        });
    }

    function registerSettings() {
        app.SettingsApi.addComponent({ component: id, name: 'Lampa Studio', icon: icons });
        option('enabled', 'trigger', 'Включить оформление');
        option('theme', 'title', 'Цвета и эффекты фокуса');
        option('palette', 'select', 'Палитра', { graphite: 'Графит', ocean: 'Океан', sunset: 'Закат', emerald: 'Изумруд' });
        option('background', 'input', 'Цвет фона', null, 'HEX, например #12141C. Пустое поле берёт цвет из палитры.');
        option('surface', 'input', 'Цвет панелей', null, 'HEX, например #212534.');
        option('accent', 'input', 'Цвет акцента', null, 'HEX, например #9D8AFF.');
        option('radius', 'select', 'Скругление карточек и баннера', steps([0, 4, 8, 12, 16, 18, 22, 28, 34, 40], ' px'));
        option('controlRadius', 'select', 'Скругление кнопок', steps([0, 4, 8, 12, 16, 20, 24, 28], ' px'));
        option('focus', 'select', 'Эффект при наведении или фокусе пульта', focusStyles);
        option('motion', 'select', 'Длительность эффекта', steps([0, 90, 180, 260, 360], ' мс'));
        option('home', 'title', 'Главная');
        option('banner', 'select', 'Баннер', { off: 'Выключен', focus: 'По выбранной карточке', fixed: 'Закреплённый фильм или сериал', custom: 'Своя картинка и текст' });
        option('bannerHeight', 'select', 'Высота баннера', { short: 'Низкий', normal: 'Средний', tall: 'Высокий' });
        option('bannerImage', 'input', 'Картинка своего баннера', null, 'Прямой HTTPS-адрес изображения.');
        option('bannerTitle', 'input', 'Заголовок своего баннера');
        option('bannerText', 'input', 'Текст своего баннера');
        option('list', 'title', 'Карточки в каталоге');
        option('posters', 'select', 'Отображение постеров', posterLayouts);
        option('year', 'trigger', 'Показывать год');
        option('score', 'trigger', 'Показывать рейтинг');
        option('details', 'title', 'Страница фильма или сериала');
        option('layout', 'select', 'Макет полной карточки', layouts);
        option('detailPoster', 'trigger', 'Показывать постер');
        option('detailScore', 'trigger', 'Показывать рейтинги');
        option('detailBackdrop', 'trigger', 'Показывать фоновый кадр');
        option('tagline', 'trigger', 'Показывать слоган');
        option('reactions', 'trigger', 'Показывать блок реакций');
        option('description', 'trigger', 'Показывать описание');
        app.SettingsApi.addParam({
            component: id,
            param: { name: id + '_reset', type: 'button' },
            field: { name: 'Вернуть общие настройки по умолчанию', description: 'Настройки отдельных фильмов и закреплённый баннер сохраняются. Открой раздел заново, чтобы обновить значения в меню.' },
            onChange: safe(function () {
                Object.keys(defaults).forEach(function (key) { write(key, defaults[key]); });
                updateSettings();
                notice('Настройки Lampa Studio сброшены');
            })
        });
    }

    function activityElement(active) {
        return active && active.activity && typeof active.activity.render === 'function'
            ? node(active.activity.render(true)) : document.querySelector('.activity--active');
    }

    function activeActivity() {
        return app.Activity && app.Activity.active && app.Activity.active();
    }

    function homeElement() {
        var active = activeActivity();
        return active && active.component === 'main' ? activityElement(active) : null;
    }

    function syncActivity() {
        var active = activeActivity();
        var container = active && active.component === 'full' && activityElement(active);
        var body = container && (container.lampaStudioPage ? container : container.querySelector('[data-ls-layout]'));
        fullPage = body && body.lampaStudioPage;
        watchHome();
    }

    function watchHome() {
        var next = settings.enabled && settings.banner !== 'off' ? homeElement() : null;
        if (next !== home) {
            if (observer) observer.disconnect();
            if (banner && banner.box.parentNode) banner.box.parentNode.removeChild(banner.box);
            banner = null;
            focusedCard = null;
            home = next;
            if (home && window.MutationObserver) {
                if (!observer) observer = new MutationObserver(scheduleBanner);
                observer.observe(home, { childList: true, subtree: true });
            }
        }
        scheduleBanner();
    }

    function scheduleBanner() {
        if (!home || queued) return;
        queued = true;
        window.setTimeout(safe(function () {
            queued = false;
            if (home) renderBanner();
        }), 45);
    }

    function cardData(card) {
        if (!card) return null;
        var data = card.card_data;
        if (!data && window.jQuery) data = window.jQuery(card).data('card');
        if (data && data.id && !data.adult && !data.blocked && !data.lgbt && !data.profile_path && (data.title || data.name)) return data;
        return null;
    }

    function focusBanner(event) {
        if (!home || settings.banner !== 'focus') return;
        var target = node(event.target);
        while (target && target !== home && !target.classList.contains('card')) target = target.parentElement;
        if (target && target !== home && home.contains(target) && cardData(target)) {
            focusedCard = target;
            scheduleBanner();
        }
    }

    function firstCard(row) {
        var cards = row.querySelectorAll('.card');
        for (var index = 0; index < cards.length; index += 1) {
            if (cardData(cards[index])) return cardData(cards[index]);
        }
        return null;
    }

    function renderBanner() {
        var row = home.querySelector('.items-line');
        if (!row) return;
        var content;
        if (settings.banner === 'custom') {
            content = {
                title: plain(settings.bannerTitle, 100),
                text: plain(settings.bannerText, 230),
                image: imageUrl(settings.bannerImage),
                meta: ''
            };
        } else {
            var card = settings.banner === 'fixed' ? read('pinned', null) :
                cardData(focusedCard && home.contains(focusedCard) ? focusedCard : home.querySelector('.card.focus')) || firstCard(row);
            card = card || {};
            var year = plain(card.release_date || card.first_air_date || card.release_year, 10).slice(0, 4);
            var rating = Number(card.vote_average);
            var labels = [];
            if (/^[1-9]\d{3}$/.test(year)) labels.push(year);
            if (rating > 0 && rating <= 10) labels.push('★ ' + rating.toFixed(1));
            content = {
                title: plain(card.title || card.name, 100),
                text: plain(card.overview, 230),
                image: artwork(card),
                meta: labels.join('  ·  ')
            };
        }
        if (!content.title && !content.image && !content.text) {
            if (banner && banner.box.parentNode) banner.box.parentNode.removeChild(banner.box);
            return;
        }
        if (!banner) {
            var box = element('section', 'ls-banner');
            var image = element('img', 'ls-banner__image');
            image.alt = '';
            var copy = element('div', 'ls-banner__copy');
            banner = {
                box: box, image: image, title: element('div', 'ls-banner__title'),
                meta: element('div', 'ls-banner__meta'), text: element('div', 'ls-banner__text')
            };
            image.addEventListener('load', function () { image.classList.add('ls-loaded'); });
            image.addEventListener('error', function () { image.classList.remove('ls-loaded'); });
            box.appendChild(image);
            box.appendChild(copy);
            copy.appendChild(banner.title);
            copy.appendChild(banner.meta);
            copy.appendChild(banner.text);
        }
        if (banner.box.parentNode !== row) row.insertBefore(banner.box, row.firstChild);
        if (banner.source !== content.image) {
            banner.source = content.image;
            banner.image.classList.remove('ls-loaded');
            if (content.image) banner.image.src = content.image;
            else banner.image.removeAttribute('src');
        }
        ['title', 'meta', 'text'].forEach(function (key) {
            if (banner[key].textContent !== content[key]) banner[key].textContent = content[key];
        });
    }

    function mediaKey(movie, object) {
        var movieId = plain(movie.id, 80);
        if (!movieId) return '';
        var kind = object && object.method || (movie.name && !movie.title ? 'tv' : 'movie');
        return [plain(movie.source || (object && object.source) || 'tmdb', 40), kind, movieId].join('|');
    }

    function decorateFull(page) {
        var stored = page.key ? read('film_' + page.key, {}) : {};
        if (!stored || typeof stored !== 'object') stored = {};
        var layout = member(layouts, stored.layout, member(layouts, settings.layout, defaults.layout));
        page.body.setAttribute('data-ls-layout', layout);
        ['Poster', 'Score', 'Backdrop', 'Tagline', 'Reactions', 'Description'].forEach(function (part) {
            var key = part.toLowerCase();
            var globalKey = /^(Poster|Score|Backdrop)$/.test(part) ? 'detail' + part : key;
            var hidden = stored[key] === 'hide' || (stored[key] !== 'show' && !settings[globalKey]);
            toggle(page.body, 'ls-detail-no-' + key, hidden);
            if (part === 'Description') {
                var description = page.body.querySelector('.full-descr__text');
                if (description && description.classList.contains('selector')) description.setAttribute('data-ls-description-selector', '');
                if (description && description.hasAttribute('data-ls-description-selector')) {
                    toggle(description, 'selector', !settings.enabled || !hidden);
                }
            }
        });
    }

    function saveFilm(key, part, value) {
        var stored = read('film_' + key, {});
        if (!stored || typeof stored !== 'object') stored = {};
        if (value === 'inherit') delete stored[part];
        else stored[part] = value;
        write('film_' + key, stored);
        if (fullPage && fullPage.key === key) decorateFull(fullPage);
    }

    function showEditor(page) {
        var controller = app.Controller;
        function back() { controller.toggle('content'); }
        var entries = [
            ['layout', 'Макет', Object.assign ? Object.assign({ inherit: 'Общий макет' }, layouts) :
                { inherit: 'Общий макет', native: layouts.native, cinematic: layouts.cinematic, compact: layouts.compact }],
            ['poster', 'Постер'], ['score', 'Рейтинги'], ['backdrop', 'Фоновый кадр'],
            ['tagline', 'Слоган'], ['reactions', 'Блок реакций'], ['description', 'Описание']
        ];
        var items = entries.map(function (entry) {
            return { title: entry[1], onSelect: function () {
                var values = entry[2] || visibility;
                var stored = read('film_' + page.key, {}) || {};
                app.Select.show({
                    title: entry[1],
                    items: Object.keys(values).map(function (value) {
                        return { title: values[value], value: value, selected: member(values, stored[entry[0]], 'inherit') === value };
                    }),
                    onBack: back,
                    onSelect: function (item) {
                        saveFilm(page.key, entry[0], item.value);
                        back();
                        notice('Оформление карточки сохранено');
                    }
                });
            } };
        });
        if (!page.movie.adult && !page.movie.blocked && !page.movie.lgbt) items.push({ title: 'Закрепить в баннере на главной', onSelect: function () {
            back();
            var movie = page.movie;
            var pin = {};
            ['id', 'title', 'name', 'overview', 'release_date', 'first_air_date', 'poster_path',
                'backdrop_path', 'poster', 'background_image', 'vote_average'].forEach(function (key) {
                if (movie[key] !== undefined) pin[key] = movie[key];
            });
            write('pinned', pin);
            write('banner', 'fixed');
            updateSettings();
            notice('Карточка закреплена на главной');
        } });
        items.push({ title: 'Сбросить оформление этой карточки', onSelect: function () {
            write('film_' + page.key, {});
            decorateFull(page);
            back();
            notice('Восстановлены общие настройки карточки');
        } });
        app.Select.show({ title: 'Оформление карточки', items: items, onBack: back });
    }

    function fullEvent(event) {
        if (event.type === 'complite' || event.type === 'complete') {
            var body = node(event.body);
            var movie = event.data && event.data.movie;
            if (!body || !movie) return;
            fullPage = { body: body, movie: movie, key: mediaKey(movie, event.object) };
            body.lampaStudioPage = fullPage;
            decorateFull(fullPage);
        }
        if (event.type === 'options') syncActivity();
        if (event.type === 'options' && settings.enabled && fullPage && fullPage.key && Array.isArray(event.options) &&
                app.Select && app.Controller) {
            var page = fullPage;
            event.options.push({ title: 'Lampa Studio · Оформление карточки', onSelect: function () {
                app.Controller.toggle('content');
                showEditor(page);
            } });
        }
    }

    function start() {
        if (started || !app.SettingsApi || !app.Storage || !app.Listener) return;
        started = true;
        installStyle();
        registerSettings();
        app.Listener.follow('activity', safe(function (event) {
            if (event.type === 'start' || event.type === 'destroy') {
                window.setTimeout(safe(syncActivity), 0);
            }
        }));
        app.Listener.follow('full', safe(fullEvent));
        document.addEventListener('hover:focus', focusBanner, true);
        document.addEventListener('mouseover', focusBanner, true);
        document.addEventListener('focusin', focusBanner, true);
        if (window.jQuery) window.jQuery(document).on('hover:focus.' + id, focusBanner);
        updateSettings();
    }

    function installStyle() {
        var style = element('style', '');
        style.id = id + '_style';
        style.textContent = [
            'html.ls-on,html.ls-on body{background-color:var(--ls-bg)!important}',
            '.ls-on .settings__content,.ls-on .selectbox__content,.ls-on .menu__list{background-color:var(--ls-surface)}',
            '.ls-on .card__img,.ls-on .card__filter,.ls-on .card__view,.ls-on .full-start-new__poster,.ls-on .full-start-new__img,.ls-on .full-start__img{border-radius:var(--ls-radius)}',
            '.ls-on .full-start__button,.ls-on .simple-button,.ls-on .settings-param,.ls-on .selectbox-item,.ls-on .menu__item{border-radius:var(--ls-control)}',
            '.ls-on .menu__item.focus,.ls-on .settings-param.focus,.ls-on .selectbox-item.focus,.ls-on .full-start__button.focus,.ls-on .simple-button.focus,.ls-on .head .selector.focus{background-color:var(--ls-accent);color:var(--ls-accent-text)}',
            '.ls-on .card .card__view::after{border-radius:calc(var(--ls-radius) + 6px)}',
            '.ls-on:not([data-ls-focus="native"]) .card .card__view{transition:transform var(--ls-speed) ease,box-shadow var(--ls-speed) ease}',
            '.ls-on:not([data-ls-focus="native"]) .card.focus .card__view::after,.ls-on:not([data-ls-focus="native"]) .card.hover .card__view::after,.ls-on:not([data-ls-focus="native"]) .card:hover .card__view::after{content:"";position:absolute;inset:auto;top:0;left:0;right:0;bottom:0;z-index:3;border:2px solid var(--ls-accent);border-radius:var(--ls-radius);pointer-events:none}',
            '.ls-on[data-ls-focus="glow"] .card.focus .card__view,.ls-on[data-ls-focus="glow"] .card:hover .card__view,.ls-on[data-ls-focus="lift"] .card.focus .card__view,.ls-on[data-ls-focus="lift"] .card:hover .card__view{box-shadow:0 0 14px var(--ls-accent)}',
            '.ls-on[data-ls-focus="lift"] .card.focus .card__view,.ls-on[data-ls-focus="lift"] .card:hover .card__view{transform:translateY(-3px) scale(1.025)}',
            '.ls-on[data-ls-focus="shine"] .card.focus .card__view::after,.ls-on[data-ls-focus="shine"] .card:hover .card__view::after{background:linear-gradient(115deg,transparent 28%,rgba(255,255,255,.26) 49%,transparent 68%) no-repeat;background-size:250% 100%;background-position:100% 0;animation:ls-shine var(--ls-speed) ease-out both}',
            '@keyframes ls-shine{from{background-position:0 0}to{background-position:100% 0}}',
            '.ls-on.ls-no-year .card .card__age,.ls-on.ls-no-score .card .card__vote{display:none!important}',
            '.ls-on[data-ls-posters="clean"] .card>.card__title,.ls-on[data-ls-posters="clean"] .card>.card__age,.ls-on[data-ls-posters="clean"] .card .card__vote{display:none!important}',
            '.ls-on[data-ls-posters="overlay"] .card:not(.card--collection):not(.card--promo)>.card__title{position:relative;margin:-4.3em 0 .45em;padding:1.05em .55em 0;height:2.4em;z-index:2;background:linear-gradient(transparent,rgba(8,10,16,.95));color:#fff;-webkit-line-clamp:2;border-radius:0 0 var(--ls-radius) var(--ls-radius);pointer-events:none}',
            '.ls-on[data-ls-posters="overlay"] .card:not(.card--collection):not(.card--promo)>.card__age{padding:0 .55em;opacity:.72;margin-top:0}',
            '.ls-on .ls-banner{margin:.5em 1.5em 1.3em;background:linear-gradient(112deg,var(--ls-surface),var(--ls-bg));border-radius:var(--ls-radius);height:var(--ls-banner-height);overflow:hidden;position:relative;color:#fff;box-sizing:border-box}',
            '.ls-banner__image{position:absolute;right:0;top:0;width:74%;height:100%;object-fit:cover;opacity:0;transition:opacity var(--ls-speed) ease}',
            '.ls-banner__image.ls-loaded{opacity:1}',
            '.ls-banner:after{content:"";position:absolute;top:0;right:0;bottom:0;left:0;background:linear-gradient(90deg,rgba(9,11,18,.96) 0%,rgba(9,11,18,.8) 30%,rgba(9,11,18,.13) 78%),linear-gradient(0deg,rgba(9,11,18,.38),transparent 50%);pointer-events:none}',
            '.ls-banner__copy{position:relative;z-index:1;display:flex;flex-direction:column;justify-content:center;height:100%;padding:0 1.4em;max-width:65%;box-sizing:border-box}',
            '.ls-banner__title{font-size:2em;line-height:1.04;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
            '.ls-banner__meta{color:var(--ls-accent);font-weight:600;margin:.55em 0}',
            '.ls-banner__text{font-size:.95em;line-height:1.27;max-height:2.55em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
            '.ls-banner__meta:empty,.ls-banner__text:empty,.ls-banner__title:empty{display:none}',
            '.ls-on [data-ls-layout="cinematic"] .full-start-new,.ls-on [data-ls-layout="cinematic"] .full-start{background:linear-gradient(115deg,rgba(10,12,19,.93),rgba(10,12,19,.46));border-radius:var(--ls-radius);margin:1em;padding:1.5em;box-sizing:border-box}',
            '.ls-on [data-ls-layout="cinematic"] .full-start-new__title,.ls-on [data-ls-layout="cinematic"] .full-start__title{font-weight:800;letter-spacing:-.02em}',
            '.ls-on [data-ls-layout="cinematic"] .button--play,.ls-on [data-ls-layout="compact"] .button--play{background:var(--ls-accent);color:var(--ls-accent-text)}',
            '.ls-on [data-ls-layout] .button--play.focus{box-shadow:inset 0 0 0 2px var(--ls-accent-text)}',
            '.ls-on [data-ls-layout="compact"] .full-start-new,.ls-on [data-ls-layout="compact"] .full-start{padding:1em;margin:.6em 1em;background:var(--ls-surface);border-radius:var(--ls-radius)}',
            '.ls-on [data-ls-layout="compact"]:not(.ls-detail-no-poster) .full-start-new__left{width:12em;max-width:30%;flex:0 0 12em}',
            '.ls-on [data-ls-layout="compact"] .full-start-new__poster{max-width:100%}',
            '.ls-on .ls-detail-no-poster .full-start-new__left,.ls-on .ls-detail-no-poster .full-start__poster,.ls-on .ls-detail-no-poster .full--poster{display:none!important}',
            '.ls-on .ls-detail-no-poster .full-start-new__right{width:auto;flex:1;margin:0}',
            '.ls-on .ls-detail-no-score .full-start__rate,.ls-on .ls-detail-no-score .full-start-new__rate,.ls-on .ls-detail-no-backdrop .full-start__background,.ls-on .ls-detail-no-tagline .full--tagline,.ls-on .ls-detail-no-tagline .full-start-new__tagline,.ls-on .ls-detail-no-reactions .full-start-new__reactions,.ls-on .ls-detail-no-description .full-descr__text{display:none!important}',
            '@media(max-width:680px){.ls-on [data-ls-layout="compact"] .full-start-new__right{margin:0;padding:.8em 0;background:none}.ls-on [data-ls-layout="compact"]:not(.ls-detail-no-poster) .full-start-new__left{margin:0}.ls-banner__copy{max-width:82%}.ls-banner__title{font-size:1.55em}.ls-banner__image{width:86%}}',
            '@media(prefers-reduced-motion:reduce){.ls-on .card .card__view,.ls-banner__image{transition:none!important}.ls-on .card .card__view::after{animation:none!important}}'
        ].join('\n');
        (document.head || root).appendChild(style);
    }

    if (!app || window[id]) return;
    window[id] = { version: '1.0.0' };
    if (window.appready) safe(start)();
    else if (app.Listener) app.Listener.follow('app', safe(function (event) {
        if (event.type === 'ready') start();
    }));
}());
