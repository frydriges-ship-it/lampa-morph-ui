/*!
 * sisampa 1.0.0
 * Lampa visual extension
 */
(function () {
    'use strict';

    var app = window.Lampa;
    var name = 'sisampa';
    var version = '1.0.0';
    var root = document.documentElement;
    if (!app || window[name]) return;

    var themes = {
        gallery: ['#111316', '#1C2026', '#F3EFE8', '#B4B4B1', '#EBD1A5', '#352C20', '9px'],
        archive: ['#111722', '#1A2534', '#EAF2FA', '#A9B7C7', '#9BCFE4', '#24394A', '4px'],
        lounge: ['#191419', '#282129', '#F8EFEE', '#C1B0BB', '#E6B7C6', '#442B3B', '19px']
    };
    var groups = {
        interface: 'Интерфейс и меню', home: 'Главная и фон', cards: 'Карточки каталога',
        film: 'Фильм и интересные факты', sources: 'Источники и TV Skaz', player: 'Плеер'
    };
    var offOn = { off: 'Выключено', on: 'Включено' };
    function sizes(numbers, suffix) {
        var list = {};
        numbers.forEach(function (value) { list[value] = value + suffix; });
        return list;
    }
    var scale = sizes([75, 85, 100, 115, 130, 150], '%');
    // Each setting defines its default, one settings group, and its allowed values.
    var schema = {
        enabled: ['root', 'Оформление sisampa', 'on', offOn],
        theme: ['interface', 'Стиль', 'gallery', { gallery: 'Галерея', archive: 'Архив', lounge: 'Лаунж' }],
        density: ['interface', 'Интервалы в меню', 'normal', { compact: 'Компактные', normal: 'Обычные', airy: 'Свободные' }],
        menu: ['interface', 'Боковая панель', 'panel', { panel: 'Цельная панель', line: 'Лёгкая панель', native: 'Штатная' }],
        header: ['interface', 'Верхняя панель', 'flat', { flat: 'Над содержимым', panel: 'Непрозрачная', native: 'Штатная' }],
        motion: ['interface', 'Движение интерфейса', 'soft', { soft: 'Плавное', quick: 'Быстрое', off: 'Без анимаций' }],
        home: ['home', 'Баннер на главной', 'cinema', { cinema: 'Кадр на весь экран', inline: 'Баннер в каталоге', off: 'Скрыт' }],
        bannerHeight: ['home', 'Высота первого блока', '46', sizes([30, 38, 46, 54, 62], '% экрана')],
        bannerSource: ['home', 'Откуда брать фильмы', 'focus', { focus: 'Фокус каталога', first: 'Первый фильм', favorites: 'Карусель избранного', recommendations: 'Карусель каталога' }],
        carousel: ['home', 'Интервал карусели', '9', { '0': 'Вручную', '6': '6 с', '9': '9 с', '14': '14 с', '20': '20 с' }],
        background: ['home', 'Фон каталога', 'frame', { frame: 'Широкий кадр', color: 'Цвет кадра · малый холст', theme: 'Поверхность темы', native: 'Штатный' }],
        shade: ['home', 'Затемнение кадра', '45', sizes([15, 30, 45, 60, 75], '%')],
        cardShape: ['cards', 'Форма карточек', 'soft', { soft: 'Скруглённые', square: 'Прямые углы', cut: 'Срезанные углы', arch: 'Арка' }],
        cardCaption: ['cards', 'Подпись', 'beneath', { beneath: 'Под постером', overlay: 'На постере', clean: 'Только изображение' }],
        cardFocus: ['cards', 'Выделение', 'line', { line: 'Тонкий кант', halo: 'Мягкий свет', lift: 'Подъём', quiet: 'Акцентная грань', native: 'Штатное' }],
        badges: ['cards', 'Размер оценок и меток', 'compact', { compact: 'Компактные', normal: 'Обычные', off: 'Скрыть' }],
        filmArt: ['film', 'Кадр за карточкой фильма', 'on', offOn],
        filmShade: ['film', 'Затемнение карточки', '45', sizes([15, 30, 45, 60, 75], '%')],
        filmScale: ['film', 'Размер краткой информации', '100', scale],
        logoSize: ['film', 'Размер логотипа фильма', '100', sizes([70, 100, 130, 165, 200], '%')],
        actionMaterial: ['film', 'Форма и материал кнопок', 'soft', { soft: 'Матовые', pill: 'Капсулы', glass: 'Стеклянные', cut: 'Со срезом', rail: 'С гранью', text: 'Только текст и иконка' }],
        actionFocus: ['film', 'Выделение кнопок', 'surface', { surface: 'Светлая поверхность', ink: 'Акцентный текст и иконка' }],
        facts: ['film', 'Оформление фактов', 'reading', { reading: 'Колонка для чтения', wide: 'Широкий текст', native: 'Штатное' }],
        sourceCard: ['sources', 'Форма карточек источников', 'soft', { soft: 'Мягкие плитки', square: 'Прямой ряд', cut: 'Срезанные углы', line: 'Только разделитель', native: 'Штатные' }],
        sourceHeight: ['sources', 'Высота карточек источников', '80', sizes([56, 68, 80, 96, 114, 132], ' px')],
        sourceThumb: ['sources', 'Ширина миниатюры', '112', { '0': 'Скрыть', '72': '72 px', '92': '92 px', '112': '112 px', '140': '140 px', '168': '168 px' }],
        sourceText: ['sources', 'Размер текста источников', '100', scale],
        tv: ['sources', 'Оформление ТВ и программы', 'on', offOn],
        tvScale: ['sources', 'Размер списка каналов', '100', scale],
        player: ['player', 'Панель плеера', 'dock', { dock: 'Полоса с контролами', float: 'Плавающая панель', minimal: 'Минимальная', native: 'Штатная' }],
        playerButton: ['player', 'Кнопки плеера', '40', sizes([30, 36, 40, 48, 56, 64], ' px')],
        playerIcon: ['player', 'Иконки кнопок', '20', sizes([14, 17, 20, 24, 28, 32], ' px')],
        playerPlay: ['player', 'Воспроизведение и пауза', '56', sizes([40, 48, 56, 64, 76], ' px')],
        playerTrack: ['player', 'Толщина шкалы просмотра', '5', sizes([3, 5, 7, 9, 12], ' px')],
        playerText: ['player', 'Текст и таймкоды', '100', scale],
        playerOpacity: ['player', 'Плотность подложки', '85', sizes([35, 55, 70, 85, 100], '%')],
        playerShape: ['player', 'Форма элементов управления', 'soft', { soft: 'Мягкий квадрат', circle: 'Круг', square: 'Прямые углы' }],
        playerInfo: ['player', 'Техническая информация', 'on', offOn]
    };
    var prefs = {};
    var state = {
        activity: null, screen: null, kind: '', frame: null, pending: null, intent: '', request: 0,
        observer: null, update: 0, carousel: 0, carouselIndex: 0, banner: null
    };
    var sectionPositions = {};
    var component = name;
    var artLayer;
    var start = false;
    var allowedUrl = /^https?:\/\//i;
    var icon = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M7 15l4-4 3 3 3-5"/></svg>';

    function owns(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
    function element(tag, css, text) {
        var node = document.createElement(tag);
        if (css) node.className = css;
        if (text) node.textContent = text;
        return node;
    }
    function unwrap(value) { return value && (value.nodeType ? value : value[0]); }
    function get(key, fallback) { return app.Storage.get(name + '_' + key, fallback); }
    function set(key, value) { app.Storage.set(name + '_' + key, value); }
    function tell(text) { if (app.Noty && app.Noty.show) app.Noty.show(text); }
    function readValues(source) {
        var data = {};
        Object.keys(schema).forEach(function (key) {
            var field = schema[key];
            var value = source && owns(source, key) ? String(source[key]) : String(get(key, field[2]));
            data[key] = owns(field[3], value) ? value : field[2];
        });
        return data;
    }
    function attr(key, value) { root.setAttribute('data-sis-' + key.replace(/([A-Z])/g, '-$1').toLowerCase(), value); }
    function property(key, value) { root.style.setProperty('--sis-' + key, value); }
    function applySettings() {
        prefs = readValues();
        var theme = themes[prefs.theme];
        root.classList.toggle('sisampa', prefs.enabled === 'on');
        ['bg', 'surface', 'text', 'muted', 'accent', 'focus', 'radius'].forEach(function (key, index) {
            property(key, theme[index]);
        });
        Object.keys(schema).forEach(function (key) { attr(key, prefs[key]); });
        property('banner-height', prefs.bannerHeight + 'vh');
        property('shade', Number(prefs.shade) / 100);
        property('film-shade', Number(prefs.filmShade) / 100);
        property('film-scale', prefs.filmScale + '%');
        property('logo-height', Number(prefs.logoSize) * .75 + 'px');
        property('source-height', prefs.sourceHeight + 'px');
        property('source-thumb', prefs.sourceThumb + 'px');
        property('source-text', prefs.sourceText + '%');
        property('tv-scale', prefs.tvScale + '%');
        property('player-button', prefs.playerButton + 'px');
        property('player-icon', prefs.playerIcon + 'px');
        property('player-play', prefs.playerPlay + 'px');
        property('player-track', prefs.playerTrack + 'px');
        property('player-text', prefs.playerText + '%');
        property('player-opacity', Number(prefs.playerOpacity) / 100);
        property('speed', prefs.motion === 'off' ? '0ms' : prefs.motion === 'quick' ? '230ms' : '430ms');
        sync();
    }

    function controllerName() {
        var controller = app.Controller.enabled && app.Controller.enabled();
        return controller && controller.name;
    }
    function activeRow() {
        return document.querySelector('.settings__body .selector.focus');
    }
    function rememberFocus() {
        if (String(component || '').indexOf(name) !== 0 || !document.body.classList.contains('settings--open')) return;
        var rows = document.querySelectorAll('.settings__body .selector');
        var index = Array.prototype.indexOf.call(rows, activeRow());
        if (index >= 0) sectionPositions[component] = index;
    }
    function enterSettings(target) {
        app.Settings.create(target, {
            last_index: sectionPositions[target] || 0,
            onBack: target === name ? function () { app.Controller.toggle('settings'); } :
                function () { enterSettings(name); }
        });
    }
    function picker(title, items, onSelect, onBack) {
        var route = controllerName();
        var row = activeRow();
        function restore() {
            if (route && controllerName() !== route) app.Controller.toggle(route, true);
            if (row && document.documentElement.contains(row) && app.Controller.focus) app.Controller.focus(row);
        }
        app.Select.show({
            title: title, items: items,
            onBack: function () { restore(); if (onBack) onBack(); },
            onSelect: function (item) { restore(); onSelect(item); }
        });
    }
    function addRow(page, key, title, action, summary) {
        app.SettingsApi.addParam({
            component: page, param: { name: name + '_' + key, type: 'button' },
            field: { name: title },
            onRender: function (item) {
                if (!summary) return;
                var row = unwrap(item);
                var caption = row && row.querySelector('.settings-param__name');
                if (caption) caption.appendChild(element('span', 'sis-setting-value', summary()));
            },
            onChange: function () { rememberFocus(); action(); }
        });
    }
    function savePrefs(data) {
        var values = readValues(data);
        Object.keys(values).forEach(function (key) { set(key, values[key]); });
        applySettings();
    }
    function transfer() {
        picker('Копия настроек sisampa', [{ title: 'Скопировать JSON', value: 'copy' },
            { title: 'Импортировать JSON', value: 'import' }], function (item) {
            if (item.value === 'copy') {
                var text = JSON.stringify({ format: name, version: 1, settings: prefs });
                if (app.Utils.copyTextToClipboard) app.Utils.copyTextToClipboard(text,
                    function () { tell('Настройки скопированы'); }, function () { tell('Буфер обмена недоступен'); });
                return;
            }
            if (!app.Input || !app.Input.edit) return tell('Ввод текста недоступен');
            app.Input.edit({ title: 'Вставь JSON sisampa', value: '', nosave: true }, function (text) {
                try {
                    if (text.length > 20000) throw new Error();
                    var backup = JSON.parse(text);
                    if (backup.format !== name || backup.version !== 1 || !backup.settings || typeof backup.settings !== 'object') throw new Error();
                    savePrefs(backup.settings);
                    tell('Настройки восстановлены');
                } catch (error) { tell('Этот файл настроек не подходит'); }
            });
        });
    }
    function presets() {
        var saved = get('presets', {});
        var items = [1, 2, 3].map(function (slot) {
            return { title: 'Пресет ' + slot, subtitle: owns(saved, slot) ? 'Сохранён' : 'Свободен', value: slot };
        });
        picker('Пресеты sisampa', items, function (item) {
            var slot = item.value;
            var choices = [{ title: 'Сохранить текущие настройки', value: 'save' }];
            if (owns(saved, slot)) choices.unshift({ title: 'Применить', value: 'load' });
            picker(item.title, choices, function (choice) {
                if (choice.value === 'save') {
                    saved[slot] = readValues();
                    set('presets', saved);
                    tell('Пресет сохранён');
                } else {
                    savePrefs(saved[slot]);
                    tell('Пресет применён');
                }
            }, presets);
        });
    }
    function migrateStudio() {
        var mapping = { playerTrack: 'playerTimeline', playerOpacity: 'playerOpacity', shade: 'homeShade',
            filmShade: 'filmShade', filmScale: 'filmScale', logoSize: 'logoScale', bannerHeight: 'bannerHeight' };
        var migrated = 0;
        Object.keys(mapping).forEach(function (key) {
            var value = String(app.Storage.get('lampa_studio_' + mapping[key], ''));
            if (!owns(schema[key][3], value)) return;
            set(key, value);
            migrated += 1;
        });
        var player = app.Storage.get('lampa_studio_playerSkin', '');
        if (/^(cinema|float|minimal|native)$/.test(player)) {
            set('player', player === 'cinema' ? 'dock' : player);
            migrated += 1;
        }
        applySettings();
        tell(migrated ? 'Перенесено параметров: ' + migrated : 'Совместимые параметры Studio не найдены');
    }
    function registerSettings() {
        app.SettingsApi.addComponent({ component: name, name: name + ' ' + version, icon: icon, before: 'interface' });
        Object.keys(groups).forEach(function (key) {
            var child = name + '_' + key;
            if (app.Template && app.Template.add) app.Template.add('settings_' + child, '<div></div>');
            addRow(name, 'open_' + key, groups[key], function () { enterSettings(child); });
        });
        Object.keys(schema).forEach(function (key) {
            var field = schema[key];
            var page = field[0] === 'root' ? name : name + '_' + field[0];
            addRow(page, key, field[1], function () {
                picker(field[1], Object.keys(field[3]).map(function (value) {
                    return { title: field[3][value], value: value, selected: prefs[key] === value };
                }), function (item) {
                    set(key, item.value);
                    applySettings();
                    var row = document.querySelector('[data-name="' + name + '_' + key + '"] .sis-setting-value');
                    if (row) row.textContent = field[3][prefs[key]];
                });
            }, function () { return field[3][prefs[key]]; });
        });
        addRow(name, 'presets_menu', 'Пресеты', presets);
        addRow(name, 'transfer', 'Импорт и экспорт', transfer);
        addRow(name, 'migration', 'Перенос параметров из Lampa Studio', function () {
            picker('Перенести совместимые параметры?', [
                { title: 'Отмена', value: 'cancel' }, { title: 'Перенести', value: 'yes' }
            ], function (item) { if (item.value === 'yes') migrateStudio(); });
        });
        if (app.Settings.listener) {
            app.Settings.listener.follow('open', function (event) {
                component = event.name;
                root.classList.toggle('sis-settings', component === name || String(component || '').indexOf(name + '_') === 0);
            });
            app.Settings.listener.follow('close', function () { root.classList.remove('sis-settings'); });
        }
        document.addEventListener('hover:focus', rememberFocus, true);
        if (window.jQuery) window.jQuery(document).on('hover:focus.sisampaSettings', rememberFocus);
    }

    function safeMovie(movie) {
        return movie && (movie.title || movie.name) && !movie.adult && !movie.blocked && !movie.lgbt && !movie.profile_path;
    }
    function clean(text, length) {
        return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, length) : '';
    }
    function url(value) { return typeof value === 'string' && allowedUrl.test(value) ? value : ''; }
    function tmdb(path, size) {
        if (url(path)) return path;
        if (typeof path !== 'string' || !/^\/[A-Za-z0-9_./-]+$/.test(path)) return '';
        var proxy = app.Api && app.Api.img && app.Api.img(path, size);
        return url(proxy) || 'https://image.tmdb.org/t/p/' + size + path;
    }
    function kindOf(movie) { return movie.name && !movie.title || movie.first_air_date || movie.media_type === 'tv' ? 'tv' : 'movie'; }
    function movieId(movie) { return safeMovie(movie) && movie.id ? [movie.source || 'tmdb', kindOf(movie), movie.id].join(':') : ''; }
    function logos(movie) {
        var items = movie.images && movie.images.logos;
        if (!Array.isArray(items)) return [];
        var lang = String(app.Storage.get('tmdb_lang', app.Storage.get('language', 'ru'))).slice(0, 2);
        return items.slice().sort(function (a, b) { return priority(a) - priority(b); }).slice(0, 4)
            .map(function (entry) { return tmdb(entry.file_path, 'w500'); }).filter(Boolean);
        function priority(entry) { return entry.iso_639_1 === lang ? 0 : entry.iso_639_1 === 'en' ? 1 : 2; }
    }
    function backgrounds(movie, size) {
        if (!safeMovie(movie)) return [];
        var wide = movie.images && movie.images.backdrops;
        var primary = [tmdb(movie.backdrop_path, size), url(movie.background_image), url(movie.backdrop), url(movie.backdrop_url)];
        if (Array.isArray(wide)) primary = primary.concat(wide.slice(0, 2).map(function (item) { return tmdb(item.file_path, size); }));
        if (movie.backdrop_path && size !== 'w780') primary.push(tmdb(movie.backdrop_path, 'w780'));
        return primary.filter(function (candidate, index) { return candidate && primary.indexOf(candidate) === index; });
    }
    function frameset(movie, mode) {
        return backgrounds(movie, mode === 'color' ? 'w300' : window.innerWidth >= 1700 ? 'original' : 'w1280');
    }
    function showArtworkFor(kind) {
        if (kind === 'film') return prefs.filmArt === 'on';
        if (kind === 'home' && prefs.home === 'cinema') return true;
        return /^(home|catalog|facts)$/.test(kind) && prefs.background !== 'theme' && prefs.background !== 'native';
    }
    function colorField(image) {
        var sample = element('canvas');
        var field = element('canvas');
        sample.width = 5; sample.height = 3;
        field.width = 96; field.height = 54;
        var small = sample.getContext('2d');
        var large = field.getContext('2d');
        if (!small || !large) return image;
        small.drawImage(image, 0, 0, 5, 3);
        large.drawImage(sample, 0, 0, 96, 54);
        return field;
    }
    function duration() {
        if (prefs.motion === 'off' || window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
        return prefs.motion === 'quick' ? 230 : 430;
    }
    function commitFrame(image, request, mode) {
        if (request !== state.request || prefs.enabled !== 'on') return;
        if (state.pending) {
            state.pending.next = { image: image, request: request, mode: mode };
            return;
        }
        var previous = state.frame;
        var node = mode === 'color' ? colorField(image) : image;
        var time = mode === 'color' ? 0 : duration();
        var transition = { next: null };
        if (image.src && previous && previous.sisSource === image.src && previous.sisMode === mode) return;
        node.sisSource = image.src;
        node.sisMode = mode;
        node.className = 'sis-frame';
        if (time) node.classList.add('sis-frame-enter');
        artLayer.appendChild(node);
        state.frame = node;
        if (!time) {
            if (previous) previous.remove();
            return;
        }
        state.pending = transition;
        window.requestAnimationFrame(function () {
            if (state.pending !== transition) return;
            void node.offsetWidth;
            node.classList.remove('sis-frame-enter');
            var timer;
            function end(event) {
                if (event && (event.target !== node || event.propertyName !== 'opacity')) return;
                node.removeEventListener('transitionend', end);
                window.clearTimeout(timer);
                if (state.pending !== transition) return;
                if (previous) previous.remove();
                state.pending = null;
                if (transition.next) commitFrame(transition.next.image, transition.next.request, transition.next.mode);
            }
            node.addEventListener('transitionend', end);
            timer = window.setTimeout(end, time + 140);
        });
    }
    function scene(movie, mode) {
        var candidates = mode === 'native' || mode === 'theme' ? [] : frameset(movie, mode);
        var intent = mode + '|' + movieId(movie) + '|' + candidates.join('|');
        if (intent === state.intent) return;
        state.intent = intent;
        var request = ++state.request;
        if (state.pending) state.pending.next = null;
        if (!candidates.length) {
            if (mode === 'theme' || mode === 'native' || state.kind === 'film') flushFrame();
            return;
        }
        var slot = 0;
        function attempt() {
            if (request !== state.request) return;
            if (slot >= candidates.length) {
                if (state.kind === 'film') flushFrame();
                return;
            }
            var image = new Image();
            var timer;
            function cancel() {
                image.onload = null;
                image.onerror = null;
                window.clearTimeout(timer);
            }
            function fail() { cancel(); attempt(); }
            image.onload = function () {
                cancel();
                if (request !== state.request) return;
                if (image.naturalWidth <= image.naturalHeight) return attempt();
                commitFrame(image, request, mode);
            };
            image.onerror = fail;
            timer = window.setTimeout(fail, 2500);
            image.src = candidates[slot++];
        }
        attempt();
    }
    function flushFrame() {
        state.pending = null;
        state.frame = null;
        while (artLayer.firstChild) artLayer.removeChild(artLayer.firstChild);
    }
    function titleLogo(node, movie) {
        var options = logos(movie || {});
        var signature = options.join('|');
        if (node.sisLogo === signature) return;
        node.sisLogo = signature;
        node.classList.remove('sis-logo-ready');
        var index = 0;
        node.onload = options.length ? function () { if (node.naturalWidth) node.classList.add('sis-logo-ready'); } : null;
        node.onerror = options.length ? function () {
            if (++index < options.length) node.src = options[index];
        } : null;
        if (options.length) node.src = options[0];
        else node.removeAttribute('src');
    }

    function activityNode(active) {
        var api = active && active.activity;
        return api && typeof api.render === 'function' ? unwrap(api.render(true)) : document.querySelector('.activity--active');
    }
    function activeActivity() { return app.Activity && app.Activity.active && app.Activity.active(); }
    function identify(active, screen) {
        var component = active && active.component || '';
        if (/^(main|home)$/.test(component)) return 'home';
        if (/^full(_new)?$/.test(component)) return 'film';
        if (/fact/.test(component)) return 'facts';
        if (/^(tvskaz|iptv|tv)$/i.test(component) || screen && screen.querySelector('.iptv-content')) return 'tv';
        if (/online|source|stream|^modss?$|^torrents?$|skaz/i.test(component) || screen && screen.querySelector('.skaz,.online-prestige')) return 'sources';
        if (/favorite|bookmark|history|category|search|person|actor|feed|recommend|recomend|relise|timetable/.test(component)) return 'catalog';
        return 'other';
    }
    function cardMovie(node) {
        if (!node) return null;
        var movie = node.card_data || (window.jQuery && window.jQuery(node).data('card'));
        return safeMovie(movie) ? movie : null;
    }
    function visibleCards(screen) {
        var nodes = screen && screen.querySelectorAll('.card');
        return nodes ? Array.prototype.map.call(nodes, cardMovie).filter(safeMovie) : [];
    }
    function bannerMovie(screen) {
        var cards;
        if (prefs.bannerSource === 'favorites' && app.Favorite && app.Favorite.get) {
            cards = ['book', 'like', 'scheduled', 'look'].reduce(function (list, type) {
                var items = app.Favorite.get({ type: type });
                return Array.isArray(items) ? list.concat(items) : list;
            }, []).filter(safeMovie);
        } else if (prefs.bannerSource === 'recommendations') {
            var rows = Array.prototype.slice.call(screen.querySelectorAll('.items-line'));
            var picks = rows.filter(function (row) { return /рекоменд|recommend/i.test(row.textContent.slice(0, 100)); });
            cards = (picks.length ? picks : rows).reduce(function (list, row) { return list.concat(visibleCards(row)); }, []);
        }
        if (cards && cards.length) {
            var seen = {};
            cards = cards.filter(function (card) {
                var key = movieId(card);
                if (!key || seen[key]) return false;
                seen[key] = true;
                return true;
            }).slice(0, 80);
            if (cards.length) return cards[state.carouselIndex % cards.length];
        }
        var first = visibleCards(screen)[0];
        return prefs.bannerSource === 'focus' ? cardMovie(state.focus) || first : first;
    }
    function openMovie(movie) {
        if (movieId(movie)) app.Activity.push({ component: 'full', id: movie.id, card: movie,
            method: kindOf(movie), source: movie.source || 'tmdb', title: movie.title || movie.name });
    }
    function mountBanner(screen, movie) {
        var row = screen.querySelector('.items-line');
        if (!row || !safeMovie(movie) || prefs.home === 'off') {
            if (state.banner) state.banner.box.remove();
            state.banner = null;
            return;
        }
        if (!state.banner || !row.contains(state.banner.box)) {
            if (state.banner) state.banner.box.remove();
            var box = element('section', 'sis-banner');
            var image = element('img', 'sis-banner-art');
            var copy = element('div', 'sis-banner-copy');
            var logo = element('img', 'sis-title-logo');
            var title = element('h1', 'sis-banner-title');
            var meta = element('div', 'sis-banner-meta');
            var summary = element('p', 'sis-banner-summary');
            logo.alt = '';
            image.alt = '';
            [logo, title, meta, summary].forEach(function (part) { copy.appendChild(part); });
            box.appendChild(image);
            box.appendChild(copy);
            row.insertBefore(box, row.firstChild);
            state.banner = { box: box, image: image, logo: logo, title: title, meta: meta, summary: summary };
            box.addEventListener('click', function () { if (state.banner) openMovie(state.banner.movie); });
        }
        var banner = state.banner;
        var layout = prefs.home;
        var key = movieId(movie) || clean(movie.title || movie.name, 140);
        if (banner.key === key && banner.layout === layout && banner.movie === movie) return;
        banner.key = key;
        banner.layout = layout;
        banner.movie = movie;
        titleLogo(banner.logo, movie);
        banner.title.textContent = clean(movie.title || movie.name, 135);
        banner.meta.textContent = [clean(movie.release_date || movie.first_air_date, 4), movie.vote_average > 0 && '★ ' + Number(movie.vote_average).toFixed(1)].filter(Boolean).join('  ·  ');
        banner.summary.textContent = clean(movie.overview, 280);
        var src = layout === 'inline' && backgrounds(movie, 'w780')[0];
        if (src) banner.image.src = src;
        else banner.image.removeAttribute('src');
    }
    function decorateFilm(screen, movie) {
        var title = screen.querySelector('.full-start-new__title,.full-start__title');
        if (!title || !safeMovie(movie)) return;
        var logo = title.previousElementSibling;
        if (!logo || !logo.classList.contains('sis-film-logo')) {
            logo = element('img', 'sis-film-logo');
            logo.alt = clean(movie.title || movie.name, 135);
            title.parentNode.insertBefore(logo, title);
        }
        titleLogo(logo, movie);
    }
    function decorateFacts(screen) {
        var article = screen.querySelector('.text-markdow');
        if (!article) {
            var reading = screen.querySelector('.explorer__files-body .scroll__body');
            if (reading) article = Array.prototype.find.call(reading.children, function (child) {
                return !child.classList.contains('empty') && child.querySelector('p,h2,h3,h4,li,blockquote');
            });
        }
        if (article) article.classList.add('sis-facts-copy');
        screen.classList.toggle('sis-has-facts', Boolean(article && article.textContent.trim()));
    }

    function syncContent() {
        var screen = state.screen;
        if (!screen || prefs.enabled !== 'on') return;
        var active = state.activity;
        var kind = state.kind;
        var movie = active && active.card;
        if (kind === 'home') {
            movie = bannerMovie(screen);
            mountBanner(screen, movie);
        } else if (kind === 'catalog') {
            movie = cardMovie(state.focus) || (safeMovie(movie) ? movie : visibleCards(screen)[0]);
        } else if (kind === 'film') decorateFilm(screen, movie);
        else if (kind === 'facts') decorateFacts(screen);
        root.classList.toggle('sis-art-owned', showArtworkFor(kind));
        attr('screen', kind);
        if (!showArtworkFor(kind)) {
            scene(null, 'native');
            return;
        }
        if (kind === 'film' && !safeMovie(movie) && !screen.querySelector('.empty')) return;
        var mode = kind === 'film' || kind === 'home' && prefs.home === 'cinema' ? 'frame' : prefs.background;
        scene(movie, mode);
    }
    function schedule() {
        if (state.update) return;
        state.update = window.setTimeout(function () { state.update = 0; syncContent(); }, 65);
    }
    function carousel() {
        window.clearTimeout(state.carousel);
        if (prefs.enabled !== 'on' || state.kind !== 'home' || prefs.home === 'off' ||
                !/^(favorites|recommendations)$/.test(prefs.bannerSource) || Number(prefs.carousel) === 0) return;
        state.carousel = window.setTimeout(function () {
            if (controllerName() === 'content' && !document.hidden) {
                state.carouselIndex += 1;
                syncContent();
            }
            carousel();
        }, Number(prefs.carousel) * 1000);
    }
    function sync() {
        var active = activeActivity();
        var screen = activityNode(active);
        var kind = identify(active, screen);
        if (state.screen !== screen || state.activity !== active || state.kind !== kind || prefs.enabled !== 'on') {
            if (state.observer) state.observer.disconnect();
            if (state.screen) state.screen.removeAttribute('data-sis-page');
            if (state.banner) state.banner.box.remove();
            state.banner = null;
            state.focus = null;
            state.screen = screen;
            state.activity = active;
            state.kind = kind;
            state.carouselIndex = 0;
            if (screen && prefs.enabled === 'on') {
                screen.setAttribute('data-sis-page', kind);
                if (window.MutationObserver) {
                    state.observer = new MutationObserver(function (records) {
                        if (records.some(function (record) {
                            return !state.banner || !state.banner.box.contains(record.target);
                        })) schedule();
                    });
                    state.observer.observe(screen, { childList: true, subtree: true });
                }
            }
        }
        if (prefs.enabled !== 'on') {
            root.classList.remove('sis-art-owned');
            scene(null, 'native');
        } else syncContent();
        carousel();
    }
    function focusArtwork(event) {
        if (!state.screen || !/^(home|catalog)$/.test(state.kind)) return;
        var target = event.target;
        var card = target && target.closest && target.closest('.card');
        if (!card || !state.screen.contains(card) || state.focus === card || !cardMovie(card)) return;
        state.focus = card;
        schedule();
    }

    function boot() {
        if (start || !app.SettingsApi || !app.Settings || !app.Select || !app.Storage || !app.Listener) return;
        if (window.lampa_studio) {
            tell('Перед запуском sisampa отключи Lampa Studio и перезапусти Lampa');
            return;
        }
        start = true;
        window[name] = { version: version };
        // The legacy script uses this guard before injecting its global styles.
        window.lampa_studio = { version: version };
        installStyles();
        artLayer = element('div', 'sis-art');
        artLayer.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(artLayer, document.body.firstChild);
        registerSettings();
        app.Listener.follow('activity', function (event) {
            if (/^(start|destroy|resume)$/.test(event.type)) window.setTimeout(sync, 0);
        });
        app.Listener.follow('full', function (event) {
            if (/^compl?ete$|^complite$/.test(event.type)) window.setTimeout(sync, 0);
        });
        document.addEventListener('hover:focus', focusArtwork, true);
        document.addEventListener('focusin', focusArtwork, true);
        document.addEventListener('pointerover', focusArtwork, true);
        if (window.jQuery) window.jQuery(document).on('hover:focus.sisampa', focusArtwork);
        if (app.Head && app.Head.addIcon) app.Head.addIcon(icon, function () {
            if (prefs.enabled !== 'on' || state.kind !== 'home' || !state.banner) return enterSettings(name);
            if (/^(favorites|recommendations)$/.test(prefs.bannerSource)) {
                picker('Подборка', [{ title: 'Открыть фильм', value: 'open' }, { title: 'Следующий фильм', value: 'next' }],
                    function (item) {
                        if (item.value === 'open') openMovie(state.banner && state.banner.movie);
                        else { state.carouselIndex += 1; syncContent(); }
                    });
            } else openMovie(state.banner.movie);
        });
        applySettings();
    }

    function installStyles() {
        var style = element('style');
        style.id = 'sisampa-style';
        style.textContent = [
            ".sis-art,.sis-banner,.sis-film-logo{display:none}",
            ".sisampa.sis-art-owned .sis-art{display:block;position:fixed;inset:0;pointer-events:none;overflow:hidden;background:var(--sis-bg);z-index:1}",
            ".sisampa.sis-art-owned body .background,.sisampa.sis-art-owned [data-sis-page=film]>.full-start__background,.sisampa.sis-art-owned [data-sis-page=film] .full-start__background,.sisampa.sis-art-owned [data-sis-page=film] .full-start-new__background{visibility:hidden!important}",
            ".sisampa .sis-art .sis-frame{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 50%;opacity:1;transition:opacity var(--sis-speed) ease}",
            ".sisampa .sis-art .sis-frame-enter{opacity:0}",
            ".sisampa .sis-art:after{position:absolute;inset:0;content:'';background:linear-gradient(180deg,transparent 11%,var(--sis-bg) 100%),linear-gradient(0deg,rgba(0,0,0,var(--sis-shade)),rgba(0,0,0,var(--sis-shade)));pointer-events:none}",
            ".sisampa[data-sis-screen=film] .sis-art:after{background:linear-gradient(90deg,rgba(0,0,0,var(--sis-film-shade)),transparent 75%),linear-gradient(0deg,var(--sis-bg),transparent 37%)}",
            ".sisampa[data-sis-background=color]:not([data-sis-screen=film]) .sis-art canvas{transition:none}",
            ".sisampa.sis-art-owned .wrap__content,.sisampa.sis-art-owned .activity__body{background:transparent!important}",
            ".sisampa .sis-banner{display:flex;position:relative;align-items:flex-end;box-sizing:border-box;min-height:var(--sis-banner-height);margin:0 0 1.05em;color:var(--sis-text)}",
            ".sisampa .sis-banner-copy{position:relative;width:min(34em,66%);box-sizing:border-box;margin:0;padding:1.75em 0 .45em}",
            ".sisampa .sis-banner-title{margin:0 0 .22em;line-height:1.04;font-size:clamp(1.7em,4vw,3.8em);letter-spacing:-.042em;font-weight:650;text-wrap:balance}",
            ".sisampa .sis-banner-meta{color:var(--sis-accent);font-size:.86em;font-weight:600;letter-spacing:.04em}",
            ".sisampa .sis-banner-summary{max-width:31em;margin:.65em 0 0;line-height:1.42;color:var(--sis-text);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}",
            ".sisampa .sis-title-logo{display:none;width:auto;height:auto;max-width:85%;max-height:clamp(68px,13vh,175px);object-fit:contain;object-position:left bottom;margin:0 0 .55em}",
            ".sisampa .sis-title-logo.sis-logo-ready{display:block}",
            ".sisampa .sis-title-logo.sis-logo-ready+.sis-banner-title{display:none}",
            ".sisampa .sis-banner-art{display:none}",
            ".sisampa[data-sis-home=inline] .sis-banner{border:1px solid rgba(255,255,255,.12);border-radius:var(--sis-radius);background:var(--sis-surface);overflow:hidden}",
            ".sisampa[data-sis-home=inline] .sis-banner-copy{padding:1.3em 1.45em}",
            ".sisampa[data-sis-home=inline] .sis-banner-art[src]{display:block;position:absolute;right:0;top:0;width:72%;height:100%;object-fit:cover;object-position:center}",
            ".sisampa[data-sis-home=inline] .sis-banner:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,var(--sis-bg),transparent 100%);pointer-events:none}",
            ".sisampa[data-sis-home=inline] .sis-banner-copy{z-index:1}",
            ".sisampa[data-sis-header=flat] .head{background:transparent!important;box-shadow:none!important}",
            ".sisampa[data-sis-header=panel] .head{background:var(--sis-bg)!important;box-shadow:0 1px rgba(255,255,255,.12)!important}",
            ".sisampa[data-sis-header=flat] .head .head__action.focus,.sisampa[data-sis-header=panel] .head .head__action.focus{background:var(--sis-focus)!important;color:var(--sis-accent)!important;box-shadow:none!important}",
            ".sisampa:not([data-sis-menu=native]) .wrap__left .menu{color:var(--sis-text);border-radius:var(--sis-radius);background:var(--sis-bg)!important;padding-top:.45em;padding-bottom:.45em}",
            ".sisampa[data-sis-menu=line] .wrap__left .menu{background:var(--sis-surface)!important;border-right:1px solid rgba(255,255,255,.15);border-radius:0}",
            ".sisampa:not([data-sis-menu=native]) .wrap__left .menu__item.focus{background:var(--sis-focus)!important;color:var(--sis-accent)!important;box-shadow:inset 3px 0 var(--sis-accent)!important}",
            "body.settings--open .settings__content{isolation:isolate}",
            ".sisampa.sis-settings body.settings--open .settings__content,.sisampa.sis-settings .selectbox__content{background:var(--sis-bg)!important;color:var(--sis-text)!important;border-radius:var(--sis-radius)!important;opacity:1!important;filter:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:0 0 0 1px rgba(255,255,255,.13),0 12px 44px rgba(0,0,0,.4)!important}",
            ".sisampa.sis-settings body.settings--open .settings__body{background:var(--sis-bg)!important}",
            ".sisampa.sis-settings body.settings--open .settings-param,.sisampa.sis-settings .selectbox-item{padding-top:.68em;padding-bottom:.68em;border-radius:0!important;border:0!important;border-bottom:1px solid rgba(255,255,255,.08)!important;box-shadow:none!important;background:var(--sis-bg)!important;color:var(--sis-text)!important}",
            ".sisampa.sis-settings[data-sis-density=compact] .settings-param,.sisampa.sis-settings[data-sis-density=compact] .selectbox-item{padding-top:.42em;padding-bottom:.42em}",
            ".sisampa.sis-settings[data-sis-density=airy] .settings-param,.sisampa.sis-settings[data-sis-density=airy] .selectbox-item{padding-top:.9em;padding-bottom:.9em}",
            ".sisampa.sis-settings body.settings--open .settings-param.focus,.sisampa.sis-settings .selectbox-item.focus{background:var(--sis-focus)!important;color:var(--sis-text)!important;box-shadow:inset 3px 0 var(--sis-accent)!important}",
            ".sisampa.sis-settings .settings-param__descr,.sisampa.sis-settings .selectbox-item__subtitle{color:var(--sis-muted)!important}",
            ".sisampa .sis-setting-value{color:var(--sis-accent);display:block;margin-top:.18em;font-size:.81em;font-weight:500;line-height:1.22}",
            ".sisampa[data-sis-theme=archive] .items-line__title{font-size:1.03em;letter-spacing:.045em;font-weight:600}",
            ".sisampa[data-sis-theme=gallery] .items-line__title{font-size:1.22em;letter-spacing:-.027em;font-weight:650}",
            ".sisampa[data-sis-theme=lounge] .items-line__title{font-size:1.32em;letter-spacing:-.03em;font-weight:700}",
            ".sisampa [data-sis-page] .items-line__title{color:var(--sis-text)}",
            ".sisampa .card>.card__view{border-radius:var(--sis-radius)}",
            ".sisampa[data-sis-card-shape=square] .card>.card__view{border-radius:0}",
            ".sisampa[data-sis-card-shape=cut] .card>.card__view{border-radius:0;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}",
            ".sisampa[data-sis-card-shape=arch] .card>.card__view{border-radius:24% 24% .4em .4em}",
            ".sisampa[data-sis-card-caption=clean] .card>.card__title,.sisampa[data-sis-card-caption=clean] .card>.card__age{display:none}",
            ".sisampa[data-sis-card-caption=overlay] .card:not(.card--collection):not(.card--promo)>.card__title{position:absolute;left:.3em;right:.3em;bottom:.4em;padding:.95em .4em .35em;margin:0;color:#fff;background:linear-gradient(transparent,rgba(0,0,0,.77));border-radius:0 0 var(--sis-radius) var(--sis-radius);z-index:4;font-size:.89em}",
            ".sisampa[data-sis-card-caption=overlay] .card:not(.card--collection):not(.card--promo)>.card__age{display:none}",
            ".sisampa .card>.card__title{color:var(--sis-text);font-weight:620;line-height:1.18}",
            ".sisampa .card>.card__age{color:var(--sis-muted)}",
            ".sisampa[data-sis-badges=compact] .card .card__vote,.sisampa[data-sis-badges=compact] .card .card__quality,.sisampa[data-sis-badges=compact] .card .card__type,.sisampa[data-sis-badges=compact] .card .card__marker{font-size:.70em!important;font-weight:600!important;padding:.15em .38em!important;line-height:1.1!important;color:#fff;background:#22272e!important;border:0!important;border-radius:.32em!important}",
            ".sisampa[data-sis-badges=off] .card .card__vote,.sisampa[data-sis-badges=off] .card .card__quality,.sisampa[data-sis-badges=off] .card .card__type,.sisampa[data-sis-badges=off] .card .card__marker{display:none!important}",
            ".sisampa:not([data-sis-card-focus=native]) .card.focus>.card__view::after,.sisampa:not([data-sis-card-focus=native]) .card.hover>.card__view::after,.sisampa:not([data-sis-card-focus=native]) .card-episode.focus .full-episode::after,.sisampa:not([data-sis-card-focus=native]) .card-parser.focus .card-parser__view::after{content:'';position:absolute;inset:0;z-index:3;border:0!important;box-shadow:inset 0 0 0 2px var(--sis-accent)!important;border-radius:inherit;pointer-events:none}",
            ".sisampa[data-sis-card-focus=halo] .card.focus>.card__view::after,.sisampa[data-sis-card-focus=halo] .card.hover>.card__view::after,.sisampa[data-sis-card-focus=halo] .card-episode.focus .full-episode::after,.sisampa[data-sis-card-focus=halo] .card-parser.focus .card-parser__view::after{box-shadow:inset 0 0 0 1px var(--sis-accent),inset 0 0 .72em var(--sis-accent)!important}",
            ".sisampa[data-sis-card-focus=quiet] .card.focus>.card__view::after,.sisampa[data-sis-card-focus=quiet] .card.hover>.card__view::after{box-shadow:inset 0 -3px var(--sis-accent)!important}",
            ".sisampa[data-sis-card-focus=lift] .card>.card__view{transition:transform var(--sis-speed)}",
            ".sisampa[data-sis-card-focus=lift] .card.focus>.card__view,.sisampa[data-sis-card-focus=lift] .card.hover>.card__view{transform:translateY(-.21em)}",
            ".sisampa[data-sis-film-art=on] [data-sis-page=film] .full-start-new,.sisampa[data-sis-film-art=on] [data-sis-page=film] .full-start{background:transparent!important}",
            ".sisampa [data-sis-page=film] .full-start-new__right,.sisampa [data-sis-page=film] .full-start__right{font-size:var(--sis-film-scale);color:var(--sis-text)}",
            ".sisampa [data-sis-page=film] .full-descr,.sisampa [data-sis-page=film] .full-review,.sisampa [data-sis-page=film] .full-review-add{color:var(--sis-text)}",
            ".sisampa [data-sis-page=film] .full-review,.sisampa [data-sis-page=film] .full-review-add{background:var(--sis-surface);border-radius:var(--sis-radius)}",
            ".sisampa .sis-film-logo.sis-logo-ready{display:block;max-width:min(100%,520px);max-height:var(--sis-logo-height);width:auto;height:auto;object-fit:contain;object-position:left bottom;margin:0 0 .48em}",
            ".sisampa .sis-film-logo.sis-logo-ready+.full-start-new__title,.sisampa .sis-film-logo.sis-logo-ready+.full-start__title{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0)}",
            ".sisampa [data-sis-page=film] .full-start__button.selector{color:var(--sis-text)!important;background:var(--sis-surface)!important;border:0!important;box-shadow:none!important;border-radius:.53em!important}",
            ".sisampa[data-sis-action-material=pill] [data-sis-page=film] .full-start__button.selector{border-radius:999px!important}",
            ".sisampa[data-sis-action-material=glass] [data-sis-page=film] .full-start__button.selector{background:linear-gradient(150deg,rgba(255,255,255,.21),rgba(22,25,30,.82))!important;border:1px solid rgba(255,255,255,.25)!important;border-radius:.75em!important}",
            ".sisampa[data-sis-action-material=cut] [data-sis-page=film] .full-start__button.selector{clip-path:polygon(.45em 0,100% 0,100% calc(100% - .45em),calc(100% - .45em) 100%,0 100%,0 .45em);border-radius:0!important}",
            ".sisampa[data-sis-action-material=rail] [data-sis-page=film] .full-start__button.selector{box-shadow:inset 2px 0 var(--sis-accent)!important;border-radius:0 .4em .4em 0!important}",
            ".sisampa[data-sis-action-material=text] [data-sis-page=film] .full-start__button.selector{background:transparent!important}",
            ".sisampa [data-sis-page=film] .full-start__button.selector.focus,.sisampa [data-sis-page=film] .full-start__button.selector.hover{background:var(--sis-text)!important;color:var(--sis-bg)!important;box-shadow:none!important}",
            ".sisampa[data-sis-action-focus=ink] [data-sis-page=film] .full-start__button.selector.focus,.sisampa[data-sis-action-focus=ink] [data-sis-page=film] .full-start__button.selector.hover{background:transparent!important;color:var(--sis-accent)!important;text-shadow:0 0 .34em var(--sis-focus)}",
            ".sisampa:not([data-sis-facts=native]) [data-sis-page=facts].sis-facts-copy,.sisampa:not([data-sis-facts=native]) [data-sis-page=facts] .sis-facts-copy{box-sizing:border-box;max-width:58rem;margin-inline:auto;padding:1.65em 2em 2.4em;background:var(--sis-surface)!important;color:var(--sis-text)!important;border-radius:var(--sis-radius);line-height:1.65;font-size:1.03em}",
            ".sisampa:not([data-sis-facts=native]) [data-sis-page=facts].sis-has-facts .explorer__files-body .empty{display:none!important}",
            ".sisampa[data-sis-facts=wide] [data-sis-page=facts] .sis-facts-copy{max-width:78rem}",
            ".sisampa:not([data-sis-facts=native]) [data-sis-page=facts] .sis-facts-copy h2,.sisampa:not([data-sis-facts=native]) [data-sis-page=facts] .sis-facts-copy h3,.sisampa:not([data-sis-facts=native]) [data-sis-page=facts] .sis-facts-copy h4{margin:1.08em 0 .5em;color:var(--sis-accent);line-height:1.2;letter-spacing:-.025em}",
            ".sisampa:not([data-sis-facts=native]) [data-sis-page=facts] .sis-facts-copy p,.sisampa:not([data-sis-facts=native]) [data-sis-page=facts] .sis-facts-copy li{color:var(--sis-text)}",
            ".sisampa:not([data-sis-facts=native]) [data-sis-page=facts] .sis-facts-copy blockquote{margin:.8em 0;padding:.3em .85em;border-left:2px solid var(--sis-accent);background:var(--sis-focus);color:var(--sis-muted)}",
            ".sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz__aside,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-toolbar{background:var(--sis-bg)!important;color:var(--sis-muted)!important;border-radius:var(--sis-radius)}",
            ".sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-card,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .online-prestige{min-height:var(--sis-source-height)!important;box-sizing:border-box;background:var(--sis-surface)!important;color:var(--sis-text)!important;font-size:var(--sis-source-text);border-radius:var(--sis-radius)!important;border:0!important;box-shadow:none!important;overflow:hidden}",
            ".sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-card__thumb,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .online-prestige__img{width:var(--sis-source-thumb)!important;min-width:0!important;max-width:38%;flex:0 0 var(--sis-source-thumb)!important;min-height:0!important;border-radius:0}",
            ".sisampa[data-sis-source-thumb=\"0\"] [data-sis-page=sources] .skaz-card__thumb,.sisampa[data-sis-source-thumb=\"0\"] [data-sis-page=sources] .online-prestige__img{display:none}",
            ".sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-card__body,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .online-prestige__body{padding:.49em .75em!important;min-width:0}",
            ".sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-card__meta,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .online-prestige__info{color:var(--sis-muted)!important}",
            ".sisampa[data-sis-source-card=square] [data-sis-page=sources] .skaz-card,.sisampa[data-sis-source-card=square] [data-sis-page=sources] .online-prestige,.sisampa[data-sis-source-card=cut] [data-sis-page=sources] .skaz-card,.sisampa[data-sis-source-card=cut] [data-sis-page=sources] .online-prestige,.sisampa[data-sis-source-card=line] [data-sis-page=sources] .skaz-card,.sisampa[data-sis-source-card=line] [data-sis-page=sources] .online-prestige{border-radius:0!important}",
            ".sisampa[data-sis-source-card=cut] [data-sis-page=sources] .skaz-card,.sisampa[data-sis-source-card=cut] [data-sis-page=sources] .online-prestige{clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px)}",
            ".sisampa[data-sis-source-card=line] [data-sis-page=sources] .skaz-card,.sisampa[data-sis-source-card=line] [data-sis-page=sources] .online-prestige{background:transparent!important;border-bottom:1px solid rgba(255,255,255,.15)!important}",
            ".sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-card.focus,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .online-prestige.focus,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-chip.focus,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-btn.focus{background:var(--sis-focus)!important;color:var(--sis-text)!important;box-shadow:inset 3px 0 var(--sis-accent)!important}",
            ".sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .skaz-card.focus::after,.sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .online-prestige.focus::after{display:none!important}",
            ".sisampa:not([data-sis-source-card=native]) [data-sis-page=sources] .time-line>div{background:var(--sis-accent)!important}",
            ".sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-content,.sisampa[data-sis-tv=on] [data-sis-page=tv] .tvskaz{font-size:var(--sis-tv-scale);color:var(--sis-text)}",
            ".sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-menu,.sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-details,.sisampa[data-sis-tv=on] .iptv-hud__content{background:var(--sis-bg)!important;color:var(--sis-text)!important;border-radius:var(--sis-radius)}",
            ".sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-channel,.sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-channel__body,.sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-playlist-item{background:var(--sis-surface)!important;color:var(--sis-text)!important;border:0!important;border-radius:var(--sis-radius)!important}",
            ".sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-channel.focus,.sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-channel.focus .iptv-channel__body,.sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-menu .selector.focus{background:var(--sis-focus)!important;box-shadow:inset 0 0 0 2px var(--sis-accent)!important;color:var(--sis-text)!important}",
            ".sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-channel.focus::after,.sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-channel.focus .iptv-channel__body::after,.sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-menu .selector.focus::after{border:0!important;box-shadow:none!important}",
            ".sisampa[data-sis-tv=on] [data-sis-page=tv] .iptv-details__program{color:var(--sis-muted)}",
            ".sisampa:not([data-sis-player=native]) body .player-panel{color:var(--sis-text)}",
            ".sisampa:not([data-sis-player=native]) body .player-panel__body{background:linear-gradient(0deg,rgba(13,15,19,var(--sis-player-opacity)),transparent)!important;padding-bottom:.56em}",
            ".sisampa[data-sis-player=float] body .player-panel__body{margin:0 1.1em .72em;border-radius:var(--sis-radius);background:rgba(13,15,19,var(--sis-player-opacity))!important}",
            ".sisampa[data-sis-player=minimal] body .player-panel__body{background:none!important}",
            ".sisampa:not([data-sis-player=native]) body .player-panel .button.selector{box-sizing:border-box;min-width:var(--sis-player-button)!important;min-height:var(--sis-player-button)!important;height:var(--sis-player-button)!important;padding:0 .35em!important;color:var(--sis-text)!important;background:var(--sis-surface)!important;border-radius:var(--sis-radius)!important;box-shadow:none!important;border:0!important}",
            ".sisampa:not([data-sis-player=native]) body .player-panel .button.selector svg{width:var(--sis-player-icon)!important;height:var(--sis-player-icon)!important;flex-shrink:0}",
            ".sisampa:not([data-sis-player=native]) body .player-panel .player-panel__playpause.button.selector{min-width:var(--sis-player-play)!important;width:var(--sis-player-play)!important;min-height:var(--sis-player-play)!important;height:var(--sis-player-play)!important;border-radius:999px!important}",
            ".sisampa[data-sis-player-shape=circle]:not([data-sis-player=native]) body .player-panel .button.selector{border-radius:999px!important}",
            ".sisampa[data-sis-player-shape=square]:not([data-sis-player=native]) body .player-panel .button.selector{border-radius:3px!important}",
            ".sisampa:not([data-sis-player=native]) body .player-panel .button.selector.focus{background:var(--sis-text)!important;color:var(--sis-bg)!important}",
            ".sisampa:not([data-sis-player=native]) body .player-panel .player-panel__timeline{height:var(--sis-player-track)!important;background:rgba(255,255,255,.22)!important;border:0!important;box-shadow:none!important}",
            ".sisampa:not([data-sis-player=native]) body .player-panel .player-panel__position,.sisampa:not([data-sis-player=native]) body .player-panel .player-panel__position>div::after{background:var(--sis-accent)!important;border:0!important}",
            ".sisampa:not([data-sis-player=native]) body .player-panel .player-panel__peding{background:rgba(255,255,255,.31)!important}",
            ".sisampa:not([data-sis-player=native]) body .player-panel__time,.sisampa:not([data-sis-player=native]) body .player-info__name,.sisampa:not([data-sis-player=native]) body .player-info__values{font-size:var(--sis-player-text)!important;color:var(--sis-text)!important}",
            ".sisampa[data-sis-player-info=off]:not([data-sis-player=native]) body .player-info__values{display:none!important}",
            "@media(min-width:1500px){.sisampa .sis-banner-copy{width:37em}}",
            "@media(max-width:720px){.sisampa .sis-banner-copy{width:83%}.sisampa:not([data-sis-facts=native]) [data-sis-page=facts] .sis-facts-copy{padding:1em}.sisampa .sis-banner-summary{-webkit-line-clamp:2}}",
            "@media(prefers-reduced-motion:reduce){.sisampa .sis-art .sis-frame,.sisampa .card>.card__view{transition:none!important}}"
        ].join('\n');
        document.head.appendChild(style);
    }

    if (window.appready) boot();
    else if (app.Listener) app.Listener.follow('app', function (event) { if (event.type === 'ready') boot(); });
}());
