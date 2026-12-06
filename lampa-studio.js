/*!
 * Lampa Studio 2.0.0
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
        emerald: ['#101d18', '#1d3028', '#79e3ab'],
        violet: ['#191127', '#2b1d3d', '#d2a4ff'],
        cobalt: ['#10152c', '#192850', '#88aaff'],
        ice: ['#111c23', '#263a44', '#aff1ff'],
        amber: ['#21190e', '#392b17', '#ffc364'],
        rose: ['#21121e', '#382236', '#ffa3dc'],
        cherry: ['#200f16', '#3c1b27', '#ff7493'],
        olive: ['#191b10', '#2b2e1e', '#cddd83'],
        mono: ['#121315', '#25272d', '#e3e7ed']
    };
    var themeNames = { graphite: 'Графит', ocean: 'Океан', sunset: 'Закат', emerald: 'Изумруд',
        violet: 'Аметист', cobalt: 'Кобальт', ice: 'Лёд', amber: 'Янтарь', rose: 'Орхидея',
        cherry: 'Вишня', olive: 'Олива', mono: 'Монохром' };
    var shapes = { radius: 'Свой радиус', square: 'Прямоугольник', soft: 'Мягкий квадрат', pill: 'Капсула' };
    var buttonStyles = { solid: 'Заливка', outline: 'Контур', glass: 'Стекло', minimal: 'Минимализм' };
    var packs = { native: 'Штатные', line: 'Контурные', badge: 'В плашках' };
    var layoutNames = { inherit: 'Общий макет', native: 'Штатная', cinematic: 'Кинозал', compact: 'Компактная' };
    var layouts = { native: 'Штатная', cinematic: 'Кинозал', compact: 'Компактная' };
    var visibility = { inherit: 'По общим настройкам', show: 'Показать', hide: 'Скрыть' };
    var posterLayouts = { classic: 'Под постером', overlay: 'Поверх постера', editorial: 'Подпись на панели', framed: 'Постер в рамке', clean: 'Только постер' };
    var defaults = {
        enabled: true, palette: 'graphite', background: '', surface: '', accent: '',
        radius: '18', controlRadius: '12', focus: 'lift', motion: '180',
        banner: 'focus', bannerHeight: 'normal', bannerImage: '', bannerTitle: '', bannerText: '',
        posters: 'overlay', year: true, score: true, layout: 'cinematic',
        detailPoster: true, detailScore: true, detailBackdrop: true, tagline: true, reactions: true,
        description: true, buttonStyle: 'glass', playShape: 'pill', iconPack: 'line', loader: 'ring',
        focusStrength: '60', panel: 'floating', frame: 'accent', bannerArt: 'both',
        bannerFit: 'cover', bannerPosition: 'center', bannerWidth: 'wide', bannerAlign: 'left',
        bannerTint: '35', bannerSynopsis: true, bannerMeta: true, filmTint: '35', filmTitle: 'auto',
        filmSummary: true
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

    function providerImage(value) {
        var url = plain(value, 2048);
        if (/^\/\/[^\s<>"']+$/i.test(url)) return (location.protocol === 'http:' ? 'http:' : 'https:') + url;
        if (location.protocol === 'http:' && /^http:\/\/[^\s<>"']+$/i.test(url)) return url;
        return imageUrl(url);
    }

    function artwork(card, poster, noFallback) {
        if (!card || card.adult || card.blocked || card.lgbt) return '';
        var path = poster ? card.poster_path : card.backdrop_path;
        var direct = poster ? card.poster || card.img : card.background_image || card.backdrop;
        return tmdbImage(path, poster ? 'w500' : 'w1280') || providerImage(direct) ||
            (poster || noFallback ? '' : artwork(card, true));
    }

    function tmdbImage(path, size) {
        if (typeof path === 'string' && /^\/[\w./-]+$/.test(path) && app.Api && app.Api.img) {
            try {
                var image = app.Api.img(path, size);
                return providerImage(image);
            } catch (error) {}
        }
        return providerImage(path);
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
        var palette = activeColors();
        root.style.setProperty('--ls-bg', palette[0]);
        root.style.setProperty('--ls-surface', palette[1]);
        var accent = palette[2];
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
            settings.bannerHeight === 'hero' ? 'min(28em, 64vh)' : settings.bannerHeight === 'tall' ? '18em' : '13em');
        root.setAttribute('data-ls-focus', member(focusStyles, settings.focus, defaults.focus));
        root.setAttribute('data-ls-posters', member(posterLayouts, settings.posters, defaults.posters));
        ['buttonStyle', 'playShape', 'iconPack', 'loader', 'panel', 'frame', 'bannerArt', 'bannerFit',
            'bannerPosition', 'bannerWidth', 'bannerAlign'].forEach(function (key) {
            root.setAttribute('data-ls-' + key.replace(/([A-Z])/g, '-$1').toLowerCase(), settings[key]);
        });
        var strength = number(settings.focusStrength, 0, 100, 60) / 100;
        root.style.setProperty('--ls-focus-width', (1 + strength * 4) + 'px');
        root.style.setProperty('--ls-focus-glow', (strength * 32) + 'px');
        root.style.setProperty('--ls-lift', (-strength * 10) + 'px');
        root.style.setProperty('--ls-scale', String(1 + strength * 0.075));
        root.style.setProperty('--ls-focus-tint', String(strength * 0.45));
        root.style.setProperty('--ls-pulse-low', String(1 - strength * 0.8));
        toggle(root, 'ls-motion-off', Number(settings.motion) === 0);
        root.style.setProperty('--ls-banner-tint', String(number(settings.bannerTint, 0, 100, 35) / 100));
        root.style.setProperty('--ls-film-tint', String(number(settings.filmTint, 0, 100, 35) / 130));
        toggle(root, 'ls-on', settings.enabled);
        toggle(root, 'ls-no-year', !settings.year);
        toggle(root, 'ls-no-score', !settings.score);
        var pages = document.querySelectorAll('[data-ls-layout]');
        for (var index = 0; index < pages.length; index += 1) {
            if (pages[index].lampaStudioPage) decorateFull(pages[index].lampaStudioPage);
        }
        watchHome();
    }

    var focusStyles = { native: 'Штатный', outline: 'Акцентная рамка', glow: 'Свечение', lift: 'Подъём и свечение', shine: 'Световой блик', double: 'Двойной контур', beam: 'Световая линия снизу',
        pulse: 'Пульс', tint: 'Цветная вуаль', zoom: 'Плавное приближение', none: 'Без эффекта' };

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

    function activeColors() {
        var base = themes[member(themes, settings.palette, defaults.palette)];
        return ['background', 'surface', 'accent'].map(function (key, index) {
            return hex(settings[key], base[index]);
        });
    }

    function action(key, title, handle, description) {
        app.SettingsApi.addParam({
            component: id,
            param: { name: id + '_' + key, type: 'button' },
            field: { name: title, description: description },
            onChange: safe(handle)
        });
    }

    function selectMenu(title, items, handle, back) {
        if (!app.Select || !app.Controller) return;
        var controller = app.Controller;
        var current = controller.enabled && controller.enabled();
        var route = current && current.name && current.name !== 'select' ? current.name : 'settings_component';
        function restore() { controller.toggle(route || 'settings_component'); }
        app.Select.show({
            title: title, items: items, onBack: back || restore,
            onSelect: function (item) { restore(); handle(item); }
        });
    }

    function colorItem(title, colors, value, selected) {
        var icon = colors.map(function (color, index) {
            return '<rect width="8" height="22" x="' + index * 8 + '" y="1" fill="' + hex(color, '#101217') + '"/>';
        }).join('');
        if (colors.length === 1) icon = '<rect width="22" height="22" x="1" y="1" rx="4" fill="' + hex(colors[0], '#101217') + '"/>';
        return {
            title: title, value: value, selected: selected, template: 'selectbox_icon',
            icon: '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">' + icon + '</svg>'
        };
    }

    function setColors(colors) {
        ['background', 'surface', 'accent'].forEach(function (key, index) {
            write(key, colors[index] || '');
        });
        updateSettings();
    }

    function choosePalette() {
        selectMenu('Палитры', Object.keys(themes).map(function (key) {
            return colorItem(themeNames[key], themes[key], key, settings.palette === key);
        }), function (item) {
            write('palette', item.value);
            setColors([]);
            notice('Палитра применена');
        });
    }

    function hsl(hue, saturation, lightness) {
        var spread = saturation * Math.min(lightness, 100 - lightness) / 100;
        return '#' + [0, 8, 4].map(function (offset) {
            var phase = (offset + hue / 30) % 12;
            var channel = Math.round(2.55 * (lightness - spread * Math.max(-1, Math.min(phase - 3, 9 - phase, 1))));
            return ('0' + channel.toString(16)).slice(-2);
        }).join('');
    }

    var colorTargets = { background: 'Фон', surface: 'Панели', accent: 'Акцент' };
    var hueNames = ['Красные', 'Оранжевые', 'Жёлтые', 'Лаймовые', 'Зелёные', 'Мятные',
        'Бирюзовые', 'Голубые', 'Синие', 'Фиолетовые', 'Пурпурные', 'Розовые'];

    function chooseColorTarget() {
        var colors = activeColors();
        selectMenu('Какой цвет изменить?', Object.keys(colorTargets).map(function (key, index) {
            return colorItem(colorTargets[key], [colors[index]], key);
        }), function (item) { chooseHue(item.value); });
    }

    function chooseHue(key) {
        var choices = hueNames.map(function (name, index) {
            return colorItem(name, [hsl(index * 30, 75, 58)], index * 30);
        });
        choices.unshift(colorItem('Нейтральные', ['#b2b7c1'], -1));
        choices.push({ title: 'Взять цвет из текущей темы', value: 'theme' });
        selectMenu(colorTargets[key] + ' · цвет', choices, function (item) {
            if (item.value === 'theme') {
                write(key, '');
                updateSettings();
                return;
            }
            chooseTone(key, item.value);
        }, chooseColorTarget);
    }

    function chooseTone(key, hue) {
        var saturation = hue < 0 ? 0 : 72;
        var choices = [5, 9, 14, 20, 29, 42, 56, 68, 80, 90, 97].map(function (lightness) {
            var swatch = hsl(Math.max(0, hue), saturation, lightness);
            return colorItem('Яркость ' + lightness + '%', [swatch], swatch);
        });
        selectMenu(colorTargets[key] + ' · оттенок', choices, function (item) {
            write(key, item.value);
            updateSettings();
            notice('Цвет применён');
        }, function () { chooseHue(key); });
    }

    function showProfiles() {
        var profiles = read('palettes', {});
        if (!profiles || typeof profiles !== 'object' || Array.isArray(profiles)) profiles = {};
        selectMenu('Мои палитры', [1, 2, 3].map(function (slot) {
            var saved = profiles[slot];
            return Array.isArray(saved) && saved.length === 3 ?
                colorItem('Палитра ' + slot, saved, slot) : { title: 'Пустой слот ' + slot, value: slot };
        }), function (item) {
            var slot = item.value;
            var saved = profiles[slot];
            var choices = [{ title: 'Сохранить текущие цвета', value: 'save' }];
            if (Array.isArray(saved) && saved.length === 3) choices.unshift({ title: 'Применить сохранённые цвета', value: 'apply' });
            selectMenu('Палитра ' + slot, choices, function (choice) {
                if (choice.value === 'apply') {
                    setColors(saved.map(function (color, index) { return hex(color, activeColors()[index]); }));
                    notice('Палитра применена');
                } else {
                    profiles[slot] = activeColors();
                    write('palettes', profiles);
                    notice('Палитра сохранена в слот ' + slot);
                }
            }, showProfiles);
        });
    }

    function renderFilmHero(page, layout, stored) {
        var start = page.body.querySelector('.full-start-new, .full-start');
        var info = start && start.querySelector('.full-start-new__right, .full-start__right');
        if (!info) return;
        var hero = page.hero;
        if (!hero && layout === 'cinematic') {
            var title = info.querySelector('.full-start-new__title, .full-start__title');
            var rates = info.querySelector('.full-start-new__rate-line, .full-start__rate-line');
            var actions = info.querySelector('.full-start-new__buttons, .full-start__buttons');
            hero = {
                art: element('img', 'ls-film-art'), logo: element('img', 'ls-film-logo'),
                meta: element('div', 'ls-film-meta'), synopsis: element('div', 'ls-film-summary')
            };
            hero.art.alt = '';
            start.insertBefore(hero.art, start.firstChild);
            info.insertBefore(hero.logo, title || info.firstChild);
            info.insertBefore(hero.meta, (title && title.nextSibling) || rates || actions);
            info.insertBefore(hero.synopsis, actions);
            page.hero = hero;
            var showLogo = function () { toggle(start, 'ls-has-logo', hero.logo.classList.contains('ls-loaded')); };
            hero.logo.addEventListener('load', function () { window.setTimeout(showLogo, 0); });
            hero.logo.addEventListener('error', function () { toggle(start, 'ls-has-logo', false); });
        }
        page.body.setAttribute('data-ls-film-shape', member(shapes, stored.playShape, settings.playShape));
        page.body.setAttribute('data-ls-film-buttons', member(buttonStyles, stored.buttonStyle, settings.buttonStyle));
        if (!hero) return;
        if (!settings.enabled || layout !== 'cinematic') {
            setImage(hero.art, '');
            setImage(hero.logo, '');
            return;
        }
        var movie = page.movie;
        var logos = movie.images && movie.images.logos;
        var logo = Array.isArray(logos) && logos.length ? logos[0] : null;
        var logoUrl = settings.filmTitle === 'auto' && !movie.adult && !movie.blocked && !movie.lgbt
            ? tmdbImage((logo && logo.file_path) || movie.logo_path || movie.clearlogo, 'w500') : '';
        if (hero.logo.lsSource !== logoUrl) toggle(start, 'ls-has-logo', false);
        hero.logo.alt = plain(movie.title || movie.name, 120);
        setImage(hero.logo, logoUrl);
        var frame = artwork(movie, false, true);
        var poster = artwork(movie, true);
        toggle(start, 'ls-film-art-poster', !frame);
        setImage(hero.art, page.body.classList.contains('ls-detail-no-backdrop') ? '' : frame || poster, poster);
        var genres = Array.isArray(movie.genres) ? movie.genres.slice(0, 3).map(function (genre) {
            return plain(genre && genre.name, 35);
        }).filter(Boolean).join(', ') : '';
        var year = plain(movie.release_date || movie.first_air_date || movie.release_year, 10).slice(0, 4);
        var runtime = Number(movie.runtime);
        hero.meta.textContent = [year, genres, runtime > 0 ? runtime + ' мин' : ''].filter(Boolean).join('  ·  ');
        var overview = plain(movie.overview, 1000);
        hero.synopsis.textContent = settings.filmSummary && !page.body.classList.contains('ls-detail-no-description') && !movie.adult
            ? overview.slice(0, 200) + (overview.length > 200 ? '…' : '') : '';
    }

    function registerSettings() {
        app.SettingsApi.addComponent({ component: id, name: 'Lampa Studio', icon: icons });
        option('enabled', 'trigger', 'Включить оформление');
        option('theme', 'title', 'Цвета и эффекты фокуса');
        action('palettes', 'Выбрать палитру', choosePalette, '12 тем с цветными образцами');
        action('colors', 'Настроить цвета', chooseColorTarget, 'Цвет фона, панелей и акцента');
        action('profiles', 'Мои палитры', showProfiles, 'Сохранение и применение трёх своих палитр');
        option('panel', 'select', 'Панели и боковое меню', { floating: 'Плавающие', solid: 'Цельные', native: 'Штатные' });
        option('radius', 'select', 'Скругление карточек и баннера', steps([0, 4, 8, 12, 16, 18, 22, 28, 34, 40], ' px'));
        option('controlRadius', 'select', 'Скругление кнопок', steps([0, 4, 8, 12, 16, 20, 24, 28], ' px'));
        option('buttonStyle', 'select', 'Стиль кнопок', buttonStyles);
        option('playShape', 'select', 'Форма кнопок просмотра', shapes);
        option('iconPack', 'select', 'Пак значков', packs);
        option('loader', 'select', 'Анимация загрузки', { native: 'Штатная', ring: 'Кольцо', orbit: 'Орбита', dots: 'Три точки', bar: 'Штрих' });
        option('focusStrength', 'select', 'Сила эффекта', steps([0, 15, 30, 45, 60, 75, 90, 100], '%'));
        option('focus', 'select', 'Эффект при наведении или фокусе пульта', focusStyles);
        option('motion', 'select', 'Длительность эффекта', steps([0, 90, 180, 260, 360], ' мс'));
        option('home', 'title', 'Главная');
        option('banner', 'select', 'Баннер', { off: 'Выключен', focus: 'По выбранной карточке', fixed: 'Закреплённый фильм или сериал', custom: 'Своя картинка и текст' });
        option('bannerHeight', 'select', 'Высота баннера', { short: 'Низкий', normal: 'Средний', tall: 'Высокий', hero: 'До двух третей экрана' });
        option('bannerArt', 'select', 'Изображение баннера', { both: 'Кадр и постер', frame: 'Кадр', poster: 'Постер' });
        option('bannerFit', 'select', 'Масштаб изображения', { cover: 'Заполнить', contain: 'Вписать' });
        option('bannerPosition', 'select', 'Кадрирование', { top: 'Выше', center: 'По центру', bottom: 'Ниже' });
        option('bannerWidth', 'select', 'Ширина баннера', { wide: 'На всю ширину', inset: 'С отступами', narrow: 'Компактная' });
        option('bannerAlign', 'select', 'Расположение текста', { left: 'Слева по центру', bottom: 'Слева внизу', center: 'По центру' });
        option('bannerTint', 'select', 'Тонировка баннера', steps([0, 15, 35, 55, 75, 100], '%'));
        option('bannerMeta', 'trigger', 'Показывать год и оценку в баннере');
        option('bannerSynopsis', 'trigger', 'Показывать описание в баннере');
        option('bannerImage', 'input', 'Картинка своего баннера', null, 'Прямой HTTPS-адрес изображения.');
        option('bannerTitle', 'input', 'Заголовок своего баннера');
        option('bannerText', 'input', 'Текст своего баннера');
        option('list', 'title', 'Карточки в каталоге');
        option('posters', 'select', 'Отображение постеров', posterLayouts);
        option('frame', 'select', 'Обводка постеров', { accent: 'Цвет акцента', light: 'Светлый контур', dark: 'Тёмный контур', off: 'Без обводки' });
        option('year', 'trigger', 'Показывать год');
        option('score', 'trigger', 'Показывать рейтинг');
        option('details', 'title', 'Страница фильма или сериала');
        option('layout', 'select', 'Макет полной карточки', layouts);
        option('filmTint', 'select', 'Тонировка страницы фильма', steps([0, 15, 35, 55, 75, 100], '%'));
        option('filmTitle', 'select', 'Заголовок в кинозале', { auto: 'Логотип при наличии', text: 'Название фильма' });
        option('filmSummary', 'trigger', 'Короткое описание на первом экране');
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
            var backdrop = artwork(card, false, true);
            var poster = artwork(card, true);
            content = {
                poster: settings.bannerArt === 'both' && backdrop ? poster : '',
                fallback: poster,
                title: plain(card.title || card.name, 100),
                text: plain(card.overview, 230),
                image: settings.bannerArt === 'poster' ? poster || backdrop : backdrop || poster,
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
            var cover = element('img', 'ls-banner__poster');
            cover.alt = '';
            banner = {
                box: box, image: image, poster: cover, title: element('div', 'ls-banner__title'),
                meta: element('div', 'ls-banner__meta'), text: element('div', 'ls-banner__text')
            };
            box.appendChild(image);
            box.appendChild(cover);
            box.appendChild(copy);
            copy.appendChild(banner.title);
            copy.appendChild(banner.meta);
            copy.appendChild(banner.text);
        }
        if (banner.box.parentNode !== row) row.insertBefore(banner.box, row.firstChild);
        setImage(banner.image, content.image, content.fallback);
        setImage(banner.poster, content.poster);
        if (!settings.bannerSynopsis) content.text = '';
        if (!settings.bannerMeta) content.meta = '';
        ['title', 'meta', 'text'].forEach(function (key) {
            if (banner[key].textContent !== content[key]) banner[key].textContent = content[key];
        });
    }

    function setImage(image, url, fallback) {
        url = url || '';
        if (image.lsSource === url && image.lsFallback === fallback) return;
        image.lsSource = url;
        image.lsFallback = fallback;
        image.classList.remove('ls-loaded');
        if (url) {
            image.onload = function () { image.classList.add('ls-loaded'); };
            image.onerror = function () {
                image.classList.remove('ls-loaded');
                if (fallback && fallback !== url) {
                    fallback = '';
                    image.src = image.lsFallback;
                }
            };
            image.src = url;
        } else {
            image.removeAttribute('src');
        }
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
        renderFilmHero(page, layout, stored);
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
            ['layout', 'Макет', layoutNames],
            ['playShape', 'Форма кнопок просмотра', { inherit: 'Общая форма', radius: shapes.radius, square: shapes.square, soft: shapes.soft, pill: shapes.pill }],
            ['buttonStyle', 'Стиль кнопок', { inherit: 'Общий стиль', solid: buttonStyles.solid, outline: buttonStyles.outline, glass: buttonStyles.glass, minimal: buttonStyles.minimal }],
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
                'backdrop_path', 'poster', 'img', 'background_image', 'backdrop', 'vote_average'].forEach(function (key) {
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
            '.ls-on:not([data-ls-focus="native"]) .card.focus .card__view::after,.ls-on:not([data-ls-focus="native"]) .card.hover .card__view::after,.ls-on:not([data-ls-focus="native"]) .card:hover .card__view::after{content:"";position:absolute;inset:auto;top:0;left:0;right:0;bottom:0;z-index:3;border:var(--ls-focus-width) solid var(--ls-accent);border-radius:var(--ls-radius);pointer-events:none}',
            '.ls-on[data-ls-focus="shine"] .card.focus .card__view::after,.ls-on[data-ls-focus="shine"] .card:hover .card__view::after{background:linear-gradient(115deg,transparent 28%,rgba(255,255,255,.26) 49%,transparent 68%) no-repeat;background-size:250% 100%;background-position:100% 0;animation:ls-shine var(--ls-speed) ease-out both}',
            '@keyframes ls-shine{from{background-position:0 0}to{background-position:100% 0}}',
            '.ls-on.ls-no-year .card .card__age,.ls-on.ls-no-score .card .card__vote{display:none!important}',
            '.ls-on[data-ls-posters="clean"] .card>.card__title,.ls-on[data-ls-posters="clean"] .card>.card__age,.ls-on[data-ls-posters="clean"] .card .card__vote{display:none!important}',
            '.ls-on .ls-banner{margin:.5em 1.5em 1.3em;background:linear-gradient(112deg,var(--ls-surface),var(--ls-bg));border-radius:var(--ls-radius);height:var(--ls-banner-height);overflow:hidden;position:relative;color:#fff;box-sizing:border-box}',
            '.ls-banner__image{position:absolute;right:0;top:0;width:74%;height:100%;object-fit:cover;opacity:0;transition:opacity var(--ls-speed) ease}',
            '.ls-banner__image.ls-loaded{opacity:1}',
            '.ls-banner:after{content:"";position:absolute;top:0;right:0;bottom:0;left:0;background:linear-gradient(90deg,rgba(9,11,18,.96) 0%,rgba(9,11,18,.8) 30%,rgba(9,11,18,.13) 78%),linear-gradient(0deg,rgba(9,11,18,.38),transparent 50%);pointer-events:none}',
            '.ls-banner__copy{position:relative;z-index:1;display:flex;flex-direction:column;justify-content:center;height:100%;padding:0 1.4em;max-width:65%;box-sizing:border-box}',
            '.ls-banner__title{font-size:2em;line-height:1.04;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
            '.ls-banner__meta{color:var(--ls-accent);font-weight:600;margin:.55em 0}',
            '.ls-banner__text{font-size:.95em;line-height:1.27;max-height:2.55em;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}',
            '.ls-banner__meta:empty,.ls-banner__text:empty,.ls-banner__title:empty{display:none}',
            '.ls-on [data-ls-layout="cinematic"] .full-start-new__title,.ls-on [data-ls-layout="cinematic"] .full-start__title{font-weight:800;letter-spacing:-.02em}',
            '.ls-on [data-ls-layout] .button--play.focus{box-shadow:inset 0 0 0 2px var(--ls-accent-text)}',
            '.ls-on [data-ls-layout="compact"] .full-start-new,.ls-on [data-ls-layout="compact"] .full-start{padding:1em;margin:.6em 1em;background:var(--ls-surface);border-radius:var(--ls-radius)}',
            '.ls-on [data-ls-layout="compact"]:not(.ls-detail-no-poster) .full-start-new__left{width:12em;max-width:30%;flex:0 0 12em}',
            '.ls-on [data-ls-layout="compact"] .full-start-new__poster{max-width:100%}',
            '.ls-on .ls-detail-no-poster .full-start-new__left,.ls-on .ls-detail-no-poster .full-start__poster,.ls-on .ls-detail-no-poster .full--poster{display:none!important}',
            '.ls-on .ls-detail-no-poster .full-start-new__right{width:auto;flex:1;margin:0}',
            '.ls-on .ls-detail-no-score .full-start__rate,.ls-on .ls-detail-no-score .full-start-new__rate,.ls-on .ls-detail-no-backdrop .full-start__background,.ls-on .ls-detail-no-tagline .full--tagline,.ls-on .ls-detail-no-tagline .full-start-new__tagline,.ls-on .ls-detail-no-reactions .full-start-new__reactions,.ls-on .ls-detail-no-description .full-descr__text{display:none!important}',
            '@media(max-width:680px){.ls-on [data-ls-layout="compact"] .full-start-new__right{margin:0;padding:.8em 0;background:none}.ls-on [data-ls-layout="compact"]:not(.ls-detail-no-poster) .full-start-new__left{margin:0}.ls-banner__copy{max-width:82%}.ls-banner__title{font-size:1.55em}.ls-banner__image{width:86%}}',
            '@media(prefers-reduced-motion:reduce){.ls-on .card .card__view,.ls-banner__image{transition:none!important}.ls-on .card .card__view::after{animation:none!important}}',
            "/* Panels keep the stock menu dimensions and scroll container. */",
            ".ls-on .menu__list{background:transparent}",
            ".ls-on .wrap__left .menu__text{line-height:1.15;overflow-wrap:break-word}",
            ".ls-on .wrap__left .menu__item{min-width:0}",
            ".ls-on .wrap__left .menu__item.focus,.ls-on .wrap__left .menu__item.hover{background:var(--ls-accent);color:var(--ls-accent-text)}",
            ".ls-on .wrap__left .menu__item.focus [stroke]:not([stroke=\"none\"]){stroke:currentColor}",
            ".ls-on[data-ls-panel=\"solid\"] .wrap__left .menu{background:var(--ls-surface)}",
            ".ls-on[data-ls-panel=\"floating\"] .wrap__left .menu{box-sizing:border-box;width:auto;margin:.2em .45em;padding:.6em .38em;background:var(--ls-surface);border:1px solid rgba(255,255,255,.13);border-radius:var(--ls-radius);box-shadow:0 6px 16px rgba(0,0,0,.24)}",
            ".ls-on[data-ls-panel=\"floating\"] .wrap__left .menu__list{padding:0}",
            ".ls-on[data-ls-panel=\"floating\"] .wrap__left .menu__item{padding:.68em .58em}",
            ".ls-on[data-ls-panel=\"floating\"] .wrap__left .menu__ico{margin-right:.72em}",
            ".ls-on[data-ls-panel=\"floating\"] .wrap__left .menu__split{margin:.65em .55em;width:auto}",
            ".ls-on[data-ls-panel=\"floating\"] body.menu--always:not(.menu--open) .wrap__left .menu__ico{margin:0 auto}",
            ".ls-on[data-ls-panel=\"floating\"] .settings__content,.ls-on[data-ls-panel=\"floating\"] .selectbox__content{border:1px solid rgba(255,255,255,.14);border-radius:var(--ls-radius);box-shadow:0 14px 40px rgba(0,0,0,.28)}",
            ".ls-on[data-ls-panel=\"floating\"] .selectbox__content{max-width:calc(100vw - 1.5em)}",
            "/* Button surfaces and primary action shapes. */",
            ".ls-on{--ls-btn-fill:rgba(255,255,255,.10);--ls-btn-line:rgba(255,255,255,.24);--ls-btn-text:#fff;--ls-play-radius:var(--ls-control)}",
            ".ls-on[data-ls-button-style=\"solid\"],.ls-on [data-ls-film-buttons=\"solid\"]{--ls-btn-fill:var(--ls-accent);--ls-btn-line:var(--ls-accent);--ls-btn-text:var(--ls-accent-text)}",
            ".ls-on[data-ls-button-style=\"outline\"],.ls-on [data-ls-film-buttons=\"outline\"]{--ls-btn-fill:rgba(0,0,0,.40);--ls-btn-line:var(--ls-accent);--ls-btn-text:#fff}",
            ".ls-on[data-ls-button-style=\"minimal\"],.ls-on [data-ls-film-buttons=\"minimal\"]{--ls-btn-fill:transparent;--ls-btn-line:transparent;--ls-btn-text:#fff}",
            ".ls-on [data-ls-film-buttons=\"glass\"]{--ls-btn-fill:rgba(255,255,255,.10);--ls-btn-line:rgba(255,255,255,.24);--ls-btn-text:#fff}",
            ".ls-on[data-ls-play-shape=\"pill\"],.ls-on [data-ls-film-shape=\"pill\"]{--ls-play-radius:999px}",
            ".ls-on[data-ls-play-shape=\"square\"],.ls-on [data-ls-film-shape=\"square\"]{--ls-play-radius:0px}",
            ".ls-on[data-ls-play-shape=\"soft\"],.ls-on [data-ls-film-shape=\"soft\"]{--ls-play-radius:8px}",
            ".ls-on [data-ls-film-shape=\"radius\"]{--ls-play-radius:var(--ls-control)}",
            ".ls-on .full-start__button.selector:not(.focus):not(.hover),.ls-on .simple-button.selector:not(.focus):not(.hover){background:var(--ls-btn-fill);color:var(--ls-btn-text);box-shadow:inset 0 0 0 1px var(--ls-btn-line)}",
            ".ls-on .full-start__button.button--play,.ls-on .full-start__button.button--priority,.ls-on .full-start__button.view--online,.ls-on .full-start__button.view--torrent{border-radius:var(--ls-play-radius)}",
            ".ls-on .full-start__button.focus,.ls-on .full-start__button.hover,.ls-on .simple-button.focus,.ls-on .simple-button.hover{background:var(--ls-accent)!important;color:var(--ls-accent-text)!important;box-shadow:inset 0 0 0 2px var(--ls-accent-text)}",
            ".ls-on .full-start__button svg [stroke]:not([stroke=\"none\"]){stroke:currentColor}",
            "/* Poster presentation and focus. */",
            ".ls-on .card{--ls-frame-color:var(--ls-accent)}",
            ".ls-on[data-ls-frame=\"light\"] .card{--ls-frame-color:rgba(255,255,255,.65)}",
            ".ls-on[data-ls-frame=\"dark\"] .card{--ls-frame-color:rgba(0,0,0,.75)}",
            ".ls-on[data-ls-frame=\"off\"] .card{--ls-frame-color:transparent}",
            ".ls-on .card:not(.card--collection):not(.card--promo)>.card__view::before{content:\"\";position:absolute;top:0;right:0;bottom:0;left:0;z-index:2;border-radius:var(--ls-radius);pointer-events:none;box-shadow:inset 0 0 0 1px var(--ls-frame-color)}",
            ".ls-on[data-ls-posters=\"framed\"] .card:not(.card--collection):not(.card--promo)>.card__view::before{box-shadow:inset 0 0 0 4px var(--ls-frame-color)}",
            ".ls-on[data-ls-posters=\"editorial\"] .card:not(.card--collection):not(.card--promo)>.card__title{padding:.55em .55em 0;line-height:1.25;margin-top:-.6em;background:var(--ls-surface);border-radius:8px 8px 0 0;-webkit-line-clamp:2}",
            ".ls-on[data-ls-posters=\"editorial\"] .card:not(.card--collection):not(.card--promo)>.card__age{background:var(--ls-surface);margin:0;padding:.3em .65em .6em;border-radius:0 0 8px 8px;opacity:.82}",
            ".ls-on[data-ls-posters=\"overlay\"] .card:not(.card--collection):not(.card--promo)>.card__view{margin-bottom:0}",
            ".ls-on[data-ls-posters=\"overlay\"] .card:not(.card--collection):not(.card--promo)>.card__view::before{background:linear-gradient(0deg,rgba(0,0,0,.97),rgba(0,0,0,.58) 20%,transparent 49%)}",
            ".ls-on[data-ls-posters=\"overlay\"] .card:not(.card--collection):not(.card--promo)>.card__title{position:absolute;left:.55em;right:.55em;bottom:1.45em;margin:0;padding:0;z-index:3;height:auto;max-height:2.4em;background:none;line-height:1.2;font-weight:650;-webkit-line-clamp:2}",
            ".ls-on[data-ls-posters=\"overlay\"].ls-no-year .card:not(.card--collection):not(.card--promo)>.card__title{bottom:.6em}",
            ".ls-on[data-ls-posters=\"overlay\"] .card:not(.card--collection):not(.card--promo)>.card__age{position:absolute;left:.7em;bottom:.5em;z-index:3;margin:0;padding:0;color:#e3e5ee;opacity:1}",
            ".ls-on:not([data-ls-focus=\"native\"]) .card.focus>.card__view::after,.ls-on:not([data-ls-focus=\"native\"]) .card.hover>.card__view::after,.ls-on:not([data-ls-focus=\"native\"]) .card:hover>.card__view::after{border-width:var(--ls-focus-width);z-index:4}",
            ".ls-on[data-ls-focus=\"none\"] .card.focus>.card__view::after,.ls-on[data-ls-focus=\"none\"] .card.hover>.card__view::after,.ls-on[data-ls-focus=\"none\"] .card:hover>.card__view::after{display:none}",
            ".ls-on[data-ls-focus=\"glow\"] .card.focus>.card__view,.ls-on[data-ls-focus=\"glow\"] .card.hover>.card__view,.ls-on[data-ls-focus=\"glow\"] .card:hover>.card__view,.ls-on[data-ls-focus=\"lift\"] .card.focus>.card__view,.ls-on[data-ls-focus=\"lift\"] .card.hover>.card__view,.ls-on[data-ls-focus=\"lift\"] .card:hover>.card__view,.ls-on[data-ls-focus=\"pulse\"] .card.focus>.card__view,.ls-on[data-ls-focus=\"pulse\"] .card.hover>.card__view,.ls-on[data-ls-focus=\"pulse\"] .card:hover>.card__view{box-shadow:0 0 var(--ls-focus-glow) var(--ls-accent)}",
            ".ls-on[data-ls-focus=\"lift\"] .card.focus>.card__view,.ls-on[data-ls-focus=\"lift\"] .card.hover>.card__view,.ls-on[data-ls-focus=\"lift\"] .card:hover>.card__view{transform:translateY(var(--ls-lift)) scale(var(--ls-scale))}",
            ".ls-on[data-ls-focus=\"zoom\"] .card.focus>.card__view,.ls-on[data-ls-focus=\"zoom\"] .card.hover>.card__view,.ls-on[data-ls-focus=\"zoom\"] .card:hover>.card__view{transform:scale(var(--ls-scale))}",
            ".ls-on[data-ls-focus=\"double\"] .card.focus>.card__view::after,.ls-on[data-ls-focus=\"double\"] .card.hover>.card__view::after,.ls-on[data-ls-focus=\"double\"] .card:hover>.card__view::after{box-shadow:inset 0 0 0 3px rgba(5,8,14,.9),inset 0 0 0 4px var(--ls-accent)}",
            ".ls-on[data-ls-focus=\"beam\"] .card.focus>.card__view::after,.ls-on[data-ls-focus=\"beam\"] .card.hover>.card__view::after,.ls-on[data-ls-focus=\"beam\"] .card:hover>.card__view::after{border-width:0 0 var(--ls-focus-width);box-shadow:0 5px var(--ls-focus-glow) -4px var(--ls-accent)}",
            ".ls-on[data-ls-focus=\"tint\"] .card.focus>.card__view::after,.ls-on[data-ls-focus=\"tint\"] .card.hover>.card__view::after,.ls-on[data-ls-focus=\"tint\"] .card:hover>.card__view::after{background:var(--ls-accent);opacity:var(--ls-focus-tint)}",
            ".ls-on[data-ls-focus=\"pulse\"] .card.focus>.card__view::after,.ls-on[data-ls-focus=\"pulse\"] .card.hover>.card__view::after,.ls-on[data-ls-focus=\"pulse\"] .card:hover>.card__view::after{animation:ls-pulse 1.5s ease-in-out infinite}",
            "@keyframes ls-pulse{50%{opacity:var(--ls-pulse-low,.42)}}",
            "/* Home banner. */",
            ".ls-on .ls-banner{isolation:isolate;border:1px solid rgba(255,255,255,.16);margin:.35em 1.25em 1.25em}",
            ".ls-on[data-ls-banner-width=\"inset\"] .ls-banner{margin-left:3em;margin-right:3em}",
            ".ls-on[data-ls-banner-width=\"narrow\"] .ls-banner{width:72%;margin-left:auto;margin-right:auto}",
            ".ls-on .ls-banner__image{width:100%;object-position:center}",
            ".ls-on[data-ls-banner-art=\"poster\"] .ls-banner__image{width:55%;object-fit:contain;object-position:72% center}",
            ".ls-on[data-ls-banner-fit=\"contain\"] .ls-banner__image{object-fit:contain;object-position:right center}",
            ".ls-on[data-ls-banner-position=\"top\"] .ls-banner__image{object-position:center top}",
            ".ls-on[data-ls-banner-position=\"bottom\"] .ls-banner__image{object-position:center bottom}",
            ".ls-on .ls-banner::before,.ls-on .full-start-new::before,.ls-on .full-start::before{pointer-events:none}",
            ".ls-on .ls-banner::before{content:\"\";position:absolute;top:0;right:0;bottom:0;left:0;z-index:0;background:var(--ls-bg);opacity:var(--ls-banner-tint)}",
            ".ls-on .ls-banner::after{z-index:0;background:linear-gradient(90deg,rgba(7,9,15,.93),rgba(7,9,15,.58) 47%,rgba(7,9,15,.08) 80%),linear-gradient(0deg,rgba(7,9,15,.55),transparent 58%)}",
            ".ls-on .ls-banner__poster{position:absolute;right:1.3em;top:9%;height:82%;width:auto;max-width:28%;object-fit:contain;z-index:1;opacity:0;border-radius:var(--ls-radius);box-shadow:0 6px 16px rgba(0,0,0,.4)}",
            ".ls-on .ls-banner__poster.ls-loaded{opacity:1}",
            ".ls-on .ls-banner__copy{padding:0 1.65em;max-width:72%}",
            ".ls-on[data-ls-banner-align=\"bottom\"] .ls-banner__copy{justify-content:flex-end;padding-bottom:1.1em}",
            ".ls-on[data-ls-banner-align=\"center\"] .ls-banner__copy{align-items:center;text-align:center;margin:auto;max-width:65%}",
            "/* Film hero. The host still owns all focusable controls and content rows. */",
            ".ls-film-art,.ls-film-logo,.ls-film-meta,.ls-film-summary{display:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start__background{display:none!important}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new,.ls-on [data-ls-layout=\"cinematic\"] .full-start{position:relative;isolation:isolate;display:flex;flex-direction:column;justify-content:flex-end;margin:0;border:0;border-radius:0;box-shadow:none;padding:2em 3.2vw;min-height:calc(100vh - 5.5em);background:var(--ls-bg);box-sizing:border-box;overflow:hidden}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new::before,.ls-on [data-ls-layout=\"cinematic\"] .full-start::before{content:\"\";position:absolute;top:0;right:0;bottom:0;left:0;z-index:0;background:linear-gradient(0deg,var(--ls-bg) 0%,transparent 44%);box-shadow:inset 0 0 0 100vmax rgba(4,7,14,.17)}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new::after,.ls-on [data-ls-layout=\"cinematic\"] .full-start::after{content:\"\";position:absolute;top:0;right:0;bottom:0;left:0;pointer-events:none;background:var(--ls-accent);opacity:var(--ls-film-tint);mix-blend-mode:color}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-art.ls-loaded{display:block;position:absolute;top:0;left:0;width:100%;height:100%;object-fit:cover;object-position:center 25%;z-index:-1}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__body,.ls-on [data-ls-layout=\"cinematic\"] .full-start__body{position:relative;z-index:1;align-items:flex-end;display:flex}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__left,.ls-on [data-ls-layout=\"cinematic\"] .full-start__left{order:2;width:14vw;max-width:13em;min-width:6em;flex:0 0 auto;margin:0 0 0 auto;padding-left:1em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__poster{border-radius:var(--ls-radius);overflow:hidden}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__right,.ls-on [data-ls-layout=\"cinematic\"] .full-start__right{position:relative;z-index:1;flex:0 1 auto;width:76%;min-width:0;padding:0;margin:0;background:none;overflow:visible}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__title,.ls-on [data-ls-layout=\"cinematic\"] .full-start__title{font-size:3.2em;font-size:clamp(2em,5vw,4.2em);line-height:1.03;max-width:90%;margin:0 0 .25em;text-shadow:0 2px 8px rgba(0,0,0,.6);overflow-wrap:break-word}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-has-logo .full-start-new__title,.ls-on [data-ls-layout=\"cinematic\"] .ls-has-logo .full-start__title{display:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-logo.ls-loaded{display:block;max-width:80%;max-width:min(100%,24em);max-height:7em;object-fit:contain;object-position:left bottom;margin:0 0 .7em;filter:drop-shadow(0 2px 4px rgba(0,0,0,.65))}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__details,.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__head,.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__reactions,.ls-on [data-ls-layout=\"cinematic\"] .full-start__details{display:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__rate-line{margin:.45em 0;display:flex;flex-wrap:wrap}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start__rate{padding:.3em .55em;border-radius:8px}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-meta:not(:empty){display:block;font-size:.95em;color:#e5e9f2;text-shadow:0 1px 5px #000;margin-bottom:.65em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-summary:not(:empty){display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;max-width:37em;font-size:1em;line-height:1.35;text-shadow:0 1px 5px #000;margin:.55em 0}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__buttons,.ls-on [data-ls-layout=\"cinematic\"] .full-start__buttons{display:flex;flex-wrap:wrap;margin-top:.85em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-descr{padding-top:1.6em;padding-bottom:1.4em}",
            "@media(max-width:680px){.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__left,.ls-on [data-ls-layout=\"cinematic\"] .full-start__left{display:none}.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__right,.ls-on [data-ls-layout=\"cinematic\"] .full-start__right{width:100%}.ls-on .ls-banner__poster{right:.45em;max-width:23%}.ls-on .ls-banner__copy{padding-left:.8em}.ls-on[data-ls-banner-width=\"narrow\"] .ls-banner{width:90%}}",
            "/* Loading packs use the native loader's display state. */",
            ".ls-on:not([data-ls-loader=\"native\"]) .activity__loader{background:none}",
            ".ls-on:not([data-ls-loader=\"native\"]) .activity__loader::before{content:\"\";display:block;position:absolute;top:50%;left:50%;width:2.65em;height:2.65em;margin:-1.325em 0 0 -1.325em;box-sizing:border-box;border:3px solid rgba(255,255,255,.22);border-top-color:var(--ls-accent);border-radius:50%;animation:ls-spin .82s linear infinite}",
            ".ls-on[data-ls-loader=\"orbit\"] .activity__loader::before{border:2px solid var(--ls-accent);border-right-color:transparent;border-left-color:transparent;box-shadow:0 0 12px var(--ls-accent)}",
            ".ls-on[data-ls-loader=\"dots\"] .activity__loader::before{width:.55em;height:.55em;margin:-.275em 0 0 -.275em;border:0;background:var(--ls-accent);box-shadow:-.93em 0 var(--ls-accent),.93em 0 var(--ls-accent);animation:ls-loader-pulse .7s ease infinite}",
            ".ls-on[data-ls-loader=\"bar\"] .activity__loader::before{width:3.6em;height:.25em;margin:0 0 0 -1.8em;border:0;border-radius:3px;background:var(--ls-accent);animation:ls-bar .85s ease-in-out infinite alternate}",
            "@keyframes ls-spin{to{transform:rotate(360deg)}}",
            "@keyframes ls-loader-pulse{50%{opacity:.42}}",
            ".ls-on.ls-motion-off .card .card__view::after{animation:none!important}",
            "@keyframes ls-bar{from{transform:scaleX(.25);opacity:.5}to{transform:scaleX(1);opacity:1}}",
            "@media(prefers-reduced-motion:reduce){.ls-on .activity__loader::before,.ls-on .card .card__view::after{animation:none!important}}",
            "/* Original line icons rendered as masks, leaving the host button intact. */",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--play,.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--online,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--play,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--online{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M8%205l12%207-12%207z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--play > svg,.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--online > svg,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--play > svg,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--online > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--play::before,.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--online::before,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--play::before,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--online::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--book,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--book{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M6%204h12v16l-6-4-6%204z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--book > svg,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--book > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--book::before,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--book::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--reaction,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--reaction{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M12%2020S3%2015%203%209a4%204%200%20018-1%204%204%200%20018%201c0%206-7%2011-7%2011z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--reaction > svg,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--reaction > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--reaction::before,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--reaction::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--subscribe,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--subscribe{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M5%2017h14l-2-3V9a5%205%200%2000-10%200v5z%20M10%2020h4%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--subscribe > svg,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--subscribe > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--subscribe::before,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--subscribe::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--options,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--options{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M4%2012h1m6%200h1m6%200h1%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--options > svg,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--options > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.button--options::before,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.button--options::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--trailer,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--trailer{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M3%205h18v14H3z%20M9%208l6%204-6%204z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--trailer > svg,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--trailer > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--trailer::before,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--trailer::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--torrent,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--torrent{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M12%203v12m-5-5%205%205%205-5M4%2015v5h16v-5%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--torrent > svg,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--torrent > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .full-start__button.view--torrent::before,.ls-on[data-ls-icon-pack=\"badge\"] .full-start__button.view--torrent::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"main\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"main\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M3%2011l9-8%209%208M5%2010v10h5v-6h4v6h5V10%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"main\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"main\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"main\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"main\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"settings\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"settings\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M5%205h14M5%2012h14M5%2019h14M9%203v4m7%203v4m-6%203v4%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"settings\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"settings\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"settings\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"settings\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"movie\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"movie\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M3%209h18v11H3zM3%209l2-5%2016-2v5L3%209M9%204l3%204m3-5%203%204%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"movie\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"movie\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"movie\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"movie\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"tv\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"tv\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M3%206h18v12H3zM8%2021h8m-7-18%203%203%203-3%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"tv\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"tv\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"tv\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"tv\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"favorite\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"favorite\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M6%204h12v16l-6-4-6%204z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"favorite\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"favorite\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"favorite\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"favorite\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"history\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"history\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M4%2011a8%208%200%20118%209%208%208%200%2001-7-4M3%206v6h6m3-5v5l3%202%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"history\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"history\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"history\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"history\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"catalog\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"catalog\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M4%204h6v6H4zM14%204h6v6h-6zM4%2014h6v6H4zM14%2014h6v6h-6z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"catalog\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"catalog\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"catalog\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"catalog\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"filter\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"filter\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M3%205h18l-7%208v5l-4%202v-7z%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"filter\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"filter\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"filter\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"filter\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"timetable\"] .menu__ico,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"timetable\"] .menu__ico{--ls-icon:url(\"data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%3E%3Cpath%20d%3D%22M4%205h16v15H4zM8%203v5m8-5v5M4%2010h16%22%20fill%3D%22none%22%20stroke%3D%22black%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E\")}",
            "@supports (-webkit-mask-image:url(\"\")){.ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"timetable\"] .menu__ico > svg,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"timetable\"] .menu__ico > svg{display:none}",
            ".ls-on[data-ls-icon-pack=\"line\"] .wrap__left [data-action=\"timetable\"] .menu__ico::before,.ls-on[data-ls-icon-pack=\"badge\"] .wrap__left [data-action=\"timetable\"] .menu__ico::before{content:\"\";display:inline-block;width:1.35em;height:1.35em;flex:none;background:currentColor;-webkit-mask:var(--ls-icon) center/contain no-repeat;mask:var(--ls-icon) center/contain no-repeat}}",
            ".ls-on[data-ls-icon-pack=\"badge\"] .wrap__left .menu__ico{box-sizing:border-box;align-items:center;justify-content:center;border-radius:6px;background:rgba(127,127,127,.23);outline:1px solid rgba(127,127,127,.26)}",
            ".ls-on[data-ls-icon-pack=\"badge\"] .full-start__button::before{outline:2px solid currentColor;outline-offset:3px}",
            ".ls-on .ls-banner__image{z-index:0}",
            ".ls-on .ls-banner::before,.ls-on .ls-banner::after{z-index:1}",
            ".ls-on .ls-banner__poster,.ls-on .ls-banner__copy{z-index:2}",
            ".ls-on[data-ls-focus=\"shine\"] .card.focus .card__view::after,.ls-on[data-ls-focus=\"shine\"] .card:hover .card__view::after,.ls-on[data-ls-focus=\"shine\"] .card.hover .card__view::after{filter:brightness(calc(1 + var(--ls-focus-tint)))}",
            ".ls-on [data-ls-layout=\"cinematic\"]:not(.ls-detail-no-reactions) .full-start-new__reactions{display:block;font-size:.78em;margin:.45em 0;max-width:38em}",
            ".ls-on[data-ls-icon-pack=\"badge\"] .full-start__button{column-gap:.7em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-art-poster .ls-film-art{object-position:center 25%;opacity:.58}", 
        ].join('\n');
        (document.head || root).appendChild(style);
    }

    if (!app || window[id]) return;
    window[id] = { version: '2.0.0' };
    if (window.appready) safe(start)();
    else if (app.Listener) app.Listener.follow('app', safe(function (event) {
        if (event.type === 'ready') start();
    }));
}());
