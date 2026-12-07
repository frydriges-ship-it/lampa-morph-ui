/*!
 * Lampa Studio 3.8.0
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

    // Background, surface, accent, secondary accent, text, veil mix, panel opacity.
    var themes = {
        slate: ['#0B0E14', '#182330', '#8AD2FF', '#A8BDDC', '#F3F8FF', .10, 87],
        paper: ['#16120F', '#34281F', '#FFC078', '#DBAD85', '#FFF4E7', .09, 91],
        arcade: ['#0D0B16', '#241C38', '#CA97FF', '#68E1CF', '#F8F1FF', .11, 86],
        polar: ['#0A1214', '#142729', '#A0EFE4', '#88C8F6', '#F2FFFD', .10, 88],
        noir: ['#080809', '#222225', '#EEEEF0', '#C7CDD4', '#FAFAFA', .05, 93],
        garnet: ['#150C10', '#32202B', '#FFA8B5', '#FABE91', '#FFF1F5', .10, 90],
        grove: ['#0C140D', '#1C2A1D', '#C7E78C', '#AAC9A6', '#F2FAED', .09, 90],
        cobalt: ['#080E21', '#1A2444', '#94A9FF', '#B4C7FF', '#F0F3FF', .12, 88]
    };
    var themeNames = { slate: 'Сланец', paper: 'Тёплый кинозал', arcade: 'Ультрафиолет', polar: 'Полярное стекло',
        noir: 'Нуар', garnet: 'Гранат', grove: 'Еловый зал', cobalt: 'Кобальтовый экран' };
    var themeAliases = { graphite: 'slate', ocean: 'polar', cinema: 'paper', emerald: 'grove', ice: 'slate',
        amber: 'paper', cherry: 'garnet', violet: 'arcade', olive: 'grove', obsidian: 'noir', ink: 'arcade',
        spruce: 'grove', midnight: 'cobalt', ember: 'paper', mono: 'noir', sunset: 'paper', rose: 'garnet',
        neon: 'arcade', mint: 'grove', lime: 'grove', saffron: 'paper', glacier: 'polar', berry: 'garnet',
        copper: 'paper', petrol: 'polar', indigo: 'cobalt', cream: 'paper' };

    function rgbChannels(color) {
        var value = color.slice(1);
        if (value.length === 3) value = value.replace(/./g, '$&$&');
        return [0, 2, 4].map(function (offset) { return parseInt(value.slice(offset, offset + 2), 16); });
    }

    function mixColors(first, second, weight) {
        var from = rgbChannels(first);
        var to = rgbChannels(second);
        return from.map(function (value, index) {
            return Math.round(value * (1 - weight) + to[index] * weight);
        }).join(',');
    }

    function applyThemeSurfaces(colors) {
        var profile = themes[settings.palette];
        var mode = member(themeModes, settings.themeMode, 'cinema');
        var strength = number(settings.themeIntensity, 0, 100, 55) / 100;
        var accent = rgbChannels(colors[2]).join(',');
        var companion = mode === 'split' ? profile[3] : colors[2];
        var companionRgb = rgbChannels(companion).join(',');
        var surfaceWeight = mode === 'ink' ? .14 * strength : mode === 'split' ? .05 * strength : 0;
        var scene = mixColors(colors[0], companion, mode === 'mono' ? 0 : .35 * strength);
        var glass = mixColors(colors[1], companion, surfaceWeight);
        var focus = mixColors(colors[1], colors[2], .66 + .24 * strength);
        root.setAttribute('data-ls-theme-mode', mode);
        root.style.setProperty('--ls-theme-companion', companion);
        root.style.setProperty('--ls-companion-rgb', companionRgb);
        root.style.setProperty('--ls-theme-intensity', String(strength));
        root.style.setProperty('--ls-theme-panel-hi', 'rgb(' + mixColors(colors[1], companion, Math.min(.5, surfaceWeight + .1 + strength * .12)) + ')');
        var configured = read('panelOpacity', null);
        var panelOpacity = configured === null || configured === undefined || configured === '' ? profile[6] :
            number(configured, 0, 100, profile[6]);
        settings.panelOpacity = panelOpacity;
        root.style.setProperty('--ls-menu-alpha', number(settings.menuOpacity, -1, 100, -1) < 0 ?
            panelOpacity / 100 : number(settings.menuOpacity, 0, 100, 92) / 100);
        root.style.setProperty('--ls-menu-fill', 'rgba(' + glass + ',var(--ls-menu-alpha))');
        root.style.setProperty('--ls-chip-fill', 'rgb(' + mixColors(colors[1], colors[2], .24) + ')');
        root.style.setProperty('--ls-theme-text', profile[4]);
        root.style.setProperty('--ls-playback-rgb', mixColors(colors[0], colors[1], .58));
        root.style.setProperty('--ls-player-alpha', number(settings.playerOpacity, 20, 100, 80) / 100);
        root.style.setProperty('--ls-player-size', number(settings.playerSize, 75, 135, 100) + '%');
        root.style.setProperty('--ls-source-height', number(settings.sourceHeroSize, 8, 18, 12) + 'em');
        root.style.setProperty('--ls-player-track', number(settings.playerTimeline, 3, 12, 6) + 'px');
        root.style.setProperty('--ls-theme-secondary', mode === 'split' ? companion : 'rgb(' + mixColors(profile[4], colors[1], .23) + ')');
        root.style.setProperty('--ls-scene-tint', 'rgb(' + scene + ')');
        root.style.setProperty('--ls-scene-rgb', scene);
        root.style.setProperty('--ls-panel-alpha', panelOpacity / 100);
        root.style.setProperty('--ls-panel-fill', 'rgba(' + glass + ',var(--ls-panel-alpha))');
        root.style.setProperty('--ls-accent-rgb', accent);
        root.style.setProperty('--ls-glass-accent', 'rgba(' + companionRgb + ',' + (.12 + strength * .21) + ')');
        root.style.setProperty('--ls-theme-edge', 'rgba(' + accent + ',.38)');
        root.style.setProperty('--ls-focus-fill', 'rgb(' + focus + ')');
        var light = focus.split(',').map(Number).map(function (value) {
            var channel = value / 255;
            return channel <= .04045 ? channel / 12.92 : Math.pow((channel + .055) / 1.055, 2.4);
        });
        var luminance = .2126 * light[0] + .7152 * light[1] + .0722 * light[2];
        root.style.setProperty('--ls-focus-ink', luminance > .179 ? '#080910' : '#FFFFFF');
    }

    var shapes = { radius: 'Свой радиус', square: 'Прямоугольник', soft: 'Мягкий квадрат', pill: 'Капсула' };
    var themeModes = { cinema: 'Кинозал · нейтральные панели', ink: 'Чернила · цветные панели', split: 'Два акцента · разные роли', mono: 'Монохром · один цвет фокуса' };
    var buttonStyles = { solid: 'Заливка', outline: 'Контур', glass: 'Чистое стекло', frost: 'Матовое стекло', edge: 'Световой кант', soft: 'Мягкий матовый', contrast: 'Контрастная капсула', minimal: 'Минимализм', cinema: 'Градиент', carbon: 'Матовый рельеф', underline: 'Нижняя линия', quiet: 'Приглушённая заливка', pearl: 'Перламутровая капсула', obsidian: 'Обсидиановый блок',
        frostTile: 'Матовое стекло · плитка', clearPill: 'Прозрачное стекло · капсула', chamfer: 'Металл · срезанные углы',
        wire: 'Проволочный контур', enamel: 'Эмаль', offset: 'Печатный рельеф', rail: 'Акцентная грань', bare: 'Только иконка и текст' };
    var packs = { native: 'Штатные', line: 'Контурные', badge: 'В плашках' };
    var visibility = { inherit: 'По общим настройкам', show: 'Показать', hide: 'Скрыть' };
    var posterLayouts = { classic: 'Под постером', overlay: 'Поверх постера', editorial: 'Подпись на панели', framed: 'Постер в рамке', clean: 'Только постер', compact: 'Компактная подпись', duotone: 'Акцентная подложка', capsule: 'Мягкий контур' };
    var defaults = {
        enabled: true, palette: 'slate', themeMode: 'cinema', themeIntensity: '55', design: 'editorial', buttonFocus: 'fill', sideShape: 'rounded', sideMaterial: 'theme',
        playerSkin: 'cinema', playerSize: '100', playerTimeline: '6', playerOpacity: '80', playerInfo: true,
        sourceSkin: 'showcase', sourceDensity: 'normal', sourceHeroSize: '12', bannerLayout: 'card', cardShape: 'round',
        filmMotion: 'rise', activationMotion: 'press', background: '', surface: '', accent: '',
        radius: '18', controlRadius: '12', focus: 'lift', motion: '180',
        banner: 'focus', bannerHeight: 'normal', bannerImage: '', bannerTitle: '', bannerText: '',
        posters: 'overlay', year: true, score: true, layout: 'cinematic',
        detailPoster: true, detailScore: true, detailBackdrop: true, tagline: true, reactions: true,
        description: true, buttonStyle: 'glass', playShape: 'pill', iconPack: 'native', loader: 'ring',
        focusStrength: '60', panel: 'floating', frame: 'accent', bannerArt: 'both',
        bannerFit: 'cover', bannerPosition: 'center', bannerWidth: 'wide', bannerAlign: 'left',
        bannerTint: '35', bannerPosterShape: 'portrait', bannerPosterRadius: '12', bannerPosterBorder: '2', menuOpacity: '-1', bannerSynopsis: true, bannerMeta: true, filmTitle: 'auto',
        filmSummary: true, panelOpacity: '92', actionIcons: 'label', font: 'system',
        homeBackdrop: 'frame', homeImage: '', homeShade: '35', tabBackdrop: true, focusMove: 'inherit', focusMoveStrength: '60',
        glowLoad: 'low', pulseLoad: 'once', filmAlign: 'left', filmVertical: 'bottom', logoAlign: 'left',
        logoWidth: '60', filmShade: '22', filmGradient: '82', filmScale: '100',
        uiScale: '100', textScale: '100', headerScale: '100', settingsFirst: true,
        bannerOpacity: '100', carouselLimit: '40', carouselSpeed: '8', carouselMotion: 'fade', filmCorner: 'top',
        logoScale: '120', taglineScale: '85', summaryScale: '100', badgeScale: '100', buttonScale: '100'
    };
    var icons = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="4"/><path d="M3 9h18m-12 0v11"/></svg>';

    var settingsSection = id;
    var alignNames = { left: 'Слева', center: 'По центру', right: 'Справа' };
    var verticalNames = { top: 'Сверху', middle: 'По центру', bottom: 'Снизу' };
    var motionTypes = { inherit: 'По эффекту', still: 'Без движения', zoom: 'Приближение', lift: 'Подъём',
        tilt: 'Наклон', float: 'Подъём и приближение', shrink: 'Уменьшение' };
    var fontNames = { system: 'Системный', inter: 'Inter', golos: 'Golos Text', roboto: 'Roboto',
        noto: 'Noto Sans', ubuntu: 'Ubuntu', manrope: 'Manrope', montserrat: 'Montserrat',
        arimo: 'Arimo', rubik: 'Rubik', plex: 'IBM Plex Sans' };
    var sections = { theme: 'Стиль интерфейса', home: 'Главная и карусель', homeback: 'Фон каталога', catalog: 'Карточки и выделение',
        film: 'Карточка фильма', controls: 'Кнопки и иконки', playback: 'Плеер и источники', side: 'Боковое меню', header: 'Верхняя панель' };
    var glyphs = {
        play: ['Воспроизведение', 'M8 5l12 7-12 7z'], stream: ['Онлайн', 'M3 5h18v13H3z M9 21h6m-5-13 6 3.5-6 3.5z'],
        trailer: ['Трейлер', 'M3 7h18v13H3zM3 7l2-4h16l-2 4M8 3l2 4m4-4 2 4'],
        bookmark: ['Закладка', 'M6 4h12v16l-6-4-6 4z'],
        heart: ['Сердце', 'M12 20S3 15 3 9a4 4 0 018-1 4 4 0 018 1c0 6-7 11-7 11z'],
        bell: ['Колокольчик', 'M5 17h14l-2-3V9a5 5 0 00-10 0v5z M10 20h4'],
        more: ['Три точки', 'M4 12h1m6 0h1m6 0h1'],
        download: ['Загрузка', 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5'],
        home: ['Дом', 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10'],
        settings: ['Настройки', 'M5 5h14M5 12h14M5 19h14M9 3v4m7 3v4m-6 3v4'],
        grid: ['Каталог', 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z'],
        search: ['Поиск', 'M10 4a6 6 0 100 12 6 6 0 000-12zm5 11 5 5'],
        star: ['Звезда', 'M12 3l3 6 6 1-4.5 4.5 1 6L12 18l-5.5 2.5 1-6L3 10l6-1z'],
        circlePlay: ['Пуск в круге', 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0zM10 8l6 4-6 4z'],
        projector: ['Кинокамера', 'M3 7h12v10H3zM15 10l6-3v10l-6-3'],
        headphones: ['Наушники', 'M4 13v-2a8 8 0 0 1 16 0v2M4 12h4v7H4zM16 12h4v7h-4z'],
        folder: ['Папка', 'M3 6h7l2 3h9v10H3z'],
        list: ['Список', 'M4 6h1m4 0h11M4 12h1m4 0h11M4 18h1m4 0h11'],
        history: ['История', 'M3 12a9 9 0 1 1 3 6M3 5v7h7m2-5v5l4 2'],
        cloud: ['Облако', 'M6 18a4 4 0 0 1 0-8 6 6 0 0 1 11-2 5 5 0 0 1 0 10z'],
        bookmarkAdd: ['Добавить закладку', 'M6 4h12v16l-6-4-6 4zM12 7v6M9 10h6'],
        eye: ['Глаз', 'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0z'],
        calendar: ['Календарь', 'M4 6h16v15H4zM4 10h16M8 3v5m8-5v5'],
        clock: ['Часы', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zm-9-5v5l3 2'],
        screen: ['Экран', 'M3 5h18v13H3zM8 21h8m-4-3v3'],
        layers: ['Слои', 'M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5'],
        spark: ['Искра', 'M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z'],
        person: ['Профиль', 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0zM4 21a8 8 0 0 1 16 0'],
        globe: ['Глобус', 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM3 12h18M12 3c5 4 5 14 0 18-5-4-5-14 0-18z']
    };
    var iconPackLabels = { online: 'Онлайн и просмотр', favorite: 'Избранное и коллекции',
        anime: 'Аниме', navigation: 'Навигация и действия' };
    var iconPackIcons = {
        online: ['stream', 'circlePlay', 'projector', 'screen', 'play', 'trailer', 'onlineCast', 'onlineLive', 'onlineTicket', 'onlineQueue'],
        favorite: ['bookmark', 'bookmarkAdd', 'heart', 'star', 'folder', 'favoriteStack', 'favoriteHeartFolder', 'favoriteFlag', 'favoritePin', 'favoriteMedal'],
        anime: ['animeFox', 'animeCat', 'animeMoon', 'animeFan', 'animeFlower', 'animePlanet', 'animeTorii', 'animeMask', 'animeWand', 'animeSpark'],
        navigation: ['home', 'search', 'list', 'grid', 'history', 'clock', 'calendar', 'person', 'globe', 'layers']
    };
    var extraGlyphs = {
        onlineCast: ['Трансляция', 'M3 5h18v13h-7M3 12a6 6 0 016 6M3 15a3 3 0 013 3M3 18h.1'],
        onlineLive: ['Прямой эфир', 'M12 12h.1M7 7a7 7 0 000 10m10 0a7 7 0 000-10M4 4a11 11 0 000 16m16 0a11 11 0 000-16'],
        onlineTicket: ['Билет', 'M3 6h18v4a2 2 0 000 4v4H3v-4a2 2 0 000-4zM10 9l5 3-5 3z'],
        onlineQueue: ['Список просмотра', 'M3 5h11M3 10h11M3 15h7m3-2 7 4-7 4z'],
        favoriteStack: ['Коллекция вкладок', 'M5 3h12v17l-6-4-6 4zM20 6v14'],
        favoriteHeartFolder: ['Любимая папка', 'M3 6h7l2 3h9v10H3zM12 16s-4-2-2-4c1-1 2 0 2 0s1-1 2 0c2 2-2 4-2 4z'],
        favoriteFlag: ['Флажок', 'M5 21V4m0 1h14l-2 4 2 4H5'],
        favoritePin: ['Булавка', 'M9 4h6v4l3 4v2H6v-2l3-4zM12 14v7'],
        favoriteMedal: ['Медаль', 'M8 3l2 6m6-6-2 6m4 6a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM12 12v6m-3-3h6'],
        animeFox: ['Лисий силуэт', 'M3 4l5 4h8l5-4v9l-3 5-6 3-6-3-3-5zM7 13h2m6 0h2m-6 4h2'],
        animeCat: ['Кот', 'M4 11V5l5 4h6l5-4v6a8 8 0 0 1-16 0zM8 13h.1m8 0h.1M10 17h4'],
        animeMoon: ['Полумесяц', 'M18 16A8 8 0 0 1 8 6a8 8 0 1 0 10 10zm1-12v5m-2.5-2.5h5'],
        animeFan: ['Веер', 'M3 13a11 11 0 0 1 18 0l-9 7zM7 9l5 11m0-14v14m5-11-5 11'],
        animeFlower: ['Сакура', 'M12 10C7 7 9 2 12 4c3-2 5 3 0 6zm2 2c1-5 7-5 6-1 3 3-2 6-6 1zm-1 2c5 0 6 6 2 6-3 4-6-2-2-6zm-2 0c4 4 0 10-2 6-4 0-3-6 2-6zm-1-2c-4 5-9 2-6-1-1-4 5-4 6 1z'],
        animePlanet: ['Планета', 'M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM3 16c3 2 18-5 18-8 0-1-2-1-4 0m-9 5c-3 1-5 3-5 3z'],
        animeTorii: ['Ворота', 'M3 5c6 2 12 2 18 0M5 10h14m-12-4v15m10-15v15M12 7v3'],
        animeMask: ['Маска', 'M4 8l8 3 8-3v6l-4 5H8l-4-5zM7 13h3m4 0h3'],
        animeWand: ['Жезл', 'M4 20l10-10 3 3L7 23zM17 3v6m-3-3h6m-2 11v4m-2-2h4'],
        animeSpark: ['Две искры', 'M8 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zm10 8l1.5 3.5L23 16l-3.5 1.5L18 21l-1.5-3.5L13 16l3.5-1.5z']
    };
    Object.keys(extraGlyphs).forEach(function (key) { glyphs[key] = extraGlyphs[key]; });

    function preferredIconPack(key) {
        if (/anime|cartoon|аниме/i.test(key)) return 'anime';
        if (/book|fav|like|look|scheduled|избран/i.test(key)) return 'favorite';
        if (/play|online|stream|trailer|torrent|video|watch|смотреть|онлайн/i.test(key)) return 'online';
        return 'navigation';
    }

    function chooseIconPack(title, key, selected, apply, back) {
        var preferred = preferredIconPack(key);
        var packs = [preferred].concat(Object.keys(iconPackIcons).filter(function (name) { return name !== preferred; }));
        var options = [
            { title: 'Штатная иконка', value: 'native', selected: selected === 'native' }
        ];
        packs.forEach(function (name) {
            options.push({ title: iconPackLabels[name] + ' · 10 вариантов', value: name,
                template: 'selectbox_icon', icon: glyphMarkup(iconPackIcons[name][0]) });
        });
        selectMenu(title, options, function (item) {
            if (item.value === 'native') { apply('native'); return; }
            selectMenu(iconPackLabels[item.value], iconPackIcons[item.value].map(function (icon) {
                return { title: glyphs[icon][0], value: icon, selected: icon === selected,
                    template: 'selectbox_icon', icon: glyphMarkup(icon) };
            }), function (icon) { apply(icon.value); }, function () { chooseIconPack(title, key, selected, apply, back); });
        }, back);
    }

    var filmActions = [
        ['.button--play', 'play', 'Смотреть', 'play'], ['.button--book', 'book', 'Избранное', 'bookmark'],
        ['.button--reaction', 'reaction', 'Реакции', 'heart'], ['.button--subscribe', 'subscribe', 'Подписка', 'bell'],
        ['.button--options', 'options', 'Ещё', 'more'], ['.view--online', 'online', 'Онлайн', 'stream'],
        ['.view--trailer', 'trailer', 'Трейлер', 'trailer'], ['.view--torrent', 'torrent', 'Торренты', 'download']
    ];

    function inherited(values) {
        var result = { inherit: 'По общим настройкам' };
        Object.keys(values).forEach(function (key) { result[key] = values[key]; });
        return result;
    }

    function filmValue(stored, key) {
        return stored[key] === undefined || stored[key] === 'inherit' ? settings[key] : stored[key];
    }

    function applyFilmShade(page, shade, gradient) {
        var opacity = number(gradient, 0, 100, 82) / 100;
        page.body.style.setProperty('--ls-film-shade', String(number(shade, 0, 100, 22) / 100));
        page.body.style.setProperty('--ls-film-gradient', String(opacity));
        page.body.style.setProperty('--ls-film-gradient-mid', String(opacity * .46));
        if (filmPlane && activeFilmPlanePage === page) copyFilmShade(page);
    }

    function copyFilmShade(page) {
        ['--ls-film-shade', '--ls-film-gradient', '--ls-film-gradient-mid'].forEach(function (name) {
            filmPlane.style.setProperty(name, page.body.style.getPropertyValue(name));
        });
    }

    function nativeBackdrop(container, movie) {
        var art = container.querySelector('img.full-start__background, img.full-start-new__background');
        var candidate = renderedImage(art);
        if (!candidate || !movie) return '';
        var ownArt = [movie.backdrop_path, movie.background_image, movie.backdrop, movie.backdrop_url].filter(Boolean);
        return ownArt.some(function (path) {
            var tail = String(path).split(/[?#]/)[0].split('/').pop();
            return tail && candidate.split(/[?#]/)[0].split('/').pop() === tail;
        }) ? candidate : '';
    }

    var currentSection = 'root';

    var sectionFocus = {};

    function openSection(key, targetIndex) {
        if (!app.Settings || !app.Settings.create || !owns(sections, key)) return;
        var name = id + '_' + key;
        if (currentSection !== 'root' && currentSection !== key) rememberSectionFocus();
        currentSection = key;
        var index = targetIndex === undefined ? sectionFocus[key] || 0 : targetIndex;
        app.Settings.create(name, { last_index: index, onBack: function () {
            app.Settings.create(id);
        } });
    }

    var carouselIndex = 0;
    var carouselTimer;
    var carouselCard;
    var carouselShortcut;
    var reloadShortcut;
    var lastBannerCard;
    var carouselModes = { favorites: true, recommendations: true };
    var headerLabels = { search: 'Поиск', settings: 'Настройки Lampa', bell: 'Уведомления',
        broadcast: 'Трансляция', reload: 'Перезагрузить Lampa', fullscreen: 'Полный экран', profile: 'Профиль',
        time: 'Часы и дата', markers: 'Индикаторы', title: 'Заголовок экрана', menu: 'Кнопка меню', logo: 'Логотип' };

    function usableCard(card) {
        return card && card.id && (card.name || card.title) && !card.adult && !card.blocked && !card.lgbt && !card.profile_path;
    }

    function carouselCards(row) {
        var entries = [];
        if (settings.banner === 'favorites' && app.Favorite && app.Favorite.get) {
            ['book', 'like', 'scheduled', 'look'].forEach(function (type) {
                try { entries = entries.concat(app.Favorite.get({ type: type }) || []); } catch (error) {}
            });
        }
        if (settings.banner === 'recommendations' && row) {
            var rows = Array.prototype.slice.call(home.querySelectorAll('.items-line'));
            var recommended = rows.filter(function (line) {
                return /рекоменд|понрав|recommend/i.test((line.querySelector('.items-line__title') || {}).textContent || '');
            });
            var sources = recommended.length ? recommended : rows;
            sources.forEach(function (line) {
                entries = entries.concat(Array.prototype.map.call(line.querySelectorAll('.card'), cardData));
            });
        }
        var seen = {};
        return entries.filter(function (card) {
            if (!usableCard(card)) return false;
            var key = mediaKey(card);
            if (owns(seen, key)) return false;
            seen[key] = true;
            return true;
        }).slice(0, number(settings.carouselLimit, 16, 80, 40));
    }

    function openBannerCard(card) {
        if (!usableCard(card) || !app.Activity || !app.Activity.push) return;
        var tv = Boolean(card.first_air_date || card.original_name || card.media_type === 'tv' || card.number_of_seasons);
        app.Activity.push({ component: 'full', id: card.id, card: card,
            method: tv ? 'tv' : 'movie', source: card.source || 'tmdb' });
    }

    function stepCarousel(amount) {
        if (!home) return;
        var row = home && home.querySelector('.items-line');
        var cards = carouselCards(row);
        if (!cards.length) { scheduleCarousel(); return; }
        carouselIndex = ((carouselIndex + amount) % cards.length + cards.length) % cards.length;
        renderBanner();
        scheduleCarousel();
    }

    function scheduleCarousel() {
        window.clearTimeout(carouselTimer);
        var seconds = number(settings.carouselSpeed, 0, 20, 8);
        if (!home || !carouselModes[settings.banner] || !seconds) return;
        carouselTimer = window.setTimeout(function tick() {
            if (home && !/settings|select|modal|player|studio_carousel/.test(controllerName() || '')) stepCarousel(1);
            else scheduleCarousel();
        }, seconds * 1000);
    }

    function showCarouselList() {
        if (!home) return;
        var row = home.querySelector('.items-line');
        var cards = carouselCards(row);
        if (!cards.length) { notice('В карусели пока нет фильмов'); return; }
        var commands = [
            { title: 'Предыдущий слайд', direction: -1 },
            { title: 'Следующий слайд', direction: 1 }
        ];
        selectMenu('Карусель · открыть фильм', commands.concat(cards.map(function (card, index) {
            return { title: plain(card.title || card.name, 100), value: card, selected: index === carouselIndex };
        })), function (item) {
            if (item.direction) {
                stepCarousel(item.direction);
                showCarouselList();
            } else openBannerCard(item.value);
        });
    }

    function syncCarouselShortcut() {
        if (!app.Head || !app.Head.addIcon) return;
        var show = Boolean(home && carouselModes[settings.banner]);
        if (show && !carouselShortcut) {
            carouselShortcut = node(app.Head.addIcon(glyphMarkup('layers'), function () {
                if (carouselCard) enterCarousel();
                else showCarouselList();
            }));
            if (carouselShortcut) {
                carouselShortcut.classList.add('ls-carousel-shortcut');
                carouselShortcut.setAttribute('aria-label', 'Карусель');
                carouselShortcut.setAttribute('title', 'Карусель');
            }
        }
        if (carouselShortcut) {
            toggle(carouselShortcut, 'hide', !show);
            toggle(carouselShortcut, 'selector', show);
            if (show) arrangeHeader();
        }
    }

    function headerItems() {
        var header = document.querySelector('.head');
        if (!header) return [];
        var fields = [
            ['title', '.head__title'], ['time', '.head__time'], ['markers', '.head__markers'],
            ['menu', '.head__menu-icon'], ['logo', '.head__logo-icon']
        ];
        var result = fields.map(function (entry) {
            return { key: entry[0], el: header.querySelector(entry[1]), group: 'bar' };
        }).filter(function (entry) { return entry.el; });
        var keys = {};
        Array.prototype.forEach.call(header.querySelectorAll('.head__actions .head__action:not(.ls-carousel-shortcut)'), function (el, index) {
            var use = el.querySelector('use');
            var symbol = use && (use.getAttribute('href') || use.getAttribute('xlink:href'));
            var cls = (el.className.match(/\b(?:open|item|full)--[\w-]+/) || [])[0];
            var key = el.lsHeaderKey || (symbol || cls || 'action-' + index).replace(/^#sprite-|^(?:open|item|full)--/, '');
            if (owns(keys, key)) key += '-' + index;
            keys[key] = true;
            el.lsHeaderKey = key;
            result.push({ key: key, el: el, group: 'actions' });
        });
        return result;
    }

    function arrangeHeader() {
        var config = read('header_items', {}) || {};
        var head = document.querySelector('.head');
        if (!head) return;
        var actions = head.querySelector('.head__actions');
        if (!actions) return;
        if (settings.enabled && !reloadShortcut && app.Head && app.Head.addIcon) {
            reloadShortcut = node(app.Head.addIcon(
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 5v5h-5m5-.3a8 8 0 1 0 .1 4.7"/></svg>',
                function () {
                    selectMenu('Перезагрузить Lampa?', [
                        { title: 'Отмена', value: 'cancel' }, { title: 'Перезагрузить', value: 'reload' }
                    ], function (item) { if (item.value === 'reload') window.location.reload(); });
                }));
            if (reloadShortcut) {
                reloadShortcut.lsHeaderKey = 'reload';
                reloadShortcut.classList.add('ls-reload-shortcut');
                reloadShortcut.setAttribute('title', headerLabels.reload);
                reloadShortcut.setAttribute('aria-label', headerLabels.reload);
            }
        }
        var zones = {};
        ['left', 'center', 'right'].forEach(function (key) {
            var zone = actions.querySelector('.ls-head-zone-' + key);
            if (!zone && settings.enabled) {
                zone = element('div', 'ls-head-zone ls-head-zone-' + key);
                actions.appendChild(zone);
            }
            zones[key] = zone;
        });
        toggle(head, 'ls-head-zones', settings.enabled);
        headerItems().forEach(function (entry) {
            var el = entry.el;
            var item = settings.enabled && owns(config, entry.key) ? config[entry.key] : { hidden: !settings.enabled && entry.key === 'reload' };
            if (!el.lsHeaderBase) {
                var anchor = document.createComment('studio header item');
                el.parentNode.insertBefore(anchor, el);
                el.lsHeaderBase = { order: el.style.order, size: el.style.fontSize, anchor: anchor };
            }
            el.style.order = item.rank === undefined ? el.lsHeaderBase.order : String(number(item.rank, -20, 20, 0));
            el.style.fontSize = item.size === undefined ? el.lsHeaderBase.size : number(item.size, 60, 150, 100) + '%';
            var position = member(alignNames, item.position, entry.group === 'actions' ? 'right' : '');
            if (settings.enabled && zones[position]) {
                if (el.parentNode !== zones[position]) zones[position].appendChild(el);
            } else {
                var anchor = el.lsHeaderBase.anchor;
                if (anchor.parentNode && el.previousSibling !== anchor) {
                    anchor.parentNode.insertBefore(el, anchor.nextSibling);
                }
            }
            if (position && settings.enabled) el.setAttribute('data-ls-head-position', position);
            else el.removeAttribute('data-ls-head-position');
            toggle(el, 'ls-header-hidden', Boolean(item.hidden));
            if (item.hidden && el.classList.contains('selector')) {
                el.lsHeaderSelector = true;
                el.classList.remove('selector');
            } else if (!item.hidden && el.lsHeaderSelector) {
                el.classList.add('selector');
                el.lsHeaderSelector = false;
            }
            var icon = el.querySelector('.ls-header-icon');
            if (item.icon && item.icon !== 'native' && !icon) {
                icon = element('span', 'ls-header-icon');
                el.insertBefore(icon, el.firstChild);
            }
            if (icon && icon.lsGlyph !== item.icon) {
                icon.lsGlyph = item.icon;
                icon.innerHTML = glyphMarkup(item.icon);
            }
            toggle(el, 'ls-header-replaced', Boolean(glyphMarkup(item.icon)));
        });
        if (carouselShortcut) {
            var shortcutZone = settings.enabled && zones.right ? zones.right : actions;
            if (carouselShortcut.parentNode !== shortcutZone) shortcutZone.appendChild(carouselShortcut);
        }
        var reserved = 18;
        ['.head__time', '.head__markers'].forEach(function (selector) {
            var item = head.querySelector(selector);
            if (item && !actions.contains(item) && !item.classList.contains('ls-header-hidden')) {
                reserved += item.getBoundingClientRect().width;
            }
        });
        head.style.setProperty('--ls-head-right', Math.ceil(reserved) + 'px');
    }

    function editHeader(selected) {
        var entries = headerItems();
        if (!entries.length) return notice('Верхняя панель ещё не загрузилась');
        var config = read('header_items', {}) || {};
        selectMenu('Верхняя панель · элементы', entries.map(function (entry) {
            var item = owns(config, entry.key) ? config[entry.key] : {};
            return { title: headerLabels[entry.key] || plain(entry.el.title || entry.key, 60),
                subtitle: (item.hidden ? 'Скрыт' : 'Виден') + ' · размер ' + (item.size || 100) + '% · порядок ' + (item.rank || 0),
                value: entry, selected: selected === entry.key };
        }), function (item) { editHeaderItem(item.value); });
    }

    function editHeaderItem(entry) {
        var config = read('header_items', {}) || {};
        var item = owns(config, entry.key) ? config[entry.key] : {};
        function save(key, value) {
            if (/^(?:__proto__|constructor|prototype)$/.test(entry.key)) return;
            item[key] = value;
            config[entry.key] = item;
            write('header_items', config);
            arrangeHeader();
            editHeaderItem(entry);
        }
        var choices = [{ title: item.hidden ? 'Показать' : 'Скрыть', value: 'hide' },
            { title: 'Размер', value: 'size' }, { title: 'Расположение: лево, центр, право', value: 'position' },
            { title: 'Порядок в своей группе', value: 'rank' },
            { title: 'Сбросить элемент', value: 'reset' }];
        if (entry.group === 'actions') choices.push({ title: 'Заменить иконку', value: 'icon' });
        selectMenu(headerLabels[entry.key] || entry.key, choices, function (choice) {
            if (choice.value === 'hide') save('hidden', !item.hidden);
            if (choice.value === 'reset') {
                delete config[entry.key];
                write('header_items', config);
                arrangeHeader();
                editHeader(entry.key);
            }
            if (choice.value === 'size' || choice.value === 'rank') {
                var values = choice.value === 'size' ? steps([60, 75, 85, 100, 115, 135, 150], '%') :
                    { '-20': 'В начало', '-10': 'Ближе к началу', '-5': 'Чуть раньше', '0': 'Обычный порядок',
                        '5': 'Чуть позже', '10': 'Ближе к концу', '20': 'В конец' };
                selectMenu(choice.title, Object.keys(values).map(function (value) {
                    return { title: values[value], value: value, selected: String(item[choice.value] || 0) === value };
                }), function (next) { save(choice.value, next.value); }, function () { editHeaderItem(entry); });
            }
            if (choice.value === 'position') {
                var positions = entry.group === 'actions' ? alignNames : inherited(alignNames);
                selectMenu('Расположение', Object.keys(positions).map(function (key) {
                    return { title: positions[key], value: key === 'inherit' ? '' : key, selected: item.position === key };
                }), function (next) { save('position', next.value); }, function () { editHeaderItem(entry); });
            }
            if (choice.value === 'icon') chooseIconPack('Наборы иконок', entry.key, item.icon,
                function (icon) { save('icon', icon); }, function () { editHeaderItem(entry); });
        }, function () { editHeader(entry.key); });
    }

    function rememberSectionFocus() {
        var focused = document.querySelector('.settings__body .selector.focus');
        if (!focused || currentSection === 'root') return;
        var rows = document.querySelectorAll('.settings__body .selector');
        var index = Array.prototype.indexOf.call(rows, focused);
        if (index >= 0) sectionFocus[currentSection] = index;
    }

    function rememberSettings() {
        if (!app.Settings || !app.Settings.listener) return;
        document.addEventListener('hover:focus', rememberSectionFocus, true);
        if (window.jQuery) window.jQuery(document).on('hover:focus.' + id + '_settings', rememberSectionFocus);
        app.Settings.listener.follow('open', function (event) {
            var name = event && event.name;
            if (name === 'main') {
                var list = node(event.body);
                var studio = list && list.querySelector('[data-component="' + id + '"]');
                if (studio && studio.parentNode) {
                    if (settings.settingsFirst) studio.parentNode.insertBefore(studio, studio.parentNode.firstChild);
                    else studio.parentNode.appendChild(studio);
                }
            }
            if (name === id) {
                currentSection = 'root';
            } else if (name && name.indexOf(id + '_') === 0) {
                currentSection = name.slice(id.length + 1);
            }
        });
    }

    function controllerName() {
        var current = app.Controller && app.Controller.enabled && app.Controller.enabled();
        return current && current.name;
    }

    function applyFont() {
        var key = member(fontNames, settings.font, 'system');
        var link = document.getElementById(id + '_font');
        if (key === 'system' || !settings.enabled) {
            root.style.removeProperty('--ls-font');
            if (link && link.parentNode) link.parentNode.removeChild(link);
            return;
        }
        var family = fontNames[key];
        var url = 'https://fonts.googleapis.com/css2?family=' + family.replace(/ /g, '+') + ':wght@400;500;600;700&display=swap';
        if (!link) {
            link = document.createElement('link');
            link.id = id + '_font';
            link.rel = 'stylesheet';
            document.head.appendChild(link);
        }
        if (link.getAttribute('href') !== url) link.href = url;
        root.style.setProperty('--ls-font', '"' + family + '",system-ui,Arial,sans-serif');
    }

    function slider(title, min, max, step, initial, preview, confirm) {
        var original = number(initial, min, max, min);
        var value = original;
        var route = controllerName();
        var inSettings = route === 'settings_component' || route === 'settings';
        var anchor = inSettings && document.querySelector('.settings__body .settings-param.focus');
        var box = element('div', anchor ? 'ls-adjust ls-adjust--inline' : 'ls-adjust');
        var panel = element('div', 'ls-adjust__panel');
        var input = document.createElement('input');
        var display = element('output', 'ls-adjust__value', original + '%');
        var buttons = element('div', 'ls-adjust__actions');
        var cancel = element('button', '', 'Отменить');
        var apply = element('button', '', 'Сохранить');
        var closed = false;
        box.setAttribute('role', 'group');
        box.setAttribute('aria-label', title);
        input.type = 'range';
        input.min = min;
        input.max = max;
        input.step = '1';
        input.value = original;
        input.tabIndex = -1;
        input.setAttribute('aria-label', title);
        panel.appendChild(element('div', 'ls-adjust__title', title));
        panel.appendChild(input);
        panel.appendChild(display);
        buttons.appendChild(cancel);
        buttons.appendChild(apply);
        panel.appendChild(buttons);
        box.appendChild(panel);
        if (anchor) anchor.appendChild(box);
        else document.body.appendChild(box);
        function update(next) {
            value = Math.max(min, Math.min(max, next));
            input.value = value;
            display.textContent = value + '%';
            preview(value);
        }
        function close(accept) {
            if (closed) return;
            closed = true;
            window.removeEventListener('keydown', key, true);
            window.removeEventListener('keyup', release, true);
            if (box.parentNode) box.parentNode.removeChild(box);
            if (accept) confirm(value);
            else preview(original);
        }
        function handled(event) {
            return [8, 13, 27, 37, 38, 39, 40, 461, 10009, 29443, 65385].indexOf(event.keyCode) >= 0;
        }
        function key(event) {
            if (!handled(event)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            var code = event.keyCode;
            if (code === 37 || code === 40) update(value - step);
            if (code === 39 || code === 38) update(value + step);
        }
        function release(event) {
            if (!handled(event)) return;
            event.preventDefault();
            event.stopImmediatePropagation();
            var code = event.keyCode;
            if (code === 13 || code === 29443 || code === 65385) close(true);
            if (code === 27 || code === 8 || code === 461 || code === 10009) close(false);
        }
        input.addEventListener('input', function () { update(Number(input.value)); });
        box.addEventListener('click', function (event) { event.stopPropagation(); });
        cancel.addEventListener('click', function () { close(false); });
        apply.addEventListener('click', function () { close(true); });
        window.addEventListener('keydown', key, true);
        window.addEventListener('keyup', release, true);
    }

    function glyphMarkup(key) {
        return owns(glyphs, key) ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
            glyphs[key][1] + '"/></svg>' : '';
    }

    function actionTargets(page) {
        var elements = (page ? page.body : document).querySelectorAll(page ?
            '.full-start-new__buttons .selector, .full-start__buttons .selector, .full-start-new__buttons .full-start__button, .full-start__buttons .full-start__button' :
            '.wrap__left .menu__item[data-action]');
        var targets = [];
        for (var index = 0; index < elements.length; index += 1) {
            var button = elements[index];
            var children = Array.prototype.slice.call(button.children);
            var icon = page ? children.filter(function (child) {
                return /^(svg|img|i)$/i.test(child.tagName) || (!child.classList.contains('ls-action-icon') && child.querySelector('svg,img'));
            })[0] : button.querySelector('.menu__ico');
            var label = page ? children.filter(function (child) {
                return !child.classList.contains('ls-action-label') && !child.classList.contains('ls-action-icon') &&
                    child !== icon && (child.tagName === 'SPAN' || child.classList.contains('full-start__button-name'));
            })[0] : button.querySelector('.menu__text');
            var match = null;
            if (page) {
                for (var i = 0; i < filmActions.length; i += 1) {
                    if (button.matches(filmActions[i][0])) { match = filmActions[i]; break; }
                }
            }
            var text = plain(label && label.textContent, 60) || (match && match[2]) || '';
            var customKey = button.getAttribute('data-action') || (String(button.className).match(/\b(?:view|button)--[\w-]+/) || [])[0];
            var previousKey = button.lsActionKey || (page ? (match && match[1]) || customKey : customKey);
            var branding = [customKey, button.className, text, button.getAttribute('title'), button.getAttribute('aria-label'),
                icon && icon.getAttribute('src')].join(' ');
            var key = previousKey === 'skaz' || (page && /(?:skaz|сказ)/i.test(branding)) ? 'skaz' : previousKey;
            if (key !== previousKey && previousKey) button.lsActionAlias = previousKey;
            if (key) button.lsActionKey = key;
            if (key && (text || key === 'skaz')) targets.push({ button: button, label: label, icon: icon, title: text || 'Skaz', key: key, alias: button.lsActionAlias || customKey || previousKey, glyph: match && match[3] });
        }
        return targets;
    }

    function actionConfig(page) {
        var result = read(page ? 'film_actions_' + page.key : 'menu_actions', {});
        return result && typeof result === 'object' && !Array.isArray(result) ? result : {};
    }

    function oneActionNode(button, className) {
        var nodes = Array.prototype.filter.call(button.children, function (child) {
            return child.classList.contains(className);
        });
        for (var index = 1; index < nodes.length; index += 1) button.removeChild(nodes[index]);
        return nodes[0];
    }

    function decorateActions(page) {
        var config = actionConfig(page);
        var shared = page ? read('shared_film_actions', {}) || {} : {};
        actionTargets(page).forEach(function (target) {
            var button = target.button;
            var saved = settings.enabled ? Object.assign({}, owns(shared, target.alias) ? shared[target.alias] : {}, owns(shared, target.key) ? shared[target.key] : {},
                owns(config, target.alias) ? config[target.alias] : {}, owns(config, target.key) ? config[target.key] : {}) : {};
            var glyph = !settings.enabled || saved.icon === 'native' ? '' :
                saved.icon || (page && settings.iconPack !== 'native' ? target.glyph : '');
            var icon = oneActionNode(button, 'ls-action-icon');
            if (!icon && glyphMarkup(glyph)) {
                icon = element('span', 'ls-action-icon');
                button.insertBefore(icon, button.firstChild);
            }
            if (icon && !glyphMarkup(glyph)) {
                button.removeChild(icon);
            } else if (icon && icon.lsGlyph !== glyph) {
                icon.innerHTML = glyphMarkup(glyph);
                icon.lsGlyph = glyph;
            }
            if (target.icon) {
                target.icon.classList.add('ls-action-native-glyph');
                toggle(target.icon, 'ls-action-original-icon', Boolean(glyphMarkup(glyph)));
            }
            var caption = oneActionNode(button, 'ls-action-label');
            var title = plain(saved.title, 48) || (page && settings.enabled && settings.actionIcons === 'label' && !target.label ? target.title : '');
            if (title && !caption) {
                caption = element('span', 'ls-action-label');
                button.appendChild(caption);
            }
            if (caption && !title) button.removeChild(caption);
            else if (caption && caption.textContent !== title) caption.textContent = title;
            if (target.label) toggle(target.label, 'ls-action-original-label',
                Boolean(title) || Boolean(page && settings.enabled && settings.actionIcons === 'icon' && (glyph || target.icon)));
            if (page) {
                toggle(button, 'ls-action-custom-icon', Boolean(glyphMarkup(glyph)));
                toggle(button, 'ls-action-custom-title', Boolean(plain(saved.title, 48)));
                if (button.classList.contains('ls-action-custom-title')) {
                    Array.prototype.slice.call(button.childNodes).forEach(function (child) {
                        if (child.nodeType !== 3 || !child.nodeValue.trim()) return;
                        var original = element('span', 'ls-action-original-label');
                        button.insertBefore(original, child);
                        original.appendChild(child);
                    });
                }
                button.classList.add('ls-film-action');
                toggle(button, 'ls-action-has-label', Boolean(title || (target.label && settings.actionIcons === 'label')));
            }
        });
    }

    function editActions(page, selectedKey, shared) {
        var seen = {};
        var available = shared && !page ? filmActions.map(function (entry) {
            return { key: entry[1], title: entry[2], glyph: entry[3] };
        }) : actionTargets(page);
        var targets = available.filter(function (target) {
            if (owns(seen, target.key)) return false;
            seen[target.key] = true;
            return true;
        });
        if (!targets.length) { notice('Пункты ещё не загрузились'); return; }
        var config = shared ? read('shared_film_actions', {}) || {} : actionConfig(page);
        selectMenu(shared ? 'Кнопки всех фильмов' : page ? 'Кнопки фильма' : 'Пункты бокового меню', targets.map(function (target) {
            var stored = owns(config, target.key) ? config[target.key] : owns(config, target.alias) ? config[target.alias] : {};
            return { title: plain(stored.title, 48) || target.title, value: target,
                selected: selectedKey === target.key, template: 'selectbox_icon',
                icon: glyphMarkup(stored.icon || target.glyph || 'more') };
        }), function (item) { editAction(page, item.value, shared); });
    }

    function editAction(page, target, shared) {
        if (/^(?:__proto__|constructor|prototype)$/.test(target.key)) return;
        var storage = shared ? 'shared_film_actions' : page ? 'film_actions_' + page.key : 'menu_actions';
        var config = shared ? read(storage, {}) || {} : actionConfig(page);
        var prior = owns(config, target.key) ? config[target.key] : owns(config, target.alias) ? config[target.alias] : {};
        function apply(key, value) {
            prior[key] = value;
            config[target.key] = prior;
            write(storage, config);
            decorateActions(page);
            editActions(page, target.key, shared);
        }
        var choices = [
            { title: 'Наборы иконок', value: 'packs' },
            { title: 'Изменить подпись', value: 'rename' },
            { title: 'Вернуть исходное оформление', value: 'reset' }
        ];
        selectMenu(target.title, choices, function (item) {
            if (item.value === 'rename' && app.Input && app.Input.edit) {
                app.Input.edit({ title: 'Подпись', value: plain(prior.title || target.title, 48), nosave: true },
                    function (value) { apply('title', plain(value, 48)); });
            } else if (item.value === 'reset') {
                delete config[target.key];
                if (target.alias) delete config[target.alias];
                write(storage, config);
                decorateActions(page);
                editActions(page, target.key, shared);
            } else if (item.value === 'packs') {
                chooseIconPack('Наборы · ' + target.title, target.key + ' ' + target.title, prior.icon,
                    function (icon) { apply('icon', icon); }, function () { editAction(page, target, shared); });
            }
        }, function () { editActions(page, target.key, shared); });
    }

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
        if (!url || /[<>"'\u0000-\u0020]/.test(url)) return '';
        if (/^https?:\/\//i.test(url)) return url;
        if (/^\//.test(url)) {
            var anchor = document.createElement('a');
            anchor.href = url;
            return /^https?:$/.test(anchor.protocol) ? anchor.href : '';
        }
        return '';
    }

    function artwork(card, poster, noFallback) {
        if (!card || card.adult || card.blocked || card.lgbt) return '';
        var path = poster ? card.poster_path : card.backdrop_path;
        var direct = poster ? card.poster || card.img : card.background_image || card.backdrop;
        return tmdbImage(path, poster ? 'w500' : 'w1280') || providerImage(direct) ||
            (poster || noFallback ? '' : artwork(card, true));
    }

    function tmdbImage(path, size) {
        if (typeof path === 'string' && /^\/[\w./-]+$/.test(path)) {
            if (app.Api && app.Api.img) {
                try {
                    var image = providerImage(app.Api.img(path, size));
                    if (image) return image;
                } catch (error) {}
            }
            return 'https://image.tmdb.org/t/p/' + size + path;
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
        var backgroundAliases = { shaded: 'vignette', soft: 'wash', blur: 'wash', frost: 'wash', bokeh: 'wash' };
        if (owns(backgroundAliases, settings.homeBackdrop)) settings.homeBackdrop = backgroundAliases[settings.homeBackdrop];
        settings.palette = member(themes, settings.palette,
            owns(themeAliases, settings.palette) ? themeAliases[settings.palette] : defaults.palette);
        var palette = activeColors();
        applyThemeSurfaces(palette);
        root.style.setProperty('--ls-ui-scale', number(settings.uiScale, 80, 125, 100) / 100);
        root.style.setProperty('--ls-text-scale', number(settings.textScale, 80, 140, 100) / 100);
        root.style.setProperty('--ls-header-size',
            number(settings.headerScale, 75, 135, 100) * number(settings.uiScale, 80, 125, 100) / 100 + '%');
        root.style.setProperty('--ls-poster-radius', number(settings.bannerPosterRadius, 0, 40, 12) + 'px');
        root.style.setProperty('--ls-poster-border', number(settings.bannerPosterBorder, 0, 6, 2) + 'px');
        root.style.setProperty('--ls-banner-opacity', number(settings.bannerOpacity, 0, 100, 100) / 100);
        root.style.setProperty('--ls-home-opacity', 1 - number(settings.homeShade, 0, 100, 35) / 100);
        arrangeHeader();
        scheduleCarousel();
        if (settings.bannerArt === 'poster') settings.bannerArt = 'both';
        if (settings.iconPack === 'badge') settings.iconPack = 'line';
        root.style.setProperty('--ls-home-shade', String(number(settings.homeShade, 0, 100, 35) / 100));
        var movement = number(settings.focusMoveStrength, 0, 100, 60) / 100;
        root.style.setProperty('--ls-move-scale', String(1 + movement * .10));
        root.style.setProperty('--ls-move-shrink', String(1 - movement * .10));
        root.style.setProperty('--ls-move-rise', (-movement * 10) + 'px');
        root.style.setProperty('--ls-move-tilt', (-movement * 3) + 'deg');
        var move = settings.focusMove === 'inherit' ? (settings.focus === 'lift' ? 'lift' : settings.focus === 'zoom' ? 'zoom' : 'still') : settings.focusMove;
        root.setAttribute('data-ls-focus-move', member(motionTypes, move, 'still'));
        applyFont();
        root.style.setProperty('--ls-bg', palette[0]);
        root.style.setProperty('--ls-surface', palette[1]);
        var accent = palette[2];
        root.style.setProperty('--ls-accent', accent);
        var digits = accent.slice(1);
        if (digits.length === 3) digits = digits.replace(/./g, '$&$&');
        root.style.setProperty('--ls-accent-fill', 'rgba(' + [0, 2, 4].map(function (offset) {
            return parseInt(digits.slice(offset, offset + 2), 16);
        }).join(',') + ',var(--ls-panel-alpha))');
        var brightness = 0.299 * parseInt(digits.slice(0, 2), 16) +
            0.587 * parseInt(digits.slice(2, 4), 16) + 0.114 * parseInt(digits.slice(4), 16);
        root.style.setProperty('--ls-accent-text', brightness > 145 ? '#101217' : '#ffffff');
        root.style.setProperty('--ls-radius', number(settings.radius, 0, 40, defaults.radius) + 'px');
        root.style.setProperty('--ls-control', number(settings.controlRadius, 0, 28, defaults.controlRadius) + 'px');
        root.style.setProperty('--ls-speed', number(settings.motion, 0, 360, defaults.motion) + 'ms');
        root.style.setProperty('--ls-banner-height', settings.bannerHeight === 'short' ? '9em' :
            settings.bannerHeight === 'hero' ? 'min(28em, 64vh)' : settings.bannerHeight === 'tall' ? '18em' : '13em');
        var focus = member(focusStyles, settings.focus, defaults.focus);
        root.setAttribute('data-ls-focus', focus === 'lift' ? 'glow' : focus === 'zoom' ? 'outline' : focus);
        root.setAttribute('data-ls-posters', member(posterLayouts, settings.posters, defaults.posters));
        ['design', 'buttonStyle', 'playShape', 'iconPack', 'loader', 'panel', 'frame', 'bannerArt', 'bannerFit',
            'bannerPosition', 'bannerWidth', 'bannerAlign', 'bannerPosterShape', 'buttonFocus', 'sideShape',
            'sideMaterial', 'playerSkin', 'playerInfo', 'sourceSkin', 'sourceDensity', 'bannerLayout', 'cardShape', 'filmMotion', 'activationMotion'].forEach(function (key) {
            root.setAttribute('data-ls-' + key.replace(/([A-Z])/g, '-$1').toLowerCase(), settings[key]);
        });
        root.setAttribute('data-ls-home-backdrop', settings.homeBackdrop);
        root.setAttribute('data-ls-carousel-motion', settings.carouselMotion);
        root.setAttribute('data-ls-pulse-load', settings.pulseLoad);
        root.setAttribute('data-ls-action-icons', settings.actionIcons);
        var strength = number(settings.focusStrength, 0, 100, 60) / 100;
        root.style.setProperty('--ls-focus-width', (1 + strength * 4) + 'px');
        root.style.setProperty('--ls-focus-glow', (strength * (settings.glowLoad === 'high' ? 42 : settings.glowLoad === 'medium' ? 24 : 9)) + 'px');
        root.style.setProperty('--ls-lift', (-strength * 10) + 'px');
        root.style.setProperty('--ls-scale', String(1 + strength * 0.075));
        root.style.setProperty('--ls-focus-tint', String(strength * 0.45));
        root.style.setProperty('--ls-pulse-low', String(1 - strength * 0.8));
        toggle(root, 'ls-motion-off', Number(settings.motion) === 0);
        root.style.setProperty('--ls-banner-tint', String(number(settings.bannerTint, 0, 100, 35) / 100));
        toggle(root, 'ls-on', settings.enabled);
        toggle(root, 'ls-no-year', !settings.year);
        toggle(root, 'ls-no-score', !settings.score);
        var pages = document.querySelectorAll('[data-ls-layout]');
        for (var index = 0; index < pages.length; index += 1) {
            if (pages[index].lampaStudioPage) decorateFull(pages[index].lampaStudioPage);
        }
        syncActivity();
    }

    var focusStyles = { native: 'Штатный', outline: 'Акцентная рамка', glow: 'Свечение', lift: 'Подъём и свечение', shine: 'Световой блик', double: 'Двойной контур', beam: 'Световая линия снизу',
        pulse: 'Пульс', corners: 'Световые уголки', halo: 'Мягкий ореол', sweep: 'Блик по рамке', tint: 'Цветная вуаль', zoom: 'Плавное приближение', none: 'Без эффекта' };

    function steps(values, unit) {
        var options = {};
        values.forEach(function (value) { options[String(value)] = String(value) + unit; });
        return options;
    }

    function settingRow(name) {
        return document.querySelector('.settings__body [data-name="' + id + '_' + name + '"]');
    }

    function restoreSetting(section, name) {
        if (!section || !owns(sections, section)) return;
        var controller = app.Controller;
        var row = name && settingRow(name);
        if (!row && (name || currentSection !== section)) {
            openSection(section);
            row = name && settingRow(name);
        }
        if (controllerName() !== 'settings_component') controller.toggle('settings_component', true);
        if (row && controller.focus) controller.focus(row);
    }

    function option(key, type, title, values, description) {
        var section = settingsSection.slice(id.length + 1);
        var param = { name: id + '_' + key, type: type === 'select' ? 'button' : type, default: defaults[key] };
        if (type === 'input') {
            param.values = '';
            param.placeholder = description || '';
        }
        function textValue(row) {
            var value = row && row.querySelector('.ls-setting-value');
            if (value) value.textContent = values[member(values, settings[key] === undefined ? read(key, defaults[key]) : settings[key], defaults[key])] || '';
        }
        app.SettingsApi.addParam({
            component: settingsSection,
            param: param,
            field: { name: title, description: description },
            onRender: function (item) {
                if (type === 'input') item.attr('data-string', 'true');
                if (type === 'select') {
                    var row = node(item);
                    var name = row && row.querySelector('.settings-param__name');
                    if (!name) return;
                    if (!name.querySelector('.ls-setting-value')) name.appendChild(element('span', 'ls-setting-value'));
                    textValue(row);
                }
            },
            onChange: safe(function () {
                if (type !== 'select') {
                    updateSettings();
                    if (type !== 'title') restoreSetting(section, key);
                    return;
                }
                var current = settings[key];
                selectMenu(title, Object.keys(values).map(function (value) {
                    return { title: values[value], value: value, selected: String(current) === value };
                }), function (item) {
                    write(key, item.value);
                    updateSettings();
                    textValue(settingRow(key));
                    window.setTimeout(function () { if (!document.body.classList.contains('selectbox--open')) restoreSetting(section, key); }, 0);
                }, function () { restoreSetting(section, key); });
            })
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
            component: settingsSection,
            param: { name: id + '_' + key, type: 'button' },
            field: { name: title, description: description },
            onChange: safe(handle)
        });
    }

    var studioExtras = ['palettes', 'header_items', 'menu_actions', 'canvas_positions', 'canvas_layout', 'shared_film_actions', 'pinned'];
    var backupLimit = 12 * 1024 * 1024;

    function studioSetting(key) {
        return owns(defaults, key) || studioExtras.indexOf(key) !== -1 ||
            /^film_(?:actions_)?[^|]+\|[^|]+\|[^|]+$/.test(key);
    }

    function appBackupKey(key) {
        var prefix = id + '_';
        if (key.indexOf(prefix) === 0) return studioSetting(key.slice(prefix.length)) || key === prefix + 'presets';
        return /^[\w.-]{1,160}$/.test(key) &&
            !/(token|password|passwd|secret|credential|cookie|session|apikey|api_key|login|account|authorization|auth|oauth|bearer|plugin|extension|userscript|script|user[_-]?(?:css|js)|^cache|^device|^uid$|^email$|pin[_-]?code)/i.test(key) &&
            !/^(?:__proto__|constructor|prototype)$/.test(key);
    }

    function backupValue(value) {
        if (value === null || typeof value !== 'object') return true;
        return Object.keys(value).every(function (key) {
            return !/^(?:__proto__|constructor|prototype)$/.test(key) && backupValue(value[key]);
        });
    }

    function storageKeys() {
        return typeof app.Storage.keys === 'function' ? app.Storage.keys() : Object.keys(window.localStorage);
    }

    function studioSnapshot() {
        var data = {};
        Object.keys(defaults).concat(studioExtras).forEach(function (key) {
            var fallback = owns(defaults, key) ? defaults[key] : key === 'pinned' ? false : {};
            data[key] = read(key, fallback);
        });
        var prefix = id + '_';
        storageKeys().forEach(function (name) {
            if (name.indexOf(prefix + 'film_') !== 0) return;
            var key = name.slice(prefix.length);
            if (studioSetting(key)) data[key] = read(key, {});
        });
        return data;
    }

    function exportSettings() {
        selectMenu('Что экспортировать?', [
            { title: 'Вся Lampa и Lampa Studio', value: 'lampa-local' },
            { title: 'Только Lampa Studio', value: 'lampa-studio' }
        ], function (mode) {
            var data = studioSnapshot();
            if (mode.value === 'lampa-local') {
                var appData = {};
                storageKeys().forEach(function (key) {
                    if (appBackupKey(key)) appData[key] = app.Storage.get(key, '');
                });
                Object.keys(data).forEach(function (key) { appData[id + '_' + key] = data[key]; });
                data = appData;
            }
            var payload = JSON.stringify({ format: mode.value, schema: 1, version: window[id].version, settings: data });
            if (payload.length > backupLimit) return notice('Размер копии превышает 12 МБ.');
            selectMenu('Куда сохранить копию?', [
                { title: 'Скачать JSON', subtitle: 'В папку загрузок браузера, если он поддерживает скачивание', value: 'download' },
                { title: 'Скопировать JSON', subtitle: 'Вставь текст в файл или перенеси на другое устройство', value: 'copy' }
            ], function (item) {
                if (item.value === 'copy') {
                    if (app.Utils && app.Utils.copyTextToClipboard) return app.Utils.copyTextToClipboard(payload,
                        function () { notice('Настройки скопированы'); },
                        function () { notice('Не удалось скопировать. Попробуй скачать JSON.'); });
                    return notice('Копирование недоступно.');
                }
                if (!window.URL || !window.URL.createObjectURL) return notice('Скачивание недоступно.');
                var url = window.URL.createObjectURL(new Blob([payload], { type: 'application/json' }));
                var link = element('a');
                link.href = url;
                link.download = mode.value + '-' + new Date().toISOString().slice(0, 10) + '.json';
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 30000);
            }, exportSettings);
        });
    }

    function parseBackup(text) {
        if (typeof text !== 'string' || text.length > backupLimit) throw new Error('size');
        var file = JSON.parse(text.replace(/^\uFEFF/, ''));
        if (!file || file.schema !== 1 || !/^(lampa-local|lampa-studio)$/.test(file.format) ||
                !file.settings || typeof file.settings !== 'object' || Array.isArray(file.settings) ||
                !backupValue(file.settings)) throw new Error('format');
        return file;
    }

    function applyBackup(file) {
        var studioOnly = file.format === 'lampa-studio';
        Object.keys(file.settings).forEach(function (key) {
            if (studioOnly && studioSetting(key)) write(key, file.settings[key]);
            if (!studioOnly && appBackupKey(key)) app.Storage.set(key, file.settings[key]);
        });
        if (studioOnly) updateSettings();
        else window.location.reload();
    }

    function importSettings() {
        function receive(text) {
            var file;
            try { file = parseBackup(text); }
            catch (error) { notice('Не удалось прочитать копию настроек Lampa Studio.'); return; }
            selectMenu(file.format === 'lampa-studio' ? 'Восстановить настройки Studio?' : 'Восстановить настройки и перезапустить Lampa?', [
                { title: 'Отмена', value: false },
                { title: 'Восстановить', subtitle: 'Совпадающие настройки будут заменены данными из копии', value: true }
            ], function (item) {
                if (!item.value) return;
                try { applyBackup(file); }
                catch (error) { notice('Восстановление прервано. Проверь свободное место.'); return; }
                notice('Настройки восстановлены');
            });
        }
        selectMenu('Откуда импортировать?', [
            { title: 'Выбрать файл JSON', value: 'file' }, { title: 'Вставить текст JSON', value: 'text' }
        ], function (item) {
            if (item.value === 'text') {
                if (app.Input && app.Input.edit) app.Input.edit({ title: 'Вставь текст JSON', value: '', nosave: true }, receive);
                return;
            }
            var input = element('input');
            input.type = 'file';
            input.accept = '.json,application/json';
            input.style.display = 'none';
            function removeInput() { if (input.parentNode) input.parentNode.removeChild(input); }
            input.addEventListener('cancel', removeInput);
            input.addEventListener('change', function () {
                var file = input.files[0];
                removeInput();
                if (!file) return;
                if (file.size > backupLimit) return notice('Размер копии превышает 12 МБ.');
                var reader = new FileReader();
                reader.onload = function () { receive(reader.result); };
                reader.onerror = function () { notice('Не удалось открыть выбранный файл.'); };
                reader.readAsText(file);
            });
            document.body.appendChild(input);
            input.click();
            window.setTimeout(removeInput, 120000);
        });
    }

    function editPresets() {
        var presets = read('presets', {}) || {};
        selectMenu('Пресеты Studio', [1, 2, 3, 4, 5].map(function (slot) {
            return { title: 'Пресет ' + slot, subtitle: owns(presets, slot) ? presets[slot].name : 'Свободно', value: slot };
        }), function (item) {
            var slot = item.value;
            var options = [{ title: 'Сохранить текущие настройки', value: 'save' }];
            if (owns(presets, slot)) options.unshift({ title: 'Применить пресет', value: 'load' });
            selectMenu(item.title, options, function (choice) {
                if (choice.value === 'load') {
                    applyBackup({ format: 'lampa-studio', settings: presets[slot].settings });
                    notice('Пресет применён');
                    return;
                }
                function save(name) {
                    presets[slot] = { name: plain(name, 48) || item.title, settings: studioSnapshot() };
                    write('presets', presets);
                    editPresets();
                }
                if (app.Input && app.Input.edit) app.Input.edit({ title: 'Название пресета',
                    value: owns(presets, slot) ? presets[slot].name : item.title, nosave: true }, save);
                else save(item.title);
            }, editPresets);
        });
    }

    function selectMenu(title, items, handle, back) {
        if (!app.Select || !app.Controller) return;
        var controller = app.Controller;
        var current = controller.enabled && controller.enabled();
        var route = current && current.name && current.name !== 'select' ? current.name : 'settings_component';
        var section = route === 'settings_component' ? currentSection : '';
        var focused = section && document.querySelector('.settings__body .settings-param.focus');
        var key = focused && (focused.getAttribute('data-name') || '').slice(id.length + 1);
        function restore() {
            if (section && section !== 'root') restoreSetting(section, key);
            else if (controllerName() !== route) controller.toggle(route, true);
        }
        app.Select.show({
            title: title, items: items, onBack: function () { restore(); if (back) back(); },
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
            return colorItem(themeNames[key], themes[key].slice(0, 3), key, settings.palette === key);
        }), function (item) {
            write('palette', item.value);
            write('panelOpacity', '');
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

    var filmPlane;
    var activeFilmPlanePage;

    function fixedLayer(className) {
        var layer = element('div', className);
        layer.setAttribute('aria-hidden', 'true');
        document.body.insertBefore(layer, document.body.firstChild);
        return layer;
    }

    function updateFixedFilm(page) {
        activeFilmPlanePage = page || null;
        toggle(root, 'ls-film-owned-background', Boolean(page && settings.enabled && page.hero && page.hero.useArt));
        if (!page || !settings.enabled || !page.hero || !page.hero.useArt) {
            if (filmPlane) paintImage(filmPlane, []);
            root.classList.remove('ls-fixed-film-ready');
            return;
        }
        if (!filmPlane) filmPlane = fixedLayer('ls-film-plane');
        if (filmPlane.lsPage !== page) {
            paintImage(filmPlane, []);
            filmPlane.lsPage = page;
            root.classList.remove('ls-fixed-film-ready');
        }
        copyFilmShade(page);
        paintImage(filmPlane, page.hero.frames, page.movie, true);
    }

    function movieLogos(movie) {
        var images = movie.images && movie.images.logos;
        var tmdbLanguage = typeof app.Storage.field === 'function' ? app.Storage.field('tmdb_lang') : '';
        var interfaceLanguage = app.Storage.get('language', 'ru');
        var preferred = [tmdbLanguage, interfaceLanguage, 'en'].filter(Boolean).map(function (language) {
            return String(language).split(/[-_]/)[0].toLowerCase();
        });
        function rank(image) {
            var index = preferred.indexOf(String(image.iso_639_1 || '').toLowerCase());
            return index < 0 ? (image.iso_639_1 ? 5 : 4) : index;
        }
        var urls = (Array.isArray(images) ? images.slice() : []).filter(function (image) { return image && image.file_path; })
            .sort(function (first, second) {
                return rank(first) - rank(second) || Number(second.vote_average || 0) - Number(first.vote_average || 0);
            }).map(function (image) { return tmdbImage(image.file_path, 'w500'); }).filter(Boolean);
        urls.push(tmdbImage(movie.logo_path || movie.clearlogo, 'w500'));
        return urls.filter(Boolean).slice(0, 3);
    }

    var canvasPositions = {
        tl: 'Сверху слева', tc: 'Сверху по центру', tr: 'Сверху справа',
        ml: 'Посередине слева', mc: 'В центре', mr: 'Посередине справа',
        bl: 'Снизу слева', bc: 'Снизу по центру', br: 'Снизу справа', hidden: 'Скрыть блок'
    };
    var canvasParts = {
        title: ['Логотип или название', 'bl'], year: ['Год', 'bl'], country: ['Страна', 'bl'],
        runtime: ['Продолжительность', 'bl'], genres: ['Жанры', 'bl'], tagline: ['Слоган', 'bl'],
        summary: ['Краткое описание', 'bl'], buttons: ['Кнопки', 'bl'],
        rating: ['Оценки', 'tr'], age: ['Возраст', 'tr'], status: ['Статус', 'tr'], reaction: ['Реакции', 'tr'], poster: ['Постер', 'hidden']
    };

    function partPosition(part, global, stored) {
        var standard = canvasParts[part][1];
        if ((part === 'rating' || part === 'age' || part === 'status' || part === 'reaction') &&
                filmValue(stored, 'filmCorner') === 'bottom') standard = 'br';
        var assigned = member(canvasPositions, stored['position_' + part], member(canvasPositions, global[part], standard));
        return part === 'buttons' && assigned === 'hidden' ? standard : assigned;
    }

    var groupNames = { metadata: 'Год, страна и жанры', a: 'Группа 1', b: 'Группа 2', c: 'Группа 3', d: 'Группа 4' };
    var canvasScales = steps([50, 70, 85, 100, 125, 150, 180, 220], '%');

    function canvasLayout(stored) {
        var global = read('canvas_layout', {}) || {};
        var local = stored.canvas_layout || {};
        return { parts: Object.assign({}, global.parts, local.parts), groups: Object.assign({}, global.groups, local.groups) };
    }

    function defaultGroup(part) { return /^(year|country|runtime|genres)$/.test(part) ? 'metadata' : ''; }

    function filmCanvas(hero, info) {
        var canvas = element('div', 'ls-film-canvas');
        hero.tiles = {};
        hero.zones = {};
        hero.badges = {};
        hero.groups = {};
        hero.restore = [];
        ['t', 'm', 'b'].forEach(function (vertical) {
            var row = element('div', 'ls-canvas-row ls-canvas-row-' + vertical);
            ['l', 'c', 'r'].forEach(function (horizontal) {
                var key = vertical + horizontal;
                var zone = element('div', 'ls-canvas-zone ls-canvas-zone-' + horizontal);
                zone.setAttribute('data-ls-position', key);
                row.appendChild(zone);
                hero.zones[key] = zone;
                hero.badges[key] = element('div', 'ls-film-chip-row');
            });
            canvas.appendChild(row);
        });
        hero.start.insertBefore(canvas, hero.start.firstChild);
        hero.canvas = canvas;
        hero.zones.hidden = element('div', 'ls-canvas-hidden');
        canvas.appendChild(hero.zones.hidden);
        hero.sourceRow = hero.start.querySelector('.full-start-new__body, .full-start__body') || info.parentNode;
        hero.sourceRow.classList.add('ls-film-native-row');
        Object.keys(canvasParts).forEach(function (key) {
            var tile = element('div', 'ls-canvas-tile ls-tile-' + key);
            hero.tiles[key] = tile;
        });
        hero.tiles.title.appendChild(hero.logo);
        hero.tiles.summary.appendChild(hero.synopsis);
    }

    function restoreCanvas(hero) {
        if (!hero.restore.length) return;
        hero.restore.forEach(function (record) {
            if (record.anchor.parentNode) record.anchor.parentNode.replaceChild(record.node, record.anchor);
        });
        hero.restore = [];
        Array.prototype.forEach.call(hero.sourceRow.querySelectorAll('[data-ls-canvas-selector]'), function (control) {
            control.classList.add('selector');
            control.removeAttribute('data-ls-canvas-selector');
        });
    }

    function moveFilmNode(hero, item, tile) {
        if (!item || tile.contains(item)) return;
        var anchor = document.createComment('studio film canvas');
        item.parentNode.insertBefore(anchor, item);
        hero.restore.push({ anchor: anchor, node: item });
        tile.appendChild(item);
    }

    function fillFilmCanvas(hero, movie, stored) {
        var row = hero.sourceRow;
        var parts = hero.tiles;
        [
            ['title', '.full-start-new__title, .full-start__title'],
            ['tagline', '.full--tagline, .full-start-new__tagline, .full-start__tagline'],
            ['buttons', '.full-start-new__buttons, .full-start__buttons'],
            ['age', '.full-start__pg, .full-start-new__pg'],
            ['status', '.full-start__status, .full-start-new__status'],
            ['rating', '.full-start-new__rate-line, .full-start__rate-line'],
            ['reaction', '.full-start-new__reactions, .full-start__reactions'],
            ['poster', '.full-start-new__left, .full-start__left']
        ].forEach(function (part) {
            moveFilmNode(hero, row.querySelector(part[1]), parts[part[0]]);
        });
        var country = movie.production_countries || movie.countries || movie.origin_country || [];
        if (typeof country === 'string') country = [country];
        if (!Array.isArray(country)) country = [];
        var fields = {
            year: plain(movie.release_date || movie.first_air_date || movie.year, 20).slice(0, 4),
            country: country.slice(0, 3).map(function (item) { return plain(typeof item === 'object' && item ? item.name || item.iso_3166_1 : item, 38); }).filter(Boolean).join(' · '),
            runtime: movie.runtime > 0 ? Math.floor(movie.runtime / 60) + ':' + ('0' + (movie.runtime % 60)).slice(-2) : '',
            genres: Array.isArray(movie.genres) ? movie.genres.slice(0, 4).map(function (item) {
                return typeof item === 'string' ? item : item && item.name;
            }).filter(Boolean).join(' · ') : ''
        };
        var global = read('canvas_positions', {}) || {};
        Object.keys(fields).forEach(function (key) {
            if (parts[key].textContent !== fields[key]) parts[key].textContent = fields[key];
        });
        var layout = canvasLayout(stored);
        var liveGroups = {};
        Object.keys(canvasParts).forEach(function (part, index) {
            var tile = parts[part];
            var style = layout.parts[part] || {};
            var position = partPosition(part, global, stored);
            var group = style.group === undefined ? defaultGroup(part) : member(groupNames, style.group, '');
            var config = layout.groups[group] || {};
            if (group && position !== 'hidden' && !(part === 'buttons' && config.position === 'hidden')) position = member(canvasPositions, config.position, position);
            var zone = hero.zones[position];
            var rack = hero.badges[position];
            var parent = rack && !group && /^(rating|age|status)$/.test(part) ? rack : zone;
            if (parent === rack && rack.parentNode !== zone) zone.appendChild(rack);
            if (group && position !== 'hidden') {
                var key = group + '_' + position;
                parent = hero.groups[key] || (hero.groups[key] = element('div', 'ls-film-group'));
                liveGroups[key] = true;
                if (parent.parentNode !== zone) zone.appendChild(parent);
                toggle(parent, 'ls-group-column', config.direction === 'column');
                parent.style.order = String(number(config.order, -20, 40, 1));
                parent.style.fontSize = number(config.scale, 50, 220, 100) + '%';
            }
            if (tile.parentNode !== parent) parent.appendChild(tile);
            tile.style.order = String(number(style.order, -20, 40, index));
            tile.style.fontSize = number(style.scale, 50, 220, 100) + '%';
            Array.prototype.forEach.call(tile.querySelectorAll('.selector, [data-ls-canvas-selector]'), function (control) {
                if (control.classList.contains('selector')) control.setAttribute('data-ls-canvas-selector', 'true');
                toggle(control, 'selector', zone !== hero.zones.hidden);
            });
        });
        Object.keys(hero.groups).forEach(function (key) {
            if (liveGroups[key]) return;
            var group = hero.groups[key];
            if (group.parentNode) group.parentNode.removeChild(group);
            delete hero.groups[key];
        });
        Object.keys(hero.badges).forEach(function (position) {
            var zone = hero.zones[position];
            toggle(zone, 'ls-zone-actions', zone.contains(parts.buttons));
            toggle(zone, 'ls-zone-chips', hero.badges[position].children.length > 0);
        });
    }

    function trackFilmScroll(hero, scrollBody, scroll) {
        if (hero.scrollBody === scrollBody) return;
        hero.scrollBody = scrollBody;
        var animation;
        function update() {
            if (animation) window.cancelAnimationFrame(animation);
            var end = Date.now() + 380;
            function measure() {
                var clipTop = Math.max(0, scroll.getBoundingClientRect().top);
                var rect = hero.canvas.getBoundingClientRect();
                var progress = (clipTop - rect.top) / Math.max(1, rect.height);
                if (progress > .06 && hero.loadRows) hero.loadRows();
                var fade = Math.max(0, Math.min(1, (0.32 - progress) / .29));
                var value = fade.toFixed(3);
                if (hero.canvas.style.opacity !== value) hero.canvas.style.opacity = value;
                toggle(hero.canvas, 'ls-film-scrolled-away', fade === 0);
                animation = Date.now() < end ? window.requestAnimationFrame(measure) : null;
            }
            measure();
        }
        scroll.addEventListener('scroll', update, { passive: true });
        scrollBody.addEventListener('transitionend', update);
        if (window.MutationObserver) {
            var movement = new MutationObserver(update);
            movement.observe(scrollBody, { attributes: true, attributeFilter: ['style'] });
        }
        update();
    }

    function editCanvas(page, returnTo) {
        var global = read('canvas_positions', {}) || {};
        var stored = page ? read('film_' + page.key, {}) || {} : {};
        selectMenu('Полотно краткой информации', [{ title: 'Группы, порядок и масштаб', value: 'groups' }].concat(Object.keys(canvasParts).map(function (part) {
            return { title: canvasParts[part][0], subtitle: canvasPositions[partPosition(part, global, stored)], value: part };
        })), function (item) {
            if (item.value === 'groups') return editCanvasGroups(page, function () { editCanvas(page, returnTo); });
            var part = item.value;
            var choices = Object.keys(canvasPositions).filter(function (position) {
                return part !== 'buttons' || position !== 'hidden';
            }).map(function (position) {
                return { title: canvasPositions[position], value: position, selected: partPosition(part, global, stored) === position };
            });
            choices.push({ title: page ? 'По общим настройкам' : 'Вернуть положение по умолчанию', value: 'inherit' });
            selectMenu(canvasParts[part][0], choices, function (position) {
                if (page) saveFilm(page.key, 'position_' + part, position.value);
                else {
                    if (position.value === 'inherit') delete global[part];
                    else global[part] = position.value;
                    write('canvas_positions', global);
                    updateSettings();
                }
                editCanvas(page, returnTo);
            }, function () { editCanvas(page, returnTo); });
        }, returnTo);
    }

    function editCanvasGroups(page, back) {
        var movie = page ? read('film_' + page.key, {}) || {} : {};
        var settingsKey = 'canvas_layout';
        var local = page ? movie[settingsKey] : read(settingsKey, {});
        local = local || {};
        var layout = canvasLayout(movie);
        function edit(kind, key, title, returnTo) {
            var fields = kind === 'parts' ? [
                ['group', 'Добавить в группу', Object.assign({ '': 'Отдельный блок' }, groupNames)]
            ] : [
                ['direction', 'Направление', { row: 'Горизонтально', column: 'Вертикально' }],
                ['position', 'Переместить всю группу', Object.assign({ '': 'По позициям блоков' }, canvasPositions, { hidden: 'Скрыть группу' })]
            ];
            fields.push(['order', 'Порядок', Object.assign({ '-20': 'В начало', '40': 'В конец' }, steps([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], ''))]);
            fields.push(['scale', 'Масштаб', canvasScales]);
            selectMenu(title, fields.map(function (field) { return { title: field[1], value: field }; }), function (entry) {
                var field = entry.value;
                var current = layout[kind][key] || {};
                selectMenu(field[1], Object.keys(field[2]).map(function (value) {
                    return { title: field[2][value], value: value, selected: String(current[field[0]]) === value };
                }), function (selection) {
                    if (kind === 'groups' && field[0] === 'position' && selection.value === 'hidden') {
                        var button = layout.parts.buttons || {};
                        if (button.group === key) { notice('Перенеси кнопки в видимую группу перед скрытием.'); return edit(kind, key, title, returnTo); }
                    }
                    if (kind === 'parts' && key === 'buttons' && field[0] === 'group' &&
                        (layout.groups[selection.value] || {}).position === 'hidden') {
                        notice('Выбери видимую группу для кнопок.');
                        return edit(kind, key, title, returnTo);
                    }
                    local[kind] = local[kind] || {};
                    local[kind][key] = Object.assign({}, current);
                    local[kind][key][field[0]] = selection.value;
                    layout[kind][key] = local[kind][key];
                    if (page) saveFilm(page.key, settingsKey, local);
                    else { write(settingsKey, local); updateSettings(); }
                    edit(kind, key, title, returnTo);
                }, function () { edit(kind, key, title, returnTo); });
            }, returnTo);
        }
        var entries = Object.keys(groupNames).map(function (key) { return { title: groupNames[key], value: key, kind: 'groups' }; });
        selectMenu('Группы, порядок и масштаб', entries.concat(Object.keys(canvasParts).map(function (key) {
            return { title: canvasParts[key][0], value: key, kind: 'parts' };
        })), function (item) { edit(item.kind, item.value, item.title, function () { editCanvasGroups(page, back); }); }, back);
    }

    function renderFilmHero(page, layout, stored) {
        var start = page.body.querySelector('.full-start-new, .full-start');
        var info = start && start.querySelector('.full-start-new__right, .full-start__right');
        if (!info) return;
        var hero = page.hero;
        if (!hero || hero.start !== start) {
            hero = { start: start, logo: element('img', 'ls-film-logo'), synopsis: element('div', 'ls-film-summary') };
            filmCanvas(hero, info);
            page.hero = hero;
            hero.logo.addEventListener('load', function () {
                if (hero.logo.naturalWidth) start.classList.add('ls-has-logo');
            });
            hero.logo.addEventListener('error', function () { start.classList.remove('ls-has-logo'); });
        }
        if (settings.enabled) {
            fillFilmCanvas(hero, page.movie, stored);
            var scrollBody = hero.canvas.closest('.scroll__body');
            var scroll = scrollBody && scrollBody.closest('.scroll');
            if (scroll) {
                trackFilmScroll(hero, scrollBody, scroll);
                var scrollContent = scrollBody.parentElement;
                var inset = hero.canvas.getBoundingClientRect().top - scrollBody.getBoundingClientRect().top +
                    (parseFloat(window.getComputedStyle(scrollContent).paddingTop) || 0);
                var available = Math.min(window.innerHeight, scroll.getBoundingClientRect().bottom) -
                    Math.max(0, scroll.getBoundingClientRect().top) - Math.max(0, inset);
                if (available > 100) hero.canvas.style.setProperty('--ls-hero-height', Math.floor(available) + 'px');
            }
        }
        else restoreCanvas(hero);
        page.body.setAttribute('data-ls-film-shape', member(shapes, stored.playShape, settings.playShape));
        page.body.setAttribute('data-ls-film-buttons', member(buttonStyles, stored.buttonStyle, settings.buttonStyle));
        var movie = page.movie;
        var safeArt = settings.enabled && !movie.adult && !movie.blocked && !movie.lgbt;
        var logos = safeArt && filmValue(stored, 'filmTitle') === 'auto' ? movieLogos(movie) : [];
        if (hero.logo.lsSource !== (logos[0] || '')) start.classList.remove('ls-has-logo');
        hero.logo.alt = plain(movie.title || movie.name, 120);
        setImage(hero.logo, logos[0], logos[1], logos[2]);
        hero.useArt = safeArt && !page.body.classList.contains('ls-detail-no-backdrop');
        hero.frames = frameSources(movie, window.innerWidth >= 1700 ? 'original' : 'w1280', nativeBackdrop(page.body, movie));
        if (activeFilmPlanePage === page) updateFixedFilm(page);
        var overview = plain(movie.overview, 1000);
        hero.synopsis.textContent = settings.filmSummary && !page.body.classList.contains('ls-detail-no-description') && !movie.adult
            ? overview.slice(0, 170) + (overview.length > 170 ? '…' : '') : '';
    }

    function registerSettings() {
        app.SettingsApi.addComponent({ component: id, name: 'Lampa Studio', icon: icons,
            before: read('settingsFirst', true) ? 'interface' : undefined });
        Object.keys(sections).forEach(function (key) {
            if (app.Template && app.Template.add) app.Template.add('settings_' + id + '_' + key, '<div></div>');
            else app.SettingsApi.addComponent({ component: id + '_' + key, name: sections[key], icon: icons });
        });
        settingsSection = id;
        option('enabled', 'trigger', 'Включить оформление');
        Object.keys(sections).forEach(function (key) {
            action('goto_' + key, sections[key], function () { openSection(key); });
        });
        action('export', 'Экспорт настроек и стилей', exportSettings);
        action('import', 'Импорт настроек и стилей', importSettings);
        action('presets', 'Пресеты настроек Studio', editPresets);
        action('editActive', 'Редактор открытого фильма', function () {
            syncActivity();
            if (fullPage) showEditor(fullPage, 'settings_component');
            else notice('Сначала открой карточку фильма');
        });
        settingsSection = id + '_theme';
        option('theme', 'title', 'Внешний вид');
        action('transparency', 'Прозрачность интерфейса', function () {
            slider('Прозрачность фона панелей и кнопок', 0, 100, 5, 100 - number(settings.panelOpacity, 0, 100, 92),
                function (value) { root.style.setProperty('--ls-panel-alpha', String(1 - value / 100)); },
                function (value) { write('panelOpacity', String(100 - value)); updateSettings(); });
        });
        option('uiScale', 'select', 'Размер элементов интерфейса', steps([80, 90, 100, 110, 125], '%'));
        option('textScale', 'select', 'Размер текста', steps([80, 90, 100, 110, 120, 130, 140], '%'));
        option('settingsFirst', 'trigger', 'Поднять Lampa Studio в списке настроек');
        option('font', 'select', 'Шрифт интерфейса', fontNames, 'Кириллица и латиница. При недоступности загрузки используется системный шрифт.');
        settingsSection = id + '_side';
        action('menuItems', 'Иконки и названия бокового меню', function () { editActions(null); });
        settingsSection = id + '_theme';
        option('design', 'select', 'Компоновка интерфейса', { editorial: 'Обложка · крупные заголовки и чистый фокус', grid: 'Сетка · компактные панели', lounge: 'Лаунж · мягкие отдельные блоки', classic: 'Прежняя компоновка' });
        option('themeMode', 'select', 'Как тема использует цвет', themeModes);
        option('themeIntensity', 'select', 'Выраженность цвета', steps([0, 20, 40, 55, 75, 100], '%'));
        action('palettes', 'Выбрать палитру', choosePalette, '8 схем с раздельными ролями цвета');
        action('colors', 'Настроить цвета', chooseColorTarget, 'Цвет фона, панелей и акцента');
        action('profiles', 'Мои палитры', showProfiles, 'Сохранение и применение трёх своих палитр');
        settingsSection = id + '_side';
        option('panel', 'select', 'Стиль бокового меню', { floating: 'Плавающая панель', solid: 'Сплошная панель', rail: 'Панель с акцентной полосой', soft: 'Мягкий градиент', native: 'Без подложки' });
        option('menuOpacity', 'select', 'Непрозрачность бокового меню',
            { '-1': 'По настройкам темы', '0': '0%', '20': '20%', '40': '40%', '60': '60%', '80': '80%', '100': '100%' });
        settingsSection = id + '_theme';
        option('radius', 'select', 'Скругление карточек и баннера', steps([0, 4, 8, 12, 16, 18, 22, 28, 34, 40], ' px'));
        settingsSection = id + '_controls';
        option('controlRadius', 'select', 'Скругление кнопок', steps([0, 4, 8, 12, 16, 20, 24, 28], ' px'));
        option('buttonStyle', 'select', 'Материал и форма кнопок', buttonStyles);
        option('buttonFocus', 'select', 'Выделение кнопок', { fill: 'Заливка', ink: 'Цвет логотипа и текста со свечением' });
        settingsSection = id + '_side';
        option('sideShape', 'select', 'Форма боковой панели', { rounded: 'Мягкий прямоугольник', square: 'Прямые углы', cut: 'Срезанные углы', capsule: 'Сильное скругление' });
        option('sideMaterial', 'select', 'Материал боковой панели', { theme: 'Поверхность темы', solid: 'Плотная', glass: 'Стекло', clear: 'Прозрачная' });
        settingsSection = id + '_playback';
        option('sourceSkin', 'select', 'Окно выбора источника', { showcase: 'Кинозал', list: 'Лаконичный список', glass: 'Стеклянные плитки', native: 'Штатное' });
        option('sourceHeroSize', 'select', 'Высота афиши источников', steps([8, 10, 12, 15, 18], ' em'));
        option('sourceDensity', 'select', 'Плотность списка источников', { normal: 'Обычная', compact: 'Компактная', relaxed: 'Свободная' });
        option('playerSkin', 'select', 'Контролы плеера', { cinema: 'Кинозал', float: 'Плавающая панель', minimal: 'Минимальная панель', native: 'Штатный плеер' });
        option('playerSize', 'select', 'Масштаб панели плеера', steps([75, 85, 100, 115, 135], '%'));
        option('playerTimeline', 'select', 'Толщина шкалы просмотра', steps([3, 4, 6, 8, 12], ' px'));
        option('playerOpacity', 'select', 'Непрозрачность панели плеера', steps([20, 40, 60, 80, 100], '%'));
        option('playerInfo', 'trigger', 'Техническая информация в плеере');
        settingsSection = id + '_controls';
        option('playShape', 'select', 'Форма кнопок просмотра', shapes);
        option('iconPack', 'select', 'Пак значков', packs);
        option('actionIcons', 'select', 'Подписи у кнопок фильма', { label: 'Иконка и подпись', icon: 'Только иконка' });
        settingsSection = id + '_theme';
        option('loader', 'select', 'Анимация загрузки', { static: 'Статичная · низкая', native: 'Штатная', ring: 'Кольцо · низкая', dots: 'Три точки · низкая', bar: 'Штрих · низкая', scanner: 'Сканирующая линия · низкая', iris: 'Двойная диафрагма · низкая', breath: 'Мягкий пульс · низкая', orbit: 'Гладкое кольцо · низкая' });
        settingsSection = id + '_catalog';
        option('focusMove', 'select', 'Движение с любым выделением', motionTypes);
        option('focusMoveStrength', 'select', 'Сила движения карточки', steps([0, 20, 40, 60, 80, 100], '%'));
        option('glowLoad', 'select', 'Размер и нагрузка свечения', { low: 'Компактное · низкая', medium: 'Широкое · средняя', high: 'Мягкое широкое · повышенная' });
        option('pulseLoad', 'select', 'Нагрузка пульса', { off: 'Статичная рамка · низкая', once: 'Один импульс · низкая', loop: 'Непрерывно · средняя' });
        option('focusStrength', 'select', 'Сила эффекта', steps([0, 15, 30, 45, 60, 75, 90, 100], '%'));
        option('focus', 'select', 'Эффект при наведении или фокусе пульта', focusStyles);
        option('motion', 'select', 'Длительность эффекта', steps([0, 90, 180, 260, 360], ' мс'));
        settingsSection = id + '_homeback';
        option('home', 'title', 'Фон главной');
        option('homeBackdrop', 'select', 'Фон каталога', { gradient: 'Статичный градиент', frame: 'Чистый кадр', vignette: 'Кадр с виньеткой', wash: 'Рассеянный цвет кадра · без фильтров', custom: 'Своё изображение' });
        option('tabBackdrop', 'trigger', 'Фильм на фоне Избранного, Истории и Персон');
        option('homeShade', 'select', 'Затемнение фона главной', steps([0, 15, 35, 55, 75, 90], '%'));
        option('homeImage', 'input', 'Картинка для фона главной', null, 'Прямой HTTPS-адрес.');
        settingsSection = id + '_home';
        option('banner', 'select', 'Что показывать в баннере', { off: 'Выключен', focus: 'Выделенная карточка', fixed: 'Закреплённый фильм или сериал', favorites: 'Карусель избранного', recommendations: 'Карусель рекомендаций каталога', custom: 'Своя картинка и текст' });
        option('carouselMotion', 'select', 'Переход между кадрами', {
            fade: 'Плавное растворение · средняя', slide: 'Мягкий сдвиг · средняя', none: 'Без анимации · низкая'
        });
        option('carouselLimit', 'select', 'Фильмов в карусели', steps([16, 24, 40, 60, 80], ''));
        option('carouselSpeed', 'select', 'Интервал карусели', { '0': 'Вручную', '5': '5 с', '8': '8 с', '12': '12 с', '20': '20 с' });
        option('bannerOpacity', 'select', 'Видимость изображения баннера', steps([0, 20, 40, 60, 80, 100], '%'));
        option('bannerHeight', 'select', 'Высота баннера', { short: 'Низкий', normal: 'Средний', tall: 'Высокий', hero: 'До двух третей экрана' });
        option('bannerArt', 'select', 'Изображение баннера', { both: 'Широкий кадр и миниатюра', frame: 'Широкий кадр' });
        option('bannerPosterShape', 'select', 'Форма мини-постера', { portrait: 'Вертикальная', square: 'Квадрат', circle: 'Круг' });
        option('bannerPosterRadius', 'select', 'Скругление мини-постера', steps([0, 4, 8, 12, 18, 24, 32, 40], ' px'));
        option('bannerPosterBorder', 'select', 'Акцентная обводка мини-постера', steps([0, 1, 2, 3, 4, 6], ' px'));
        option('bannerFit', 'select', 'Масштаб изображения', { cover: 'Заполнить', contain: 'Вписать' });
        option('bannerLayout', 'select', 'Композиция баннера', { card: 'Баннер-карточка', edge: 'На всю ширину · прямые углы', cinema: 'Кинозал · кадр за информацией', split: 'Афиша · кадр рядом с текстом' });
        option('bannerPosition', 'select', 'Кадрирование', { top: 'Выше', center: 'По центру', bottom: 'Ниже' });
        option('bannerWidth', 'select', 'Ширина баннера', { wide: 'На всю ширину', inset: 'С отступами', narrow: 'Компактная' });
        option('bannerAlign', 'select', 'Расположение текста', { left: 'Слева по центру', bottom: 'Слева внизу', center: 'По центру' });
        option('bannerTint', 'select', 'Тонировка баннера', steps([0, 15, 35, 55, 75, 100], '%'));
        option('bannerMeta', 'trigger', 'Показывать год и оценку в баннере');
        option('bannerSynopsis', 'trigger', 'Показывать описание в баннере');
        option('bannerImage', 'input', 'Картинка своего баннера', null, 'Прямой HTTPS-адрес изображения.');
        option('bannerTitle', 'input', 'Заголовок своего баннера');
        option('bannerText', 'input', 'Текст своего баннера');
        settingsSection = id + '_catalog';
        option('list', 'title', 'Карточки в каталоге');
        option('posters', 'select', 'Отображение постеров', posterLayouts);
        option('cardShape', 'select', 'Форма карточек', { round: 'Скруглённые', square: 'Прямые углы', cut: 'Срезанные углы', ticket: 'Билет', arch: 'Арка' });
        option('activationMotion', 'select', 'Анимация активации карточек', { press: 'Нажатие', flash: 'Импульс света', lift: 'Подъём', none: 'Нет' });
        option('frame', 'select', 'Обводка постеров', { accent: 'Цвет акцента', light: 'Светлый контур', dark: 'Тёмный контур', off: 'Без обводки' });
        option('year', 'trigger', 'Показывать год');
        option('score', 'trigger', 'Показывать рейтинг');
        settingsSection = id + '_film';
        option('details', 'title', 'Страница фильма или сериала');
        option('filmMotion', 'select', 'Переход в карточку фильма', { rise: 'Плавный подъём', fade: 'Растворение', zoom: 'Плавное приближение', none: 'Нет' });
        option('filmScale', 'select', 'Общий масштаб полотна', steps([70, 85, 100, 115, 135], '%'));
        option('logoWidth', 'select', 'Максимальная ширина логотипа', steps([25, 40, 60, 80, 100], '%'));
        action('sharedFilmActions', 'Иконки и подписи всех фильмов', function () {
            editActions(fullPage, null, true);
        });
        action('canvas', 'Расположение блоков на полотне', function () { editCanvas(null); });
        Object.keys(filmScaleLabels).forEach(function (key) {
            option(key, 'select', filmScaleLabels[key], key === 'logoScale' ? logoSizeSteps : filmSizeSteps);
        });
        option('filmShade', 'select', 'Затемнение всего кадра', steps([0, 15, 22, 35, 55, 75, 90], '%'));
        option('filmGradient', 'select', 'Затемнение под информацией', steps([0, 20, 40, 60, 82, 100], '%'));
        option('filmTitle', 'select', 'Заголовок в кинозале', { auto: 'Логотип при наличии', text: 'Название фильма' });
        option('filmSummary', 'trigger', 'Короткое описание на первом экране');
        option('detailPoster', 'trigger', 'Показывать постер');
        option('detailScore', 'trigger', 'Показывать рейтинги');
        option('detailBackdrop', 'trigger', 'Показывать фоновый кадр');
        option('tagline', 'trigger', 'Показывать слоган');
        option('reactions', 'trigger', 'Показывать блок реакций');
        option('description', 'trigger', 'Показывать описание');
        settingsSection = id + '_header';
        option('headerScale', 'select', 'Размер верхней панели', steps([75, 85, 100, 115, 135], '%'));
        action('headerItems', 'Элементы верхней панели', editHeader);
        settingsSection = id;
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
        return active && /^(main|home)$/.test(active.component) ? activityElement(active) : null;
    }

    var detailObserver;
    var detailContainer;
    var queuedDetail = false;
    var homeArt;
    var catalogArt;

    function syncCatalogArt() {
        if (!catalogArt) return;
        var active = activeActivity();
        var film = active && /^(full|full_new)$/.test(active.component);
        var visible = settings.enabled && (!film && (homeArt || tabArt));
        toggle(catalogArt, 'ls-catalog-visible', Boolean(visible));
        var ready = Boolean(visible && (catalogArt.classList.contains('ls-loaded') || catalogArt.classList.contains('ls-home-color')));
        toggle(root, 'ls-ambient-active', ready && !tabArt);
        toggle(root, 'ls-tab-ambient', ready && Boolean(tabArt));
    }

    function isSourceActivity(active) {
        if (!active || /^(full|full_new|main|home)$/.test(active.component || '')) return false;
        return /online|source|stream|^modss?$|^torrents?$|^iptv$|^tv$|skaz/.test(String(active.component || '').toLowerCase());
    }

    function syncPlaybackSource(active) {
        if (!isSourceActivity(active)) return;
        var body = activityElement(active);
        if (!body || !settings.enabled) return;
        var kind = String(active.component || '');
        if (/^(tvskaz|iptv|tv)$/i.test(kind)) {
            body.classList.add('ls-live-tv');
            return;
        }
        body.classList.add('ls-sources');
        if (/^(native|list)$/.test(settings.sourceSkin)) return;
        var movie = active.card || active.movie || active.object && active.object.card;
        if (!usableCard(movie)) return;
        var scroll = body.querySelector('.scroll__body');
        if (!scroll || /^(lampacskaz|skaz_online)$/i.test(kind) || body.querySelector('.online__hero, .mods__hero, .online-hero, .source-hero, .ls-source-hero, .skaz-hero, .skaz__hero, .online-prestige')) return;
        var hero = element('section', 'ls-source-hero');
        var image = element('div', 'ls-source-hero__art');
        var copy = element('div', 'ls-source-hero__copy');
        var logo = element('img', 'ls-source-hero__logo');
        logo.alt = '';
        copy.appendChild(logo);
        copy.appendChild(element('h2', '', plain(movie.title || movie.name, 110)));
        var logos = movieLogos(movie);
        setImage(logo, logos[0], logos[1], logos[2]);
        copy.appendChild(element('p', '', plain(movie.overview, 220)));
        hero.appendChild(image);
        hero.appendChild(copy);
        scroll.insertBefore(hero, scroll.firstChild);
        paintImage(image, frameSources(movie, 'w780'), movie, true);
    }

    function syncActivity() {
        var active = activeActivity();
        syncPlaybackSource(active);
        if (isSourceActivity(active)) window.setTimeout(function () {
            if (activeActivity() === active) syncPlaybackSource(active);
        }, 300);
        var container = active && /^(full|full_new)$/.test(active.component) && activityElement(active);
        if (detailContainer !== container) {
            if (detailObserver) detailObserver.disconnect();
            detailContainer = container;
            if (container && window.MutationObserver) {
                if (!detailObserver) detailObserver = new MutationObserver(function (mutations) {
                    if (fullPage && detailContainer && detailContainer.contains(fullPage.body) && mutations.some(function (mutation) {
                        var target = mutation.target.nodeType === 1 ? mutation.target : mutation.target.parentElement;
                        return target && target.closest('.full-start-new__buttons, .full-start__buttons');
                    })) decorateActions(fullPage);
                    if (queuedDetail) return;
                    queuedDetail = true;
                    window.setTimeout(safe(function () {
                        queuedDetail = false;
                        if (detailContainer) syncFilm(activeActivity(), detailContainer);
                    }), 60);
                });
                detailObserver.observe(container, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['src', 'data-src', 'aria-label', 'title'] });
            }
        }
        syncFilm(active, container);
        watchHome();
        watchTab();
        syncCatalogArt();
        decorateActions();
        arrangeHeader();
    }

    function syncFilm(active, container) {
        var body = container && (container.lampaStudioPage ? container : container.querySelector('[data-ls-layout]'));
        if (!body && container && active && active.card && !active.card.adult && !active.card.blocked && !active.card.lgbt) {
            var start = container.querySelector('.full-start-new, .full-start');
            if (start) {
                var movie = active.card;
                body = start.parentElement;
                body.lampaStudioPage = { body: body, movie: movie, key: mediaKey(movie, active) };
                decorateFull(body.lampaStudioPage);
            }
        }
        fullPage = body && body.lampaStudioPage;
        if (fullPage) {
            var newArt = nativeBackdrop(fullPage.body, fullPage.movie);
            if (newArt !== fullPage.nativeArt) {
                fullPage.nativeArt = newArt;
                decorateFull(fullPage);
            } else decorateActions(fullPage);
        }
        updateFixedFilm(fullPage);
    }

    function watchHome() {
        var next = settings.enabled ? homeElement() : null;
        if (next !== home) {
            if (observer) observer.disconnect();
            if (banner && banner.box.parentNode) banner.box.parentNode.removeChild(banner.box);
            banner = null;
            focusedCard = null;
            if (home && home.lsBannerHost) home.lsBannerHost.classList.remove('ls-banner-host', 'ls-cinema-host');
            root.classList.remove('ls-cinema-home');
            if (homeArt) homeArt.lsSignature = null;
            homeArt = null;
            home = next;
            carouselIndex = 0;
            scheduleCarousel();
            if (home) homeArt = catalogArt || (catalogArt = fixedLayer('ls-home-art'));
            if (home && window.MutationObserver) {
                if (!observer) observer = new MutationObserver(function (mutations) {
                    if (mutations.some(function (item) { return !banner || !banner.box.contains(item.target); })) scheduleBanner();
                });
                observer.observe(home, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'data-src'] });
            }
        }
        syncCarouselShortcut();
        if (home && !banner) renderBanner();
        else scheduleBanner();
        if (!home) window.clearTimeout(carouselTimer);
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
        if (!data && window.jQuery) data = window.jQuery(card).data('card') || window.jQuery(card).data('data');
        if (data && (data.adult || data.blocked || data.lgbt || data.profile_path)) return null;
        if (card.classList.contains('card--adult')) return null;
        var title = card.querySelector('.card__title');
        return data && (data.title || data.name) ? data : title && title.textContent ? { title: title.textContent } : null;
    }

    function focusBanner(event) {
        if (!home || !/^(focus|off)$/.test(settings.banner)) return;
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
            if (cardData(cards[index])) return cards[index];
        }
        return null;
    }

    var verifiedFrames = {};
    var verifiedOrder = [];

    function frameIdentity(card) {
        if (!card || !card.id) return '';
        var kind = card.first_air_date || card.original_name || card.media_type === 'tv' || card.number_of_seasons ? 'tv' : 'movie';
        return (card.tmdb_id ? 'tmdb' : plain(card.source || 'tmdb', 40)) + '|' + kind + '|' + plain(card.tmdb_id || card.id, 80);
    }

    function knownFrame(card) {
        var key = mediaKey(card || {});
        var alias = frameIdentity(card);
        if (!key || !alias) return '';
        var memory = verifiedFrames[key] || verifiedFrames[alias];
        if (memory) return memory;
        var stored = read('verified_frames_v4', {}) || {};
        var entry = stored[key] || stored[alias];
        if (entry && Date.now() - entry.at < 7 * 86400000) return providerImage(entry.url);
        return '';
    }

    function rememberFrame(card, url, original) {
        url = providerImage(url);
        if (!url || !usableCard(card)) return;
        var stored = read('verified_frames_v4', {}) || {};
        var changed = false;
        [mediaKey(card), frameIdentity(card), original && mediaKey(original), frameIdentity(original)].forEach(function (key) {
            if (!key || verifiedFrames[key] === url) return;
            if (!verifiedFrames[key]) verifiedOrder.push(key);
            verifiedFrames[key] = url;
            if (verifiedOrder.length > 48) delete verifiedFrames[verifiedOrder.shift()];
            if (url.toLowerCase().indexOf('https://image.tmdb.org/') === 0 && url.indexOf('?') < 0 && (!stored[key] || stored[key].url !== url)) {
                stored[key] = { url: url, at: Date.now() };
                changed = true;
            }
        });
        if (changed) {
            var keys = Object.keys(stored).sort(function (first, second) { return stored[second].at - stored[first].at; });
            keys.slice(24).forEach(function (key) { delete stored[key]; });
            write('verified_frames_v4', stored);
        }
    }

    function cacheFrameDetails(movie, original) {
        if (!movie || movie.adult || movie.blocked || movie.lgbt) return;
        [mediaKey(movie), original && mediaKey(original)].forEach(function (key) {
            if (!key) return;
            if (!detailsCache[key]) detailOrder.push(key);
            detailsCache[key] = movie;
            if (detailOrder.length > 32) delete detailsCache[detailOrder.shift()];
        });
    }

    function frameSources(card, quality, native) {
        if (!card || card.adult || card.blocked || card.lgbt) return [];
        var path = card.backdrop_path;
        var wideImages = card.images && card.images.backdrops;
        var alt = quality === 'original' ? 'w1280' : quality === 'w1280' ? 'w780' : 'w1280';
        return [
            tmdbImage(path, quality), native, knownFrame(card), providerImage(card.background_image),
            providerImage(card.backdrop), providerImage(card.backdrop_url),
            directFrame(card, quality), tmdbImage(path, alt), directFrame(card, alt)
        ].concat((Array.isArray(wideImages) ? wideImages : []).slice(0, 3).map(function (image) {
            return image && tmdbImage(image.file_path, quality);
        })).filter(function (url, index, list) { return Boolean(url) && list.indexOf(url) === index; });
    }

    function mountDecodedFrame(layer, image, load) {
        var previous = layer.lsImage;
        var wash = layer === catalogArt && settings.homeBackdrop === 'wash' && !root.classList.contains('ls-cinema-home');
        if (previous && previous.lsSourceUrl === image.src && previous.lsWash === wash) return;
        var bannerArt = banner && (layer === banner.image || layer === banner.poster);
        var motion = bannerArt ? settings.carouselMotion : 'fade';
        var animate = !wash && motion !== 'none' && (bannerArt || layer === catalogArt || layer === filmPlane) &&
            !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        if (layer.lsTransitioning) {
            layer.lsNextFrame = { image: image, load: load };
            return;
        }
        var source = image.src;
        if (wash) {
            var sample = element('canvas');
            var surface = element('canvas');
            sample.width = 5; sample.height = 3;
            surface.width = 96; surface.height = 54;
            var input = sample.getContext('2d');
            var output = surface.getContext('2d');
            if (input && output) {
                input.drawImage(image, 0, 0, 5, 3);
                output.drawImage(sample, 0, 0, surface.width, surface.height);
                image = surface;
            }
        }
        image.lsSourceUrl = source;
        image.lsWash = wash;
        image.classList.add('ls-decoded-frame');
        image.alt = '';
        image.setAttribute('aria-hidden', 'true');
        if (animate) {
            if (previous) previous.classList.add('ls-decoded-out');
            image.classList.add('ls-fade-pending');
            if (motion === 'slide') image.classList.add('ls-fade-slide');
        } else if (previous && previous.parentNode === layer) layer.removeChild(previous);
        layer.appendChild(image);
        layer.lsImage = image;
        if (!animate) return;

        layer.lsTransitioning = true;
        var fadeRun = {};
        layer.lsFadeRun = fadeRun;
        window.requestAnimationFrame(function () {
            if (layer.lsFadeRun !== fadeRun) return;
            void image.offsetWidth;
            image.classList.remove('ls-fade-pending');
            window.setTimeout(function () {
                if (layer.lsFadeRun !== fadeRun) return;
                if (previous && previous.parentNode === layer) layer.removeChild(previous);
                image.classList.remove('ls-fade-slide');
                layer.lsTransitioning = false;
                var next = layer.lsNextFrame;
                layer.lsNextFrame = null;
                if (next && next.load === layer.lsLoad) mountDecodedFrame(layer, next.image, next.load);
            }, 670);
        });
    }

    var tabPage;
    var tabArt;
    var tabFocus;
    var tabFallback;
    var tabObserver;
    var tabTimer;
    var tabMoviePool = [];
    var tabPoolRequested = false;
    var personMovie = {};
    var personOrder = [];

    function rememberMovies(items) {
        (Array.isArray(items) ? items : []).forEach(function (card) {
            if (!usableCard(card) || !frameSources(card, 'w780').length) return;
            var key = mediaKey(card);
            if (tabMoviePool.some(function (item) { return mediaKey(item) === key; })) return;
            tabMoviePool.push(card);
            if (tabMoviePool.length > 40) tabMoviePool.shift();
        });
    }

    function rawScreenCard(target) {
        if (!target) return null;
        var data = target.card_data || target.person_data || (window.jQuery && (window.jQuery(target).data('card') ||
            window.jQuery(target).data('person') || window.jQuery(target).data('data')));
        if (data && typeof data === 'object') {
            if (data.id && target.matches('.card--person, .person, .person-card, [data-person-id]')) {
                return Object.assign({}, data, { media_type: 'person' });
            }
            return data;
        }
        var key = target.getAttribute('data-person-id') || target.getAttribute('data-id');
        return key && /^\d+$/.test(key) && target.matches('.card--person, .person, .person-card, [data-person-id]') ?
            { id: key, media_type: 'person' } : null;
    }

    function personCard(card) {
        return card && card.id && (card.profile_path || card.media_type === 'person' ||
            card.known_for_department || Array.isArray(card.known_for));
    }

    function movieFromCredits(entries) {
        return (Array.isArray(entries) ? entries : []).filter(function (card) {
            return usableCard(card) && frameSources(card, 'w780').length;
        }).sort(function (a, b) { return Number(b.vote_count || 0) - Number(a.vote_count || 0); })[0];
    }

    function creditsMovie(person) {
        var key = 'person_' + (person.tmdb_id || person.id);
        if (owns(personMovie, key)) return personMovie[key];
        var direct = movieFromCredits(person.known_for);
        if (direct) return direct;
        if (!app.Api || typeof app.Api.person !== 'function') return null;
        personMovie[key] = null;
        personOrder.push(key);
        if (personOrder.length > 30) delete personMovie[personOrder.shift()];
        app.Api.person({ id: person.tmdb_id || person.id, source: 'tmdb' }, function (result) {
            if (!owns(personMovie, key)) return;
            var credits = result && (result.credits || result.combined_credits) || {};
            var departments = Array.isArray(credits.knownFor) ? credits.knownFor : [];
            var works = departments.reduce(function (items, department) {
                return items.concat(department.credits || []);
            }, []);
            personMovie[key] = movieFromCredits(works.concat(result && result.movie || [], result && result.tv || [],
                result && result.cast || [], Array.isArray(credits) ? credits : credits.cast || [],
                Array.isArray(credits) ? [] : credits.crew || [])) || null;
            if (personMovie[key]) rememberMovies([personMovie[key]]);
            scheduleTabArtwork();
        }, function () { delete personMovie[key]; });
        return null;
    }

    function randomTabMovie() {
        var cards = tabPage ? Array.prototype.map.call(tabPage.querySelectorAll('.card'), rawScreenCard) : [];
        var pool = cards.filter(function (card) { return usableCard(card) && frameSources(card, 'w780').length; });
        if (!pool.length) pool = tabMoviePool;
        if (!pool.length && app.Favorite && app.Favorite.get) {
            ['history', 'book', 'like'].forEach(function (type) {
                try { rememberMovies(app.Favorite.get({ type: type })); } catch (error) {}
            });
            pool = tabMoviePool;
        }
        if (!pool.length && !tabPoolRequested && app.Api && app.Api.sources &&
                app.Api.sources.tmdb && typeof app.Api.sources.tmdb.get === 'function') {
            tabPoolRequested = true;
            app.Api.sources.tmdb.get('trending/movie/week', {}, function (result) {
                rememberMovies(result && result.results);
                scheduleTabArtwork();
            }, function () { tabPoolRequested = false; });
        }
        return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
    }

    function scheduleTabArtwork() {
        if (!tabPage || tabTimer) return;
        tabTimer = window.setTimeout(safe(function () {
            tabTimer = null;
            if (!tabPage || !tabArt) return;
            var card = rawScreenCard(tabFocus);
            var active = activeActivity();
            var activePerson = active && /^(actor|person)$/.test(active.component) &&
                (personCard(active.card) ? active.card : personCard(active.person) ? active.person : active.id ? { id: active.id, media_type: 'person' } : null);
            var person = personCard(card) ? card : activePerson;
            if (person) card = creditsMovie(person);
            if (person && !card) {
                tabArt.classList.add('ls-home-color');
                paintImage(tabArt, [], null, true);
                refreshBannerArt(tabArt);
                return;
            }
            if (usableCard(card)) card = enrichCard(card);
            var frames = frameSources(card, settings.homeBackdrop === 'wash' ? 'w300' : 'w1280');
            if (!frames.length && !person) {
                if (!tabFallback) tabFallback = randomTabMovie();
                frames = frameSources(tabFallback, 'w1280');
            }
            paintImage(tabArt, frames, null, true, true);
            refreshBannerArt(tabArt);
        }), 220);
    }

    function watchTab() {
        var active = activeActivity();
        var component = active && active.component;
        var eligible = /^(bookmarks|favorite|favorites|watch_history|history|myperson|person|actor|category|category_full|feed|search|timetable|relise|recomends|recommendations)$/.test(component || '');
        var next = settings.enabled && settings.tabBackdrop && eligible ? activityElement(active) : null;
        if (next === tabPage) { scheduleTabArtwork(); return; }
        if (tabObserver) tabObserver.disconnect();
        if (tabArt && !homeArt) tabArt.lsSignature = null;
        tabArt = null;
        root.classList.remove('ls-tab-ambient');
        tabPage = next;
        tabFocus = null;
        tabFallback = null;
        if (!tabPage) { if (catalogArt) catalogArt.classList.remove('ls-tab-art'); return; }
        tabArt = catalogArt || (catalogArt = fixedLayer('ls-home-art'));
        tabArt.classList.add('ls-tab-art');
        if (window.MutationObserver) {
            if (!tabObserver) tabObserver = new MutationObserver(scheduleTabArtwork);
            tabObserver.observe(tabPage, { childList: true, subtree: true });
        }
        scheduleTabArtwork();
    }

    function focusTabArtwork(event) {
        var target = node(event.target);
        if (!tabPage || !target || !tabPage.contains(target)) return;
        var card = target.closest ? target.closest('.card, .card--person, .person, .person-card, [data-person-id]') : target;
        if (tabFocus === card) return;
        tabFocus = card;
        scheduleTabArtwork();
    }

    var detailsCache = {};
    var detailOrder = [];
    var detailsTimer;
    var detailsPending;
    var detailsBusy = false;
    var detailsRetry = {};
    var lastHomeFrame;

    function directFrame(card, size) {
        var path = card && card.backdrop_path;
        return typeof path === 'string' && /^\/[\w./-]+$/.test(path) ? 'https://image.tmdb.org/t/p/' + size + path : '';
    }

    function requestDetails(card) {
        if (!usableCard(card) || !app.Api || typeof app.Api.full !== 'function') return;
        var key = mediaKey(card);
        if (!key || (owns(detailsCache, key) && frameSources(detailsCache[key], 'w1280').length) || detailsRetry[key] > Date.now() ||
                (knownFrame(card) && plain(card.overview, 230))) return;
        if (detailsPending && detailsPending.key === key) return;
        detailsPending = { card: card, key: key };
        if (detailsBusy) return;
        window.clearTimeout(detailsTimer);
        detailsTimer = window.setTimeout(loadDetails, 240);
    }

    function loadDetails() {
        if ((!home && !tabPage) || detailsBusy || !detailsPending) return;
        var item = detailsPending;
        detailsPending = null;
        if ((owns(detailsCache, item.key) && frameSources(detailsCache[item.key], 'w1280').length) ||
                detailsRetry[item.key] > Date.now()) return;
        detailsBusy = true;
        var completed = false;
        var card = item.card;
        var limit = window.setTimeout(function () { finish(null); }, 8000);
        function finish(data) {
            if (completed) return;
            completed = true;
            window.clearTimeout(limit);
            detailsBusy = false;
            var result = data && (data.movie || data.card || data);
            if (result && result.id && String(result.id) !== String(card.tmdb_id || card.id)) result = null;
            if (result && (result.backdrop_path || result.background_image || result.backdrop || result.overview) &&
                    !result.adult && !result.blocked && !result.lgbt) {
                cacheFrameDetails(result, card);
                if (!frameSources(result, 'w1280').length) detailsRetry[item.key] = Date.now() + 45000;
            } else {
                if (Object.keys(detailsRetry).length > 32) detailsRetry = {};
                detailsRetry[item.key] = Date.now() + 45000;
            }
            if (home || tabPage) {
                scheduleBanner();
                scheduleTabArtwork();
                if (detailsPending) detailsTimer = window.setTimeout(loadDetails, 240);
            }
        }
        try {
            app.Api.full({
                id: card.tmdb_id || card.id,
                card: card,
                method: card.first_air_date || card.original_name || card.media_type === 'tv' || card.number_of_seasons ? 'tv' : 'movie',
                source: card.tmdb_id ? 'tmdb' : card.source || 'tmdb'
            }, finish, function () { finish(null); });
        } catch (error) { finish(null); }
    }

    function enrichCard(card) {
        requestDetails(card);
        var data = detailsCache[mediaKey(card)];
        if (!data) return card;
        var enriched = {};
        Object.keys(card).forEach(function (key) { enriched[key] = card[key]; });
        ['backdrop_path', 'background_image', 'backdrop', 'backdrop_url', 'overview', 'poster_path', 'vote_average', 'images'].forEach(function (key) {
            if (data[key]) enriched[key] = data[key];
        });
        return enriched;
    }

    function enterCarousel() {
        if (!home || !banner || !carouselCard || !app.Controller.add ||
                !document.documentElement.contains(banner.box)) return;
        var controller = app.Controller;
        controller.add(id + '_carousel', {
            toggle: function () {
                controller.collectionSet(banner.box.parentNode);
                controller.collectionFocus(banner.box, banner.box.parentNode);
                banner.box.classList.add('ls-banner-focused');
            },
            gone: function () { if (banner) banner.box.classList.remove('ls-banner-focused'); },
            left: function () { stepCarousel(-1); },
            right: function () { stepCarousel(1); },
            enter: function () { openBannerCard(carouselCard); },
            down: function () { controller.toggle('content', true); },
            up: function () { controller.toggle('head', true); },
            back: function () { controller.toggle('content', true); }
        });
        controller.toggle(id + '_carousel', true);
    }

    function carouselNavigation(event) {
        if (event.keyCode !== 38 || !home || !banner || !carouselCard ||
                !carouselModes[settings.banner]) return;
        if (controllerName() === id + '_carousel' ||
                /^(settings|settings_component|select|head|menu|player|modal)$/.test(controllerName() || '')) return;
        var row = home.querySelector('.items-line');
        var focus = home.querySelector('.card.focus');
        if (!row || !focus || !row.contains(focus)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        enterCarousel();
    }

    function animateBannerText() {
        if (!banner || settings.carouselMotion === 'none') return;
        banner.copy.classList.remove('ls-banner-changing');
        void banner.copy.offsetWidth;
        banner.copy.classList.add('ls-banner-changing');
    }

    function renderBanner() {
        var row = home.querySelector('.items-line');
        var scrollBody = row && row.closest('.scroll__body') || home.querySelector('.scroll__body');
        var scroll = scrollBody && scrollBody.closest('.scroll');
        var mount = scroll && scroll.parentNode || home.querySelector('.activity__body') || home;
        if (home.lsBannerHost && home.lsBannerHost !== mount) home.lsBannerHost.classList.remove('ls-banner-host', 'ls-cinema-host');
        home.lsBannerHost = mount;
        var cinema = settings.bannerLayout === 'cinema' && settings.banner !== 'off';
        toggle(mount, 'ls-banner-host', settings.banner !== 'off');
        toggle(mount, 'ls-cinema-host', cinema);
        var content;
        if (settings.banner === 'custom') {
            carouselCard = null;
            content = {
                title: plain(settings.bannerTitle, 100),
                text: plain(settings.bannerText, 230),
                image: imageUrl(settings.bannerImage),
                ambient: settings.homeBackdrop === 'custom' ? imageUrl(settings.homeImage) : imageUrl(settings.bannerImage),
                meta: ''
            };
        } else {
            var current = focusedCard && home.contains(focusedCard) ? focusedCard : home.querySelector('.card.focus');
            var choice = cardData(current) ? current : row && firstCard(row);
            var candidates = carouselModes[settings.banner] ? carouselCards(row) : [];
            if (candidates.length && carouselIndex >= candidates.length) carouselIndex = 0;
            carouselCard = candidates[carouselIndex] || null;
            var card = carouselCard || (settings.banner === 'fixed' ? read('pinned', null) || cardData(choice) : cardData(choice)) ||
                (settings.banner === 'focus' ? lastBannerCard : null) || {};
            if (settings.banner === 'focus' && usableCard(card)) lastBannerCard = card;
            if (row && !row.lsMoviePoolSaved && row.querySelector('.card')) {
                row.lsMoviePoolSaved = true;
                rememberMovies(Array.prototype.map.call(row.querySelectorAll('.card'), rawScreenCard));
            }
            if (usableCard(card)) card = enrichCard(card);
            var year = plain(card.release_date || card.first_air_date || card.release_year, 10).slice(0, 4);
            var rating = Number(card.vote_average);
            var labels = [];
            if (/^[1-9]\d{3}$/.test(year)) labels.push(year);
            if (rating > 0 && rating <= 10) labels.push('★ ' + rating.toFixed(1));
            var thumb = !carouselCard && settings.banner !== 'fixed' && choice && choice.querySelector('img.card__img, .card__view img');
            var rendered = renderedImage(thumb);
            var frames = frameSources(card, 'w1280');
            var backdrop = frames[0] || '';
            var poster = artwork(card, true) || rendered;
            var lowFrames = frameSources(card, !cinema && settings.homeBackdrop === 'wash' ? 'w300' : 'w1280');
            var lowFrame = lowFrames[0] || '';
            var ambient = cinema ? backdrop : settings.homeBackdrop === 'custom' ? imageUrl(settings.homeImage) : lowFrame || backdrop;
            if (!cinema && settings.homeBackdrop === 'gradient') ambient = '';
            content = {
                poster: settings.bannerArt === 'both' || settings.bannerArt === 'poster' ? poster : '',
                fallback: poster,
                rendered: rendered,
                directFallback: directFrame(card, 'w780'),
                ambientFallback: settings.homeBackdrop === 'custom' ? '' : directFrame(card, 'w1280'),
                ambient: ambient,
                frames: frames,
                ambientFrames: cinema ? frames : settings.homeBackdrop === 'custom' ? [] : lowFrames,
                card: card,
                logo: settings.bannerLayout === 'cinema' ? movieLogos(card) : [],
                title: plain(card.title || card.name, 100),
                text: plain(card.overview, 230),
                image: settings.bannerArt === 'poster' ? '' : backdrop,
                meta: labels.join('  ·  ')
            };
        }
        if (homeArt) {
            var ambient = content.ambient;
            if (settings.homeBackdrop !== 'gradient' && settings.homeBackdrop !== 'custom') {
                if (ambient) lastHomeFrame = ambient;
                else ambient = lastHomeFrame;
            }
            toggle(root, 'ls-cinema-home', cinema);
            var flat = !cinema && settings.homeBackdrop === 'gradient';
            toggle(homeArt, 'ls-home-color', flat || (!ambient && !homeArt.lsImage));
            paintImage(homeArt, flat ? [] :
                [ambient].concat(content.ambientFrames || [], [content.ambientFallback]), content.card, true);
            refreshBannerArt(homeArt);
        }
        if (settings.banner === 'off') {
            if (banner && banner.box.parentNode) banner.box.parentNode.removeChild(banner.box);
            return;
        }
        if (!banner) {
            var box = element('section', 'ls-banner');
            var image = element('div', 'ls-banner__image');
            var copy = element('div', 'ls-banner__copy');
            var cover = element('div', 'ls-banner__poster');
            banner = {
                box: box, image: image, poster: cover, copy: copy, title: element('div', 'ls-banner__title'),
                logo: element('img', 'ls-banner__logo'), meta: element('div', 'ls-banner__meta'), text: element('div', 'ls-banner__text')
            };
            box.addEventListener('click', function () { if (carouselCard) openBannerCard(carouselCard); });
            box.addEventListener('hover:enter', function () { if (carouselCard) openBannerCard(carouselCard); });
            box.addEventListener('hover:focus', function () {
                if (carouselCard && controllerName() !== id + '_carousel') enterCarousel();
            });
            box.appendChild(image);
            box.appendChild(cover);
            box.appendChild(copy);
            copy.appendChild(banner.logo);
            banner.logo.alt = '';
            copy.appendChild(banner.title);
            copy.appendChild(banner.meta);
            copy.appendChild(banner.text);
        }
        if (banner.box.parentNode !== mount) mount.insertBefore(banner.box, scroll || mount.firstChild);
        toggle(banner.box, 'ls-banner-carousel', Boolean(carouselCard));
        toggle(banner.box, 'selector', Boolean(carouselCard));
        if (carouselCard) {
            banner.box.setAttribute('role', 'button');
            banner.box.setAttribute('aria-label', content.title || 'Открыть фильм');
        } else {
            banner.box.removeAttribute('role');
            banner.box.removeAttribute('aria-label');
        }
        if (banner.activeTitle !== content.title) {
            if (banner.activeTitle && carouselCard) animateBannerText();
            banner.activeTitle = content.title;
        }
        var logos = content.logo || [];
        setImage(banner.logo, logos[0], logos[1], logos[2]);
        paintImage(banner.image, cinema ? [] : content.frames || [content.image], content.card, Boolean(content.card), !cinema);
        paintImage(banner.poster, cinema ? [] : [content.poster, content.rendered, content.fallback], null, false, !cinema && Boolean(content.title));
        toggle(banner.box, 'ls-banner-frame-pref', settings.bannerArt === 'frame');
        if (!settings.bannerSynopsis) content.text = '';
        if (!settings.bannerMeta) content.meta = '';
        ['title', 'meta', 'text'].forEach(function (key) {
            if (banner[key].textContent !== content[key]) banner[key].textContent = content[key];
        });
    }

    function renderedImage(img) {
        if (!img) return '';
        var choices = [img.currentSrc, img.src, img.getAttribute('data-src'), img.getAttribute('data-original')];
        for (var index = 0; index < choices.length; index += 1) {
            var url = choices[index];
            if (!url || /(?:empty|placeholder|loader|broken|img_load)\.(?:png|svg)/i.test(url)) continue;
            var anchor = document.createElement('a');
            anchor.href = url;
            if (/^https?:$/.test(anchor.protocol)) return anchor.href;
        }
        return '';
    }

    function refreshBannerArt(layer) {
        if (layer === catalogArt) syncCatalogArt();
        if (layer === filmPlane) toggle(root, 'ls-fixed-film-ready',
            Boolean(activeFilmPlanePage) && layer.classList.contains('ls-loaded'));
        if (banner && (layer === banner.image || layer === banner.poster)) {
            toggle(banner.box, 'ls-banner-has-art', banner.image.classList.contains('ls-loaded') ||
                banner.poster.classList.contains('ls-loaded'));
        }
    }

    function paintImage(layer, candidates, card, landscape, keep) {
        candidates = candidates.filter(function (url, index, list) {
            return typeof url === 'string' && /^https?:\/\//i.test(url) && list.indexOf(url) === index;
        });
        var signature = candidates.join('\n') + (landscape ? '|wide' : '') +
            (layer === catalogArt ? '|' + settings.homeBackdrop + '|' + root.classList.contains('ls-cinema-home') : '');
        if (!candidates.length && layer === catalogArt && !layer.classList.contains('ls-home-color')) {
            layer.lsSignature = null;
            return;
        }
        if (layer.lsSignature === signature) return;
        layer.lsSignature = signature;
        var load = {};
        layer.lsLoad = load;
        function clear() {
            layer.style.backgroundImage = '';
            while (layer.firstChild) layer.removeChild(layer.firstChild);
            layer.lsImage = null;
            layer.lsFadeRun = null;
            layer.lsTransitioning = false;
            layer.lsNextFrame = null;
            layer.classList.remove('ls-loaded');
            refreshBannerArt(layer);
        }
        if (!candidates.length) {
            if (!keep) clear();
            return;
        }
        var index = 0;
        var loader;
        var timer;
        function attempt() {
            if (layer.lsLoad !== load || layer.lsSignature !== signature) return;
            if (index >= candidates.length) return;
            var url = candidates[index++];
            loader = new Image();
            var request = loader;
            function advance() {
                if (request !== loader) return;
                window.clearTimeout(timer);
                request.onload = null;
                request.onerror = null;
                attempt();
            }
            request.onload = function () {
                if (request !== loader || layer.lsLoad !== load || layer.lsSignature !== signature) return;
                window.clearTimeout(timer);
                if (!request.naturalWidth || (landscape && request.naturalWidth <= request.naturalHeight)) { advance(); return; }
                mountDecodedFrame(layer, request, load);
                if (landscape && card) rememberFrame(card, url);
                layer.classList.add('ls-loaded');
                if (layer === catalogArt) layer.classList.remove('ls-home-color');
                refreshBannerArt(layer);
            };
            request.onerror = advance;
            timer = window.setTimeout(advance, landscape ? 2200 : 3000);
            request.src = url;
        }
        attempt();
    }

    function setImage(image, url, fallback, alternate) {
        var candidates = [url, fallback, alternate].filter(function (value, index, list) {
            return value && list.indexOf(value) === index;
        });
        var signature = candidates.join('\n');
        if (image.lsSignature === signature) return;
        image.lsSignature = signature;
        image.lsSource = url || '';
        image.classList.remove('ls-loaded');
        if (!candidates.length) {
            image.onload = null;
            image.onerror = null;
            image.removeAttribute('src');
            return;
        }
        var index = 0;
        image.onload = function () { image.classList.add('ls-loaded'); };
        image.onerror = function () {
            image.classList.remove('ls-loaded');
            index += 1;
            if (index < candidates.length) image.src = candidates[index];
        };
        image.src = candidates[0];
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
        var layout = 'cinematic';
        page.body.setAttribute('data-ls-film-align', 'left');
        page.body.setAttribute('data-ls-film-vertical', 'bottom');
        page.body.setAttribute('data-ls-logo-align', 'left');
        page.body.style.setProperty('--ls-film-scale', number(filmValue(stored, 'filmScale'), 70, 135, 100) / 100);
        page.body.style.setProperty('--ls-logo-width', number(filmValue(stored, 'logoWidth'), 25, 100, 60) + '%');
        page.body.setAttribute('data-ls-film-corner', filmValue(stored, 'filmCorner') === 'bottom' ? 'bottom' : 'top');
        ['logo', 'tagline', 'summary', 'badge', 'button'].forEach(function (key) {
            page.body.style.setProperty('--ls-film-' + key + '-scale', number(filmValue(stored, key + 'Scale'), 60, key === 'logo' ? 280 : 170, 100) / 100);
        });
        applyFilmShade(page, filmValue(stored, 'filmShade'), filmValue(stored, 'filmGradient'));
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
        decorateActions(page);
    }

    function saveFilm(key, part, value) {
        var stored = read('film_' + key, {});
        if (!stored || typeof stored !== 'object') stored = {};
        if (value === 'inherit') delete stored[part];
        else stored[part] = value;
        write('film_' + key, stored);
        if (fullPage && fullPage.key === key) decorateFull(fullPage);
    }

    var filmSizeSteps = steps([60, 75, 85, 100, 120, 140, 170], '%');
    var logoSizeSteps = steps([60, 85, 100, 120, 150, 180, 220, 250, 280], '%');
    var filmScaleLabels = { logoScale: 'Размер логотипа', taglineScale: 'Размер слогана',
        summaryScale: 'Размер краткого описания', badgeScale: 'Размер оценок и реакций', buttonScale: 'Размер кнопок' };

    function showEditor(page, returnTo) {
        var controller = app.Controller;
        function back() { controller.toggle(returnTo || 'content'); }
        var entries = [
            ['filmScale', 'Общий масштаб полотна', inherited(steps([70, 85, 100, 115, 135], '%'))],
            ['logoWidth', 'Ширина логотипа', inherited(steps([25, 40, 60, 80, 100], '%'))],
            ['filmTitle', 'Логотип или название', inherited({ auto: 'Логотип при наличии', text: 'Название фильма' })],
            ['playShape', 'Форма кнопок просмотра', { inherit: 'Общая форма', radius: shapes.radius, square: shapes.square, soft: shapes.soft, pill: shapes.pill }],
            ['buttonStyle', 'Стиль кнопок', inherited(buttonStyles)],
            ['poster', 'Постер'], ['score', 'Рейтинги'], ['backdrop', 'Фоновый кадр'],
            ['tagline', 'Слоган'], ['reactions', 'Блок реакций'], ['description', 'Описание']
        ];
        Object.keys(filmScaleLabels).forEach(function (key) {
            entries.splice(2, 0, [key, filmScaleLabels[key], inherited(key === 'logoScale' ? logoSizeSteps : filmSizeSteps)]);
        });
        var items = entries.map(function (entry) {
            return { title: entry[1], onSelect: function () {
                var values = entry[2] || visibility;
                var stored = read('film_' + page.key, {}) || {};
                var preview = /^(filmScale|logoWidth)$/.test(entry[0]);
                app.Select.show({
                    title: entry[1],
                    onFocus: preview ? function (item) {
                        var key = entry[0];
                        var value = item.value === 'inherit' ? settings[key] : item.value;
                        if (key === 'logoWidth') page.body.style.setProperty('--ls-logo-width', value + '%');
                        else if (key === 'filmScale') page.body.style.setProperty('--ls-film-scale', Number(value) / 100);
                        else page.body.setAttribute('data-ls-' + key.replace(/([A-Z])/g, '-$1').toLowerCase(), value);
                    } : undefined,
                    items: Object.keys(values).map(function (value) {
                        return { title: values[value], value: value, selected: member(values, stored[entry[0]], 'inherit') === value };
                    }),
                    onBack: function () { if (preview) decorateFull(page); back(); },
                    onSelect: function (item) {
                        saveFilm(page.key, entry[0], item.value);
                        back();
                        showEditor(page, returnTo);
                        notice('Оформление карточки сохранено');
                    }
                });
            } };
        });
        ['filmShade', 'filmGradient'].reverse().forEach(function (key) {
            var title = key === 'filmShade' ? 'Затемнение всего кадра' : 'Градиент под информацией';
            items.unshift({ title: title, onSelect: function () {
                back();
                var stored = read('film_' + page.key, {}) || {};
                var initial = filmValue(stored, key);
                var other = filmValue(stored, key === 'filmShade' ? 'filmGradient' : 'filmShade');
                slider(title, 0, 100, 5, initial, function (value) {
                    applyFilmShade(page, key === 'filmShade' ? value : other, key === 'filmGradient' ? value : other);
                }, function (value) { saveFilm(page.key, key, String(value)); });
            } });
        });
        items.unshift({ title: 'Расположение блоков на полотне', onSelect: function () {
            back();
            editCanvas(page, function () { showEditor(page, returnTo); });
        } });
        items.push({ title: 'Иконки и подписи этого фильма', onSelect: function () { back(); editActions(page); } });
        items.push({ title: 'Иконки и подписи всех фильмов', onSelect: function () { back(); editActions(page, null, true); } });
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
            write('film_actions_' + page.key, {});
            decorateFull(page);
            back();
            notice('Восстановлены общие настройки карточки');
        } });
        app.Select.show({ title: 'Оформление карточки', items: items, onBack: back });
    }

    function fullEvent(event) {
        if (event.type === 'complite' || event.type === 'complete') {
            var body = node(event.body);
            var movie = (event.data && (event.data.movie || event.data.card)) || (event.object && event.object.card);
            if (!body || !movie) return;
            var older = body.querySelector('[data-ls-layout]');
            if (older && older !== body) older.removeAttribute('data-ls-layout');
            var key = mediaKey(movie, event.object);
            var prior = body.lampaStudioPage || (older && older.lampaStudioPage);
            fullPage = prior && prior.key === key ? prior : { key: key };
            fullPage.body = body;
            fullPage.movie = movie;
            cacheFrameDetails(movie, event.object && event.object.card);
            var nativeArt = body.querySelector('img.full-start__background, img.full-start-new__background');
            if (nativeArt) {
                var saveNativeFrame = function () {
                    var url = nativeBackdrop(body, movie);
                    if (url && nativeArt.naturalWidth > nativeArt.naturalHeight) {
                        rememberFrame(movie, url, event.object && event.object.card);
                    }
                };
                if (nativeArt.complete) saveNativeFrame();
                else nativeArt.addEventListener('load', saveNativeFrame);
            }
            body.lampaStudioPage = fullPage;
            decorateFull(fullPage);
            var component = event.link;
            if (fullPage.hero && component && Number.isFinite(component.view) && Array.isArray(component.rows) &&
                    Array.isArray(component.items) && typeof component.emit === 'function') {
                var hero = fullPage.hero;
                hero.loadRows = function () {
                    if (component.destroyed || component.items.length >= component.rows.length) return;
                    hero.loadRows = null;
                    component.view = Math.max(component.view, component.rows.length);
                    component.emit('scroll', 1);
                };
            }
            var active = activeActivity();
            var activeBody = active && /^(full|full_new)$/.test(active.component) && activityElement(active);
            if (activeBody && (activeBody === body || activeBody.contains(body) || body.contains(activeBody))) updateFixedFilm(fullPage);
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
        var icons = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        icons.setAttribute('aria-hidden', 'true');
        icons.setAttribute('width', '0');
        icons.setAttribute('height', '0');
        icons.style.position = 'absolute';
        icons.innerHTML = '<defs><filter id="ls-icon-accent"><feFlood class="ls-icon-ink"/><feComposite in2="SourceAlpha" operator="in"/></filter></defs>';
        document.body.appendChild(icons);
        registerSettings();
        rememberSettings();
        app.Listener.follow('activity', safe(function (event) {
            if (event.type === 'start') syncActivity();
            if (event.type === 'destroy') window.setTimeout(safe(syncActivity), 0);
        }));
        app.Listener.follow('full', safe(fullEvent));
        document.addEventListener('load', function (event) {
            if (home && event.target.tagName === 'IMG' && home.contains(event.target) &&
                (!banner || !banner.box.contains(event.target))) scheduleBanner();
        }, true);
        window.addEventListener('keydown', carouselNavigation, true);
        function animateCard(event) {
            var target = node(event.target);
            var tile = target && target.closest && target.closest('.card, .card-parser, .card-episode');
            if (!settings.enabled || settings.activationMotion === 'none' || !tile) return;
            tile.classList.remove('ls-card-activated');
            void tile.offsetWidth;
            tile.classList.add('ls-card-activated');
        }
        document.addEventListener('click', animateCard, true);
        document.addEventListener('hover:enter', animateCard, true);
        document.addEventListener('hover:focus', focusBanner, true);
        document.addEventListener('hover:focus', focusTabArtwork, true);
        document.addEventListener('mouseover', focusTabArtwork, true);
        document.addEventListener('mouseover', focusBanner, true);
        document.addEventListener('focusin', focusBanner, true);
        if (window.jQuery) window.jQuery(document).on('hover:focus.' + id, function (event) {
            focusBanner(event);
            focusTabArtwork(event);
        });
        if (window.jQuery) window.jQuery(document).on('hover:enter.' + id, animateCard);
        updateSettings();
    }

    function installStyle() {
        var style = element('style', '');
        style.id = id + '_style';
        style.textContent = [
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
            '.ls-on [data-ls-layout] .button--play.focus{box-shadow:inset 0 0 0 2px var(--ls-accent-text)}',
            '.ls-on .ls-detail-no-poster .full-start-new__left,.ls-on .ls-detail-no-poster .full-start__poster,.ls-on .ls-detail-no-poster .full--poster{display:none!important}',
            '.ls-on .ls-detail-no-poster .full-start-new__right{width:auto;flex:1;margin:0}',
            '.ls-on .ls-detail-no-score .full-start__rate,.ls-on .ls-detail-no-score .full-start-new__rate,.ls-on .ls-detail-no-backdrop .full-start__background,.ls-on .ls-detail-no-tagline .full--tagline,.ls-on .ls-detail-no-tagline .full-start-new__tagline,.ls-on .ls-detail-no-reactions .full-start-new__reactions,.ls-on .ls-detail-no-description .full-descr__text{display:none!important}',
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
            ".ls-on .ls-banner__image{z-index:0}",
            ".ls-on .ls-banner::before,.ls-on .ls-banner::after{z-index:1}",
            ".ls-on .ls-banner__poster,.ls-on .ls-banner__copy{z-index:2}",
            ".ls-on[data-ls-focus=\"shine\"] .card.focus .card__view::after,.ls-on[data-ls-focus=\"shine\"] .card:hover .card__view::after,.ls-on[data-ls-focus=\"shine\"] .card.hover .card__view::after{filter:brightness(calc(1 + var(--ls-focus-tint)))}",
            ".ls-on[data-ls-icon-pack=\"badge\"] .full-start__button{column-gap:.7em}",
            ".ls-home-art{display:none}",
            ".ls-on .ls-home-art.ls-loaded{position:absolute;z-index:-1;top:0;left:0;width:100%;height:100%;object-fit:cover;display:block;opacity:calc(1 - var(--ls-home-shade));pointer-events:none}",
            ".ls-on .ls-banner__copy{color:#fff}",
            ".ls-on .ls-banner{background:linear-gradient(115deg,var(--ls-surface),var(--ls-bg) 74%)}",
            ".ls-on .ls-banner::before{background:#05070b}",
            ".ls-on .settings__content,.ls-on .selectbox__content,.ls-on[data-ls-panel=\"solid\"] .wrap__left .menu,.ls-on[data-ls-panel=\"floating\"] .wrap__left .menu{background-color:var(--ls-panel-fill,var(--ls-surface))}",
            ".ls-on .full-start__button.selector:not(.focus):not(.hover),.ls-on .simple-button.selector:not(.focus):not(.hover){background-color:var(--ls-panel-fill,var(--ls-btn-fill))}",
            ".ls-on[data-ls-button-style=\"solid\"] .simple-button.selector:not(.focus):not(.hover),.ls-on [data-ls-film-buttons=\"solid\"] .full-start__button.selector:not(.focus):not(.hover){background:var(--ls-accent-fill,var(--ls-accent))}",
            ".ls-on [data-ls-film-buttons=\"outline\"] .full-start__button.selector:not(.focus):not(.hover){border:1px solid var(--ls-accent)}",
            ".ls-on [data-ls-film-buttons=\"minimal\"] .full-start__button.selector:not(.focus):not(.hover){background:transparent}",
            ".ls-on body{font-family:var(--ls-font,inherit)}",
            ".ls-on body button,.ls-on body input{font-family:var(--ls-font,inherit)}",
            ".ls-action-icon,.ls-action-label{display:none}",
            ".ls-on .ls-action-icon:not(:empty){display:inline-flex;width:1.35em;height:1.35em;flex:none;align-items:center}",
            ".ls-on .ls-action-icon svg{width:100%;height:100%;display:block}",
            ".ls-on .ls-action-label:not(:empty){display:inline-block;line-height:1.15;overflow-wrap:anywhere}",
            ".ls-on .ls-action-original-icon,.ls-on .ls-action-original-label{display:none!important}",
            ".ls-on .menu__item .ls-action-icon{margin-right:.72em}",
            ".ls-on .ls-film-action.selector{gap:.47em;min-height:2.55em;align-items:center;justify-content:center}",
            ".ls-on .ls-film-action.selector.focus,.ls-on .ls-film-action.selector.hover{box-shadow:inset 0 0 0 1px var(--ls-accent)!important}",
            ".ls-on .ls-film-action.selector.ls-action-has-label{width:auto;min-width:2.6em;max-width:100%}",
            ".ls-on[data-ls-action-icons=\"icon\"] .ls-film-action.ls-action-has-label{min-width:2.6em}",
            ".ls-on [data-ls-film-align=\"center\"] .full-start-new__right,.ls-on [data-ls-film-align=\"center\"] .full-start__right{margin:0 auto;align-items:center;text-align:center}",
            ".ls-on [data-ls-film-align=\"right\"] .full-start-new__right,.ls-on [data-ls-film-align=\"right\"] .full-start__right{order:2;margin-left:auto;align-items:flex-end;text-align:right}",
            ".ls-on [data-ls-film-align=\"center\"] .full-start-new__left,.ls-on [data-ls-film-align=\"center\"] .full-start__left{position:absolute;right:0;bottom:0;max-width:10vw;min-width:0}",
            ".ls-on [data-ls-film-align=\"right\"] .full-start-new__left,.ls-on [data-ls-film-align=\"right\"] .full-start__left{order:0;padding:0 1em 0 0;margin:0 auto 0 0}",
            ".ls-on [data-ls-film-align=\"center\"] .full-start-new__buttons,.ls-on [data-ls-film-align=\"center\"] .full-start__buttons{justify-content:center}",
            ".ls-on [data-ls-film-align=\"right\"] .full-start-new__buttons,.ls-on [data-ls-film-align=\"right\"] .full-start__buttons{justify-content:flex-end}",
            ".ls-on [data-ls-film-vertical=\"top\"] .full-start-new,.ls-on [data-ls-film-vertical=\"top\"] .full-start{justify-content:flex-start}",
            ".ls-on [data-ls-film-vertical=\"middle\"] .full-start-new,.ls-on [data-ls-film-vertical=\"middle\"] .full-start{justify-content:center}",
            ".ls-on [data-ls-logo-align=\"left\"] .ls-film-logo,.ls-on [data-ls-logo-align=\"left\"] .full-start-new__title,.ls-on [data-ls-logo-align=\"left\"] .full-start__title{align-self:flex-start;text-align:left}",
            ".ls-on [data-ls-logo-align=\"center\"] .ls-film-logo,.ls-on [data-ls-logo-align=\"center\"] .full-start-new__title,.ls-on [data-ls-logo-align=\"center\"] .full-start__title{align-self:center;text-align:center}",
            ".ls-on [data-ls-logo-align=\"right\"] .ls-film-logo,.ls-on [data-ls-logo-align=\"right\"] .full-start-new__title,.ls-on [data-ls-logo-align=\"right\"] .full-start__title{align-self:flex-end;text-align:right}",
            ".ls-on .card .card__view,.ls-on .full-episode__img,.ls-on .explorer__files-file{transition:transform var(--ls-speed) ease,box-shadow var(--ls-speed) ease}",
            ".ls-on .card.focus .card__view::after,.ls-on .card.hover .card__view::after,.ls-on .card:hover .card__view::after,",
            ".ls-on .card-parser.focus .card-parser__view::after,.ls-on .card-parser.focus::after,",
            ".ls-on .card-episode.focus .full-episode::after,.ls-on .full-episode.focus::after,",
            ".ls-on .full-review-add.focus::after,.ls-on .explorer__files-file.focus::after,.ls-on .card-more.focus .card-more__box::after,.ls-on .season-info.focus::after,.ls-on .season-info.hover::after,.ls-on .extensions__item.focus::after,.ls-on .torrent-item.focus::after,",
            ".ls-on .explorer-card__head-img.focus::after,.ls-on .explorer-card.focus::after,.ls-on .explorer-card.focus .explorer-card__img::after{box-sizing:border-box;border:var(--ls-focus-width) solid var(--ls-accent)!important;top:0;bottom:0;left:0;right:0;border-radius:var(--ls-radius);z-index:4;pointer-events:none}",
            ".ls-on .full-start__poster.focus,.ls-on .full-start-new__poster.focus,.ls-on .full-start__poster:hover{box-shadow:0 0 0 var(--ls-focus-width) var(--ls-accent)!important}",
            ".ls-on[data-ls-focus=\"none\"] .card.focus .card__view::after,.ls-on[data-ls-focus=\"none\"] .card.hover .card__view::after,.ls-on[data-ls-focus=\"none\"] .card:hover .card__view::after,.ls-on[data-ls-focus=\"none\"] .card-episode.focus .full-episode::after,.ls-on[data-ls-focus=\"none\"] .full-episode.focus::after{display:none}",
            ".ls-on[data-ls-focus-move=\"still\"] .card.focus>.card__view,.ls-on[data-ls-focus-move=\"still\"] .card.hover>.card__view,.ls-on[data-ls-focus-move=\"still\"] .card:hover>.card__view{transform:none}",
            ".ls-on[data-ls-focus-move=\"zoom\"] .card.focus>.card__view,.ls-on[data-ls-focus-move=\"zoom\"] .card.hover>.card__view,.ls-on[data-ls-focus-move=\"zoom\"] .card:hover>.card__view{transform:scale(var(--ls-move-scale))}",
            ".ls-on[data-ls-focus-move=\"lift\"] .card.focus>.card__view,.ls-on[data-ls-focus-move=\"lift\"] .card.hover>.card__view,.ls-on[data-ls-focus-move=\"lift\"] .card:hover>.card__view{transform:translateY(var(--ls-move-rise))}",
            ".ls-on[data-ls-focus-move=\"tilt\"] .card.focus>.card__view,.ls-on[data-ls-focus-move=\"tilt\"] .card.hover>.card__view,.ls-on[data-ls-focus-move=\"tilt\"] .card:hover>.card__view{transform:rotate(var(--ls-move-tilt))}",
            ".ls-on[data-ls-focus-move=\"float\"] .card.focus>.card__view,.ls-on[data-ls-focus-move=\"float\"] .card.hover>.card__view,.ls-on[data-ls-focus-move=\"float\"] .card:hover>.card__view{transform:translateY(var(--ls-move-rise)) scale(var(--ls-move-scale))}",
            ".ls-on[data-ls-focus-move=\"shrink\"] .card.focus>.card__view,.ls-on[data-ls-focus-move=\"shrink\"] .card.hover>.card__view,.ls-on[data-ls-focus-move=\"shrink\"] .card:hover>.card__view{transform:scale(var(--ls-move-shrink))}",
            ".ls-on[data-ls-pulse-load=\"off\"][data-ls-focus=\"pulse\"] .card .card__view::after{animation:none}",
            ".ls-on[data-ls-pulse-load=\"once\"][data-ls-focus=\"pulse\"] .card .card__view::after{animation-iteration-count:1}",
            ".ls-on[data-ls-loader=\"static\"] .activity__loader::before{animation:none}",
            ".ls-adjust{position:fixed;top:0;right:0;bottom:0;left:0;z-index:100000;display:flex;align-items:flex-start;justify-content:center;padding:1.3em;box-sizing:border-box;background:rgba(0,0,0,.2)}",
            ".ls-adjust__panel{width:30em;max-width:90vw;background:var(--ls-surface,#262937);color:#fff;border:1px solid var(--ls-accent);padding:1em;border-radius:12px;box-shadow:0 10px 24px rgba(0,0,0,.34)}",
            ".ls-adjust__title{font-weight:650;margin-bottom:.6em}",
            ".ls-adjust input{width:84%;vertical-align:middle;accent-color:var(--ls-accent)}",
            ".ls-adjust__value{margin-left:.5em}",
            ".ls-adjust__actions{display:flex;justify-content:flex-end;gap:.45em;margin-top:.7em}",
            ".ls-adjust button{color:#fff;border:1px solid var(--ls-accent);background:var(--ls-surface);border-radius:8px;padding:.35em .65em}",
            "/* Native page keeps its flow and scroll area. */",
            ".ls-film-art,.ls-film-gradient,.ls-film-logo,.ls-film-summary{display:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new,.ls-on [data-ls-layout=\"cinematic\"] .full-start{position:relative;background:transparent;overflow:visible}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__body,.ls-on [data-ls-layout=\"cinematic\"] .full-start__body{position:relative;z-index:2}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-art.ls-loaded,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-gradient{display:block;position:absolute;top:0;left:0;right:0;bottom:0;pointer-events:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-art.ls-loaded{z-index:0;background-size:cover;background-position:center 25%;background-repeat:no-repeat}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-gradient{z-index:1;background:linear-gradient(90deg,rgba(0,0,0,var(--ls-film-gradient-mid)) 0%,rgba(0,0,0,var(--ls-film-shade)) 55%,transparent 100%)}",
            ".ls-on [data-ls-film-align=\"right\"] .ls-film-gradient{background:linear-gradient(270deg,rgba(0,0,0,var(--ls-film-gradient-mid)) 0%,rgba(0,0,0,var(--ls-film-shade)) 55%,transparent 100%)}",
            ".ls-on [data-ls-film-align=\"center\"] .ls-film-gradient{background:linear-gradient(0deg,rgba(0,0,0,var(--ls-film-gradient-mid)),rgba(0,0,0,var(--ls-film-shade)))}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__right,.ls-on [data-ls-layout=\"cinematic\"] .full-start__right{min-width:0;max-width:100%;overflow:visible}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__buttons,.ls-on [data-ls-layout=\"cinematic\"] .full-start__buttons{display:flex;flex-wrap:wrap;max-width:100%;padding-bottom:.35em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__buttons .full-start__button,.ls-on [data-ls-layout=\"cinematic\"] .full-start__buttons .full-start__button{margin-bottom:.4em}",
            ".ls-on [data-ls-film-align=\"center\"] .full-start-new__right,.ls-on [data-ls-film-align=\"center\"] .full-start__right{text-align:center}",
            ".ls-on [data-ls-film-align=\"right\"] .full-start-new__right,.ls-on [data-ls-film-align=\"right\"] .full-start__right{text-align:right}",
            ".ls-on [data-ls-film-align=\"center\"] .full-start-new__buttons,.ls-on [data-ls-film-align=\"center\"] .full-start__buttons{justify-content:center}",
            ".ls-on [data-ls-film-align=\"right\"] .full-start-new__buttons,.ls-on [data-ls-film-align=\"right\"] .full-start__buttons{justify-content:flex-end}",
            ".ls-on [data-ls-film-vertical=\"top\"] .full-start-new__body,.ls-on [data-ls-film-vertical=\"top\"] .full-start__body{align-items:flex-start}",
            ".ls-on [data-ls-film-vertical=\"middle\"] .full-start-new__body,.ls-on [data-ls-film-vertical=\"middle\"] .full-start__body{align-items:center}",
            ".ls-on [data-ls-film-vertical=\"bottom\"] .full-start-new__body,.ls-on [data-ls-film-vertical=\"bottom\"] .full-start__body{align-items:flex-end}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-logo.ls-loaded{display:block;width:auto;max-width:var(--ls-logo-width);max-height:4.7em;margin:0 0 .45em;object-fit:contain;position:relative;top:var(--ls-logo-offset)}",
            ".ls-on [data-ls-logo-align=\"center\"] .ls-film-logo{margin-left:auto;margin-right:auto}",
            ".ls-on [data-ls-logo-align=\"right\"] .ls-film-logo{margin-left:auto;margin-right:0}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-has-logo .full-start-new__title,.ls-on [data-ls-layout=\"cinematic\"] .ls-has-logo .full-start__title{display:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-summary:not(:empty){display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;max-height:2.8em;max-width:44em;overflow:hidden;font-size:1em;line-height:1.35;margin:.45em 0}",
            ".ls-on .ls-film-action .ls-action-icon:not(:empty),.ls-on .menu__item .ls-action-icon:not(:empty){display:inline-block!important;width:1.3em!important;height:1.3em!important;flex-shrink:0;vertical-align:middle}",
            ".ls-on .ls-film-action .ls-action-icon svg,.ls-on .menu__item .ls-action-icon svg{display:block!important;width:100%!important;height:100%!important}",
            ".ls-on .ls-film-action.ls-action-has-label .ls-action-label:not(:empty){display:inline-block!important;margin-left:.35em}",
            ".ls-on .ls-film-action .ls-action-original-icon{display:none!important}",
            ".ls-on .ls-film-action.selector{min-height:2.4em}",
            ".ls-on .wrap__left .menu,.ls-on .wrap__left .menu__list{background:transparent!important;box-shadow:none!important;border-color:transparent!important}",
            ".ls-on .head,.ls-on .head__body{background:transparent!important;box-shadow:none!important}",
            ".ls-on .ls-banner{border:0;background:none;min-height:6em}",
            ".ls-on .ls-banner:not(.ls-banner-has-art){height:auto}",
            ".ls-on .ls-banner:not(.ls-banner-has-art) .ls-banner__copy{padding-top:.75em;padding-bottom:.75em}",
            ".ls-on .ls-banner::before,.ls-on .ls-banner::after{display:none}",
            ".ls-on .ls-banner.ls-banner-has-art::after{display:block;content:\"\";position:absolute;top:0;left:0;right:0;bottom:0;z-index:2;background:linear-gradient(90deg,rgba(0,0,0,.76),rgba(0,0,0,.18) 68%,transparent)}",
            ".ls-on .ls-banner__image.ls-loaded,.ls-on .ls-banner__poster.ls-loaded{display:block;opacity:1;background-repeat:no-repeat;background-position:center;background-size:cover}",
            ".ls-on .ls-banner__image{z-index:1}",
            ".ls-on .ls-banner__poster{width:24%;background-size:contain!important;box-shadow:none;z-index:3}",
            ".ls-on .ls-banner__copy{z-index:4}",
            ".ls-on[data-ls-banner-art=\"poster\"] .ls-banner__image{background-size:contain;background-position:85% center}",
            ".ls-on[data-ls-banner-fit=\"contain\"] .ls-banner__image{background-size:contain;background-position:right center}",
            ".ls-on[data-ls-banner-position=\"top\"] .ls-banner__image{background-position:center top}",
            ".ls-on[data-ls-banner-position=\"bottom\"] .ls-banner__image{background-position:center bottom}",
            ".ls-on .ls-home-art.ls-loaded{z-index:0;background-size:cover;background-position:center;background-repeat:no-repeat}",
            ".ls-on .ls-home-art.ls-home-color{display:block;position:absolute;top:0;left:0;right:0;bottom:0;z-index:0;pointer-events:none;background:linear-gradient(125deg,var(--ls-surface),var(--ls-bg) 80%)}",
            ".ls-on .ls-home-art ~ .activity__body{position:relative;z-index:1}",
            ".ls-on .register.focus::after,.ls-on .register.hover::after,.ls-on .register:focus::after{box-sizing:border-box;top:0;right:0;bottom:0;left:0;z-index:1;border:var(--ls-focus-width,2px) solid var(--ls-accent,#9d8aff)!important;pointer-events:none}",
            ".ls-on[data-ls-focus=\"none\"] .register.focus::after,.ls-on[data-ls-focus=\"none\"] .register.hover::after{display:none}",
            ".ls-adjust.ls-adjust--inline{position:static;display:block;padding:.45em 0 0;background:none}",
            ".ls-adjust--inline .ls-adjust__panel{width:auto;max-width:none;padding:.55em;border:0;box-shadow:none;background:rgba(12,14,20,.8)}",
            ".ls-adjust--inline .ls-adjust__title{font-size:.92em}",
            "@media(max-height:600px){.ls-on [data-ls-layout=\"cinematic\"] .ls-film-logo.ls-loaded{max-height:3.3em}.ls-on [data-ls-layout=\"cinematic\"] .ls-film-summary:not(:empty){max-height:2.7em}}",
            "/* Theme surfaces and scale use the application's existing layout and navigation. */",
            ".ls-on .settings-param.focus,.ls-on .settings-folder.focus,.ls-on .selectbox-item.focus,.ls-on .selectbox-item.selected,.ls-on .wrap__left .menu__item.focus,.ls-on .full-start__button.focus,.ls-on .simple-button.focus,.ls-on .head__action.focus{background-color:var(--ls-accent,#9d8aff)!important;color:var(--ls-accent-text,#101217)!important}",
            ".ls-on .settings-param.focus .settings-param__value,.ls-on .settings-param.focus .ls-setting-value,.ls-on .selectbox-item.focus .selectbox-item__title,.ls-on .selectbox-item.selected .selectbox-item__title{color:inherit!important}",
            ".ls-on .head__action.focus svg,.ls-on .menu__item.focus .ls-action-icon svg{color:inherit}",
            ".ls-setting-value{float:right;opacity:.76;font-size:.88em;padding-left:.6em}",
            ".ls-on .settings__content,.ls-on .selectbox__content,.ls-on .wrap__left .menu,.ls-on .head__body,.ls-on .activity__body{font-size:calc(100% * var(--ls-ui-scale))}",
            ".ls-on .head__body{font-size:var(--ls-header-size,100%)}",
            ".ls-on .card__title,.ls-on .card__age,.ls-on .register__name,.ls-on .settings-param__name,.ls-on .settings-folder__name,.ls-on .selectbox-item__title,.ls-on .ls-banner__text{letter-spacing:-.012em}",
            ".ls-on .card__title{font-size:calc(.94em * var(--ls-text-scale));line-height:1.15;-webkit-line-clamp:2;max-height:2.3em;overflow:hidden}",
            ".ls-on .register__name{font-size:calc(.97em * var(--ls-text-scale));line-height:1.12}",
            ".ls-on .settings-param__name,.ls-on .selectbox-item__title,.ls-on .menu__text{font-size:calc(1em * var(--ls-text-scale))}",
            ".ls-on .ls-banner__text,.ls-on .full-descr__text{font-size:calc(1em * var(--ls-text-scale))}",
            ".ls-on .ls-header-hidden{display:none!important}",
            ".ls-header-icon{display:none}",
            ".ls-on .ls-header-replaced>svg,.ls-on .ls-header-replaced>img{display:none!important}",
            ".ls-on .ls-header-replaced .ls-header-icon{display:inline-flex!important;width:1em;height:1em}",
            ".ls-on .ls-header-icon svg{width:100%;height:100%}",
            "/* Keep a consistent slot while art decodes; the image and the tint are separate layers. */",
            ".ls-on .ls-banner,.ls-on .ls-banner:not(.ls-banner-has-art){height:var(--ls-banner-height,13em);min-height:8em;background:linear-gradient(115deg,var(--ls-surface,#212534),var(--ls-bg,#12141c))}",
            ".ls-on .ls-banner__image.ls-loaded,.ls-on .ls-banner__poster.ls-loaded{opacity:var(--ls-banner-opacity,1);transition:none}",
            ".ls-on .ls-banner__image{width:100%;z-index:1}",
            ".ls-on .ls-banner__poster{width:24%;background-size:contain!important;z-index:3}",
            ".ls-on .ls-banner-frame-pref .ls-banner__image.ls-loaded + .ls-banner__poster{display:none!important}",
            ".ls-on .ls-banner.ls-banner-has-art::after{opacity:var(--ls-banner-tint,.35);background:linear-gradient(90deg,#03050b 0%,rgba(3,5,11,.75) 47%,rgba(3,5,11,.35) 100%)}",
            ".ls-on .ls-banner__title{font-size:calc(1.75em * var(--ls-text-scale));line-height:1.15}",
            ".ls-banner__controls{display:none}",
            ".ls-banner-carousel .ls-banner__controls{display:flex;margin-top:.55em}",
            ".ls-banner__control{border:0;border-radius:var(--ls-control,8px);color:var(--ls-accent-text,#101217);background:var(--ls-accent,#9d8aff);padding:.33em .72em;margin-right:.45em;pointer-events:auto!important}",
            "/* Keep the Studio backdrop in the native canvas plane across the screen. */",
            ".ls-on .ls-home-art.ls-loaded,.ls-on .ls-home-art.ls-home-color{position:fixed;top:0;right:0;bottom:0;left:0;width:100%;height:100%;z-index:0;pointer-events:none;background-position:center;background-size:cover;background-repeat:no-repeat;opacity:1}",
            ".ls-on .ls-home-art.ls-loaded::after{content:\"\";position:absolute;top:0;right:0;bottom:0;left:0;background:#04060b;opacity:var(--ls-home-shade,.35)}",
            ".ls-on.ls-ambient-active .background{visibility:hidden!important}",
            "/* One film image only. Keep the native detail rows and their scrolling. */",
            ".ls-on [data-ls-layout].ls-film-single-art img.full-start__background,.ls-on [data-ls-layout].ls-film-single-art img.full-start-new__background{display:none!important}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-art.ls-loaded{opacity:1}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-art.ls-loaded::after{content:\"\";position:absolute;top:0;right:0;bottom:0;left:0;background:#03050a;opacity:var(--ls-film-shade,.22)}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-gradient{background:linear-gradient(20deg,rgba(0,0,0,var(--ls-film-gradient,.82)) 0%,rgba(0,0,0,var(--ls-film-gradient-mid,.38)) 39%,transparent 78%)}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__body,.ls-on [data-ls-layout=\"cinematic\"] .full-start__body{display:flex;align-items:flex-end;justify-content:flex-start;min-height:calc(100vh - 9em);height:auto;padding:0 0 .45em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__right,.ls-on [data-ls-layout=\"cinematic\"] .full-start__right{order:0;flex:0 1 74%;width:74%;max-width:74%;margin:0;text-align:left;background:none;font-size:calc(100% * var(--ls-film-scale,1));padding:0 .4em .4em 0;box-sizing:border-box}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__left,.ls-on [data-ls-layout=\"cinematic\"] .full-start__left{order:1;margin-left:auto;width:15%;max-width:11em;margin-right:0}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-logo.ls-loaded{margin-left:0;margin-right:auto;object-position:left bottom;max-height:4.7em;position:static}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__head,.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__details{font-size:calc(.95em * var(--ls-text-scale));line-height:1.2}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__title,.ls-on [data-ls-layout=\"cinematic\"] .full-start__title{font-size:calc(2.4em * var(--ls-text-scale));line-height:1.08;max-height:2.16em;overflow:hidden}",
            "@media(max-height:600px){.ls-on [data-ls-layout=\"cinematic\"] .ls-film-logo.ls-loaded{max-height:3.3em}.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__body,.ls-on [data-ls-layout=\"cinematic\"] .full-start__body{min-height:calc(100vh - 7em)}}",
            "@media(max-width:680px){.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__right,.ls-on [data-ls-layout=\"cinematic\"] .full-start__right{width:100%;max-width:100%;flex-basis:100%}.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__left,.ls-on [data-ls-layout=\"cinematic\"] .full-start__left{display:none}}",
            "/* The effect covers the complete tile, while metadata badges draw above it. */",
            ".ls-on .card.focus .card__view::after,.ls-on .card.hover .card__view::after,.ls-on .card:hover .card__view::after{z-index:1!important}",
            ".ls-on .card .card__age,.ls-on .card .card__vote,.ls-on .card .card__marker,.ls-on .card .card__mark,.ls-on .card .card__type,.ls-on .card .card__quality,.ls-on .card .card__icons{z-index:5!important}",
            ".ls-on .register.focus::after,.ls-on .register.hover::after{top:-3px;left:-3px;bottom:-3px;right:-3px}",
            ".ls-on[data-ls-focus=\"glow\"] .register.focus,.ls-on[data-ls-focus=\"glow\"] .register.hover,.ls-on[data-ls-focus=\"pulse\"] .register.focus{box-shadow:0 0 var(--ls-focus-glow,9px) var(--ls-accent,#9d8aff)}",
            "/* Viewport-plane art remains independent of the menu and the scrolling film. */",
            ".ls-film-plane{display:none}",
            ".ls-on .ls-film-plane.ls-loaded,.ls-on .ls-home-art.ls-loaded,.ls-on .ls-home-art.ls-home-color{display:block;position:fixed;top:0;right:0;bottom:0;left:0;width:100%;height:100%;z-index:2;pointer-events:none;background-position:center;background-size:cover;background-repeat:no-repeat;opacity:1}",
            ".ls-on .ls-film-plane.ls-loaded::after{content:\"\";position:absolute;top:0;right:0;bottom:0;left:0;background:#03050a;opacity:var(--ls-film-shade,.22)}",
            ".ls-on.ls-fixed-film-ready .background,.ls-on.ls-fixed-film-ready [data-ls-layout] img.full-start__background,.ls-on.ls-fixed-film-ready [data-ls-layout] img.full-start-new__background{visibility:hidden!important}",
            ".ls-on.ls-fixed-film-ready .head,.ls-on.ls-fixed-film-ready .head__body,.ls-on.ls-fixed-film-ready .wrap__content,.ls-on.ls-ambient-active .wrap__content{background:transparent!important}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges{position:absolute;z-index:4;right:1.75em;top:.7em;max-width:38%;text-align:right;font-size:calc(100% * var(--ls-film-badge-scale,1))}",
            ".ls-on [data-ls-layout=\"cinematic\"][data-ls-film-corner=\"bottom\"] .ls-film-badges{top:auto;bottom:1.15em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start-new__rate-line,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start__rate-line{justify-content:flex-end;margin:0 0 .35em;flex-wrap:wrap}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start-new__reactions,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start__reactions{justify-content:flex-end;margin:0;flex-wrap:wrap}",
            ".ls-on:not(.ls-film-disabled) [data-ls-layout=\"cinematic\"] .ls-film-logo.ls-loaded{max-height:calc(5.5em * var(--ls-film-logo-scale,1));object-fit:contain}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__title,.ls-on [data-ls-layout=\"cinematic\"] .full-start__title{font-weight:750}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full--tagline,.ls-on [data-ls-layout=\"cinematic\"] .full-start-new__tagline{font-size:calc(1.05em * var(--ls-film-tagline-scale,1));margin:.2em 0;line-height:1.21;font-weight:450}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-summary{font-size:calc(.94em * var(--ls-film-summary-scale,1));margin:.25em 0;line-height:1.23;font-weight:400}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new__buttons,.ls-on [data-ls-layout=\"cinematic\"] .full-start__buttons{font-size:calc(100% * var(--ls-film-button-scale,1))}",
            ".ls-on [data-ls-film-corner=\"bottom\"] .full-start-new__right{max-width:64%}",
            ".ls-on [data-ls-layout=\"cinematic\"][data-ls-film-corner=\"bottom\"] .full-start-new__left,.ls-on [data-ls-layout=\"cinematic\"][data-ls-film-corner=\"bottom\"] .full-start__left{visibility:hidden}",
            ".ls-on .ls-banner{isolation:isolate}",
            ".ls-on .ls-banner-carousel{cursor:pointer}",
            ".ls-on .ls-banner-focused{box-shadow:0 0 0 2px var(--ls-accent,#9d8aff)}",
            ".ls-on .ls-banner-outgoing{position:absolute;top:0;right:0;bottom:0;left:0;background-repeat:inherit;background-size:inherit;background-position:inherit;pointer-events:none;animation:ls-banner-out 380ms ease-out both}",
            ".ls-on .ls-banner-changing{animation:ls-banner-in 300ms ease-out both}",
            ".ls-on .ls-banner__image.ls-banner-enter{animation:ls-banner-image-in 320ms ease-out both}",
            "@keyframes ls-banner-image-in{from{opacity:0}to{opacity:var(--ls-banner-opacity,1)}}",
            ".ls-on[data-ls-carousel-motion=\"slide\"] .ls-banner-changing{animation:ls-banner-slide 340ms ease-out both}",
            "@keyframes ls-banner-out{to{opacity:0}}",
            "@keyframes ls-banner-in{from{opacity:.52}to{opacity:1}}",
            "@keyframes ls-banner-slide{from{opacity:.55;transform:translateX(12px)}to{opacity:1;transform:translateX(0)}}",
            "@media(prefers-reduced-motion:reduce){.ls-on .ls-banner-outgoing,.ls-on .ls-banner-changing,.ls-on .ls-banner__image.ls-banner-enter{animation:none!important}}",
            ".ls-on .ls-banner__image.ls-loaded{opacity:var(--ls-banner-opacity,1)}",
            ".ls-on .ls-banner__title{font-weight:750;margin:0}",
            ".ls-on .ls-banner__meta{margin:.27em 0;font-weight:500;line-height:1.15}",
            ".ls-on .ls-banner__text{line-height:1.21;font-weight:400}",
            ".ls-on .card__title{margin-top:.22em;line-height:1.12;font-weight:700}",
            ".ls-on .card__age{margin-top:.12em;line-height:1.12;font-weight:400}",
            ".ls-on[data-ls-posters=\"overlay\"] .card:not(.card--collection):not(.card--promo)>.card__view::before{background:linear-gradient(0deg,rgba(8,10,16,.72),rgba(8,10,16,.29) 24%,transparent 53%);border-radius:var(--ls-radius,12px);box-shadow:none}",
            ".ls-on[data-ls-posters=\"overlay\"] .card:not(.card--collection):not(.card--promo)>.card__title{margin:0;line-height:1.1;font-weight:750}",
            ".ls-on .ls-head-zones .head__body{position:relative}",
            ".ls-on .ls-head-zones .head__actions{display:block!important;position:absolute;top:0;bottom:0;left:0;right:0;margin:0;pointer-events:none}",
            ".ls-on .ls-head-zone{display:flex;position:absolute;align-items:center;top:0;bottom:0;pointer-events:none}",
            ".ls-on .ls-head-zone>.head__action{pointer-events:auto}",
            ".ls-on .ls-head-zone-left{left:10em}",
            ".ls-on .ls-head-zone-center{left:50%;transform:translateX(-50%)}",
            ".ls-on .ls-head-zone-right{right:var(--ls-head-right,11.5em);justify-content:flex-end}",
            ".ls-on .ls-head-zones [data-ls-head-position]{position:absolute;z-index:3;top:50%;margin:0;transform:translateY(-50%)}",
            ".ls-on .ls-head-zones [data-ls-head-position=\"left\"]{left:1.2em;right:auto}",
            ".ls-on .ls-head-zones [data-ls-head-position=\"center\"]{left:50%;right:auto;transform:translate(-50%,-50%)}",
            ".ls-on .ls-head-zones [data-ls-head-position=\"right\"]{right:1.2em;left:auto}",
            "@media(max-width:780px){.ls-on .ls-head-zone-left{left:6em}.ls-on .ls-head-zone-right{right:var(--ls-head-right,7em)}.ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges{right:.75em;max-width:44%}}",
            ".ls-on.ls-fixed-film-ready [data-ls-layout] .ls-film-gradient{display:none}",
            ".ls-on .ls-film-plane.ls-loaded::before{content:\"\";position:absolute;top:0;right:0;bottom:0;left:0;z-index:1;background:linear-gradient(20deg,rgba(0,0,0,var(--ls-film-gradient,.82)) 0%,rgba(0,0,0,var(--ls-film-gradient-mid,.38)) 39%,transparent 78%)}",
            ".ls-on [data-ls-layout=\"cinematic\"][data-ls-film-corner=\"bottom\"] .full-start-new__right,.ls-on [data-ls-layout=\"cinematic\"][data-ls-film-corner=\"bottom\"] .full-start__right{flex-basis:60%;width:60%;max-width:60%}",
            "/* A decoded image is placed in the layer directly, using the same image request as the film. */",
            ".ls-decoded-frame{position:absolute!important;top:0;left:0;width:100%!important;height:100%!important;max-width:none!important;max-height:none!important;margin:0!important;object-fit:cover;object-position:center;pointer-events:none;display:block!important;opacity:1;z-index:0}",
            ".ls-on .ls-banner__image{overflow:hidden}",
            ".ls-on .ls-banner__image .ls-decoded-frame{object-fit:cover}",
            ".ls-on .ls-banner__poster .ls-decoded-frame{object-fit:contain}",
            ".ls-on[data-ls-banner-position=\"top\"] .ls-banner__image .ls-decoded-frame{object-position:center top}",
            ".ls-on[data-ls-banner-position=\"bottom\"] .ls-banner__image .ls-decoded-frame{object-position:center bottom}",
            ".ls-on[data-ls-banner-fit=\"contain\"] .ls-banner__image .ls-decoded-frame{object-fit:contain;object-position:right center}",
            ".ls-on .ls-film-plane.ls-loaded::after,.ls-on .ls-home-art.ls-loaded::after{z-index:1}",
            ".ls-on .ls-film-plane.ls-loaded::before{z-index:2}",
            ".ls-on .ls-film-plane .ls-decoded-frame{object-position:center 25%}",
            "/* Keep both the details pane and the right-hand badges in normal vertical flow. */",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row{display:flex;flex-wrap:wrap;justify-content:space-between;align-content:space-between;align-items:flex-end;box-sizing:border-box;min-height:calc(100vh - 8.5em);height:auto;padding:1em .2em 1.65em;overflow:visible}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row>.full-start-new__right,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row>.full-start__right{flex:1 1 57%;width:auto;max-width:64%;min-width:0;margin-right:auto}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row>.ls-film-badges{position:relative;top:auto;right:auto;bottom:auto;left:auto;box-sizing:border-box;order:2;flex:0 1 34%;max-width:38%;min-width:13em;padding:.35em 0;align-self:flex-start;overflow:visible}",
            ".ls-on [data-ls-layout=\"cinematic\"][data-ls-film-corner=\"bottom\"] .ls-film-hero-row>.ls-film-badges{top:auto;right:auto;bottom:auto;align-self:flex-end}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row>.full-start-new__left,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row>.full-start__left{display:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start-new__rate-line,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start__rate-line,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start-new__reactions,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start__reactions{height:auto;max-height:none;min-width:0;max-width:100%;overflow:visible;flex-wrap:wrap}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-badges .full-start__status{white-space:normal;overflow-wrap:break-word}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-start-new,.ls-on [data-ls-layout=\"cinematic\"] .full-start{padding-bottom:.8em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-descr{position:relative;isolation:isolate;background:rgba(7,9,16,.68);border-radius:var(--ls-radius,12px);padding-bottom:1em}",
            "@media(max-width:680px){.ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row>.full-start-new__right,.ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row>.full-start__right{flex-basis:100%;max-width:100%}.ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row>.ls-film-badges{flex-basis:100%;max-width:100%;margin-left:auto}}",
            "/* Every positioned header element participates in its zone's flex layout. */",
            ".ls-on .ls-head-zones .ls-head-zone>[data-ls-head-position]{position:relative;top:auto;right:auto;bottom:auto;left:auto;transform:none;margin:0 .22em;flex-shrink:0;pointer-events:auto}",
            ".ls-on .ls-head-zone>.head__title{max-width:18vw;overflow:hidden;text-overflow:ellipsis}",
            ".ls-on .ls-head-zone{max-width:40vw}",
            ".ls-on .ls-head-zone-center{max-width:42vw}",
            "/* Menu skins apply independently of transparent settings panels. */",
            ".ls-on[data-ls-panel=\"native\"] .wrap__left .menu{background:transparent!important;box-shadow:none!important;border-color:transparent!important}",
            ".ls-on[data-ls-panel=\"solid\"] .wrap__left .menu{background:var(--ls-panel-fill,var(--ls-surface,#212534))!important;border:0!important;border-radius:0!important;box-shadow:none!important}",
            ".ls-on[data-ls-panel=\"floating\"] .wrap__left .menu{background:var(--ls-panel-fill,var(--ls-surface,#212534))!important;border:1px solid rgba(255,255,255,.14)!important;box-shadow:0 7px 23px rgba(0,0,0,.25)!important;border-radius:var(--ls-radius,12px)!important}",
            ".ls-on .ls-film-action>.ls-action-icon:empty,.ls-on .ls-film-action>.ls-action-label:empty{display:none!important}",
            ".ls-on .ls-film-action.ls-action-has-label>span:not(.ls-action-icon):not(.ls-action-original-label){display:inline-block!important}",
            ".ls-on:not(.ls-fixed-film-ready) [data-ls-layout=\"cinematic\"]:not(.ls-detail-no-poster) .ls-film-hero-row>.full-start-new__left{display:block;flex:0 1 11%;width:11%;max-width:7em;order:1;margin:0 .4em}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-hero-row .ls-film-badges .full-start-new__reactions>*{flex:0 1 auto;min-width:0}",
            "/* A compact native film header on its own canvas, followed by the host's scrollable sections. */",
            ".ls-film-canvas{display:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-native-row{display:none!important}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-canvas{position:relative;display:flex;flex-direction:column;justify-content:space-between;box-sizing:border-box;min-height:calc(100vh - 5.2em);padding:.8em .3em 1.65em;font-size:calc(100% * var(--ls-film-scale,1));color:var(--ls-theme-text,#f5f2fb);z-index:2}",
            ".ls-on .ls-canvas-row{display:flex;justify-content:space-between;align-items:flex-start;width:100%;min-width:0}",
            ".ls-on .ls-canvas-row-m{margin:auto 0}",
            ".ls-on .ls-canvas-row-b{align-items:flex-end}",
            ".ls-on .ls-canvas-zone{display:flex;flex-direction:column;min-width:0;width:33.333%;box-sizing:border-box;padding:.15em .42em;line-height:1.2}",
            ".ls-on .ls-canvas-zone-l{align-items:flex-start;text-align:left}",
            ".ls-on .ls-canvas-zone-c{align-items:center;text-align:center}",
            ".ls-on .ls-canvas-zone-r{align-items:flex-end;text-align:right}",
            ".ls-on .ls-canvas-tile{min-width:0;max-width:100%;margin:.15em 0;overflow-wrap:break-word}",
            ".ls-on .ls-canvas-tile:empty{display:none}",
            ".ls-on .ls-canvas-tile .full-start-new__title,.ls-on .ls-canvas-tile .full-start__title{font-size:2em;margin:0;line-height:1.05;font-weight:750}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-canvas-tile .ls-film-logo.ls-loaded{position:static;max-width:var(--ls-logo-width,80%);max-height:calc(4.5em * var(--ls-film-logo-scale,1));margin:0}",
            ".ls-on .ls-tile-year,.ls-on .ls-tile-country,.ls-on .ls-tile-runtime,.ls-on .ls-tile-genres{font-size:.92em;color:var(--ls-theme-secondary,#d7cce5)}",
            ".ls-on .ls-canvas-tile .full-start-new__buttons,.ls-on .ls-canvas-tile .full-start__buttons{display:flex;flex-wrap:wrap;justify-content:inherit;width:auto;gap:.28em;margin:.12em 0;overflow:visible}",
            ".ls-on .ls-canvas-zone-c .ls-tile-buttons,.ls-on .ls-canvas-zone-c .full-start-new__buttons,.ls-on .ls-canvas-zone-c .full-start__buttons{justify-content:center}",
            ".ls-on .ls-canvas-zone-r .ls-tile-buttons,.ls-on .ls-canvas-zone-r .full-start-new__buttons,.ls-on .ls-canvas-zone-r .full-start__buttons{justify-content:flex-end}",
            ".ls-on .ls-canvas-tile .full-start-new__rate-line,.ls-on .ls-canvas-tile .full-start__rate-line,.ls-on .ls-canvas-tile .full-start-new__reactions,.ls-on .ls-canvas-tile .full-start__reactions{display:flex;flex-wrap:wrap;justify-content:inherit;width:auto;max-width:100%;height:auto;margin:0;font-size:calc(100% * var(--ls-film-badge-scale,1));overflow:visible}",
            ".ls-on .ls-canvas-zone-r .full-start-new__rate-line,.ls-on .ls-canvas-zone-r .full-start-new__reactions,.ls-on .ls-canvas-zone-r .full-start__rate-line,.ls-on .ls-canvas-zone-r .full-start__reactions{justify-content:flex-end}",
            ".ls-on .ls-canvas-zone-c .full-start-new__rate-line,.ls-on .ls-canvas-zone-c .full-start-new__reactions,.ls-on .ls-canvas-zone-c .full-start__rate-line,.ls-on .ls-canvas-zone-c .full-start__reactions{justify-content:center}",
            ".ls-on .ls-detail-no-score .ls-tile-rating,.ls-on .ls-detail-no-score .ls-tile-age,.ls-on .ls-detail-no-score .ls-tile-status,.ls-on .ls-detail-no-reactions .ls-tile-reaction,.ls-on .ls-detail-no-tagline .ls-tile-tagline,.ls-on .ls-detail-no-description .ls-tile-summary{display:none}",
            ".ls-on [data-ls-layout=\"cinematic\"] .full-descr{background:none!important;box-shadow:none!important;border-radius:0}",
            "@media(max-width:720px){.ls-on [data-ls-layout=\"cinematic\"] .ls-film-canvas{min-height:calc(100vh - 4.1em);padding-left:0;padding-right:0}.ls-on .ls-canvas-zone{padding-left:.2em;padding-right:.2em}.ls-on .ls-canvas-tile .full-start-new__buttons,.ls-on .ls-canvas-tile .full-start__buttons{gap:.15em}}",
            "/* Palette tones are shared between the scene, controls, chrome and content metadata. */",
            ".ls-on.ls-tab-ambient .background{visibility:hidden!important}",
            ".ls-on.ls-tab-ambient .wrap__content{background:transparent!important}",
            ".ls-on .ls-film-plane.ls-loaded::after,.ls-on .ls-home-art.ls-loaded::after{background:var(--ls-scene-tint,#262035)}",
            ".ls-on .ls-film-plane.ls-loaded::before{background:linear-gradient(20deg,rgba(var(--ls-scene-rgb,38,32,53),var(--ls-film-gradient,.82)) 0%,rgba(var(--ls-scene-rgb,38,32,53),var(--ls-film-gradient-mid,.38)) 39%,transparent 78%)}",
            ".ls-on [data-ls-layout=\"cinematic\"] .ls-film-gradient{background:linear-gradient(20deg,rgba(var(--ls-scene-rgb,38,32,53),var(--ls-film-gradient,.82)) 0%,rgba(var(--ls-scene-rgb,38,32,53),var(--ls-film-gradient-mid,.38)) 39%,transparent 78%)}",
            ".ls-on .ls-banner.ls-banner-has-art::after{background:linear-gradient(90deg,var(--ls-scene-tint,#262035),transparent 90%)}",
            ".ls-on .head,.ls-on .settings__content,.ls-on .selectbox__content,.ls-on .wrap__left .menu,.ls-on .full-start-new,.ls-on .full-start,.ls-on .full-descr,.ls-on .ls-banner__copy{color:var(--ls-theme-text,#f5f2fb)}",
            ".ls-on .settings-param__descr,.ls-on .selectbox-item__subtitle,.ls-on .card__age,.ls-on .ls-banner__meta,.ls-on .full-start-new__details,.ls-on .full-start-new__head{color:var(--ls-theme-secondary,#d7cce5)}",
            ".ls-on .settings-param.focus,.ls-on .settings-folder.focus,.ls-on .selectbox-item.focus,.ls-on .selectbox-item.selected,.ls-on .wrap__left .menu__item.focus,.ls-on .full-start__button.focus,.ls-on .simple-button.focus,.ls-on .head__action.focus{background-color:var(--ls-focus-fill,#8f80b4)!important;color:var(--ls-focus-ink,#151420)!important;border-color:var(--ls-theme-edge,#b9a6f2)!important}",
            ".ls-on .full-start__rate,.ls-on .full-start__pg,.ls-on .full-start__status,.ls-on .card__vote{background:var(--ls-glass-accent,rgba(191,171,244,.22));color:var(--ls-theme-text,#f5f2fb);border-color:var(--ls-theme-edge,#b9a6f2)}",
            ".ls-on .full-start__button:not(.focus):not(.hover),.ls-on .simple-button:not(.focus):not(.hover){border-color:var(--ls-theme-edge,#b9a6f2)}",
            ".ls-on .activity--active .ls-banner__control,.ls-on .settings-param__status,.ls-on .selectbox-item.selected .selectbox-item__checkbox{accent-color:var(--ls-accent,#bfabf4)}",
            ".ls-on .full-descr__text,.ls-on [data-ls-layout=\"cinematic\"] .full-descr__text{color:var(--ls-theme-text,#f5f2fb)}",
            ".ls-canvas-hidden{display:none!important}",
            ".ls-on .ls-tile-poster .full-start-new__left,.ls-on .ls-tile-poster .full-start__left{display:block;width:6em;max-width:100%;margin:0}",
            ".ls-on .ls-detail-no-poster .ls-tile-poster{display:none}",
            ".ls-on .settings-param__status:not(.hide){border-color:var(--ls-theme-edge)}",
            ".ls-on .settings-param__status.active,.ls-on .selectbox-item.selected .selectbox-item__checkbox{background-color:var(--ls-glass-accent)}",
            ".ls-on .ls-banner-host{display:flex;flex-direction:column;min-height:0}",
            ".ls-on .ls-banner-host>.ls-banner{flex:none;min-height:0;margin-bottom:.3em;max-height:58vh;animation:ls-banner-in 240ms ease-out both}",
            ".ls-on .ls-banner-host>.scroll{height:auto!important;min-height:0;max-height:calc(100vh - min(var(--ls-banner-height,13em),58vh) - 5.2em)!important}",
            ".ls-on .ls-banner-host>.scroll>.scroll__content{padding-top:.55em}",
            ".ls-on .ls-banner__poster.ls-loaded{height:82%;width:auto;max-width:23%;width:calc(min(var(--ls-banner-height,13em),58vh) * .54);aspect-ratio:2/3;top:9%;overflow:hidden;box-sizing:border-box;border:var(--ls-poster-border) solid var(--ls-accent);border-radius:var(--ls-poster-radius);background:var(--ls-surface)}",
            ".ls-on[data-ls-banner-poster-shape=square] .ls-banner__poster,.ls-on[data-ls-banner-poster-shape=circle] .ls-banner__poster{aspect-ratio:1;width:calc(min(var(--ls-banner-height,13em),58vh) * .82);max-width:27%}",
            ".ls-on[data-ls-banner-poster-shape=circle] .ls-banner__poster{border-radius:50%}",
            ".ls-on .ls-banner__poster .ls-decoded-frame{object-fit:cover;object-position:center 35%}",
            ".ls-on .ls-banner__poster.ls-loaded~.ls-banner__copy{max-width:70%}",
            ".ls-on .ls-home-art,.ls-on .ls-film-plane{overflow:hidden}",
            ".ls-on .background .background__img{scale:1.04}",
            ".ls-on .ls-home-art:not(.ls-catalog-visible){display:none!important}",
            ".ls-on .ls-home-art.ls-loaded{z-index:1}",
            ".ls-on .ls-home-art.ls-loaded{filter:none!important;clip-path:none!important}",
            ".ls-on .ls-home-art .ls-decoded-frame,.ls-on .ls-film-plane .ls-decoded-frame{transform:scale(1.035)}",
            ".ls-on .ls-home-art.ls-loaded::after,.ls-on .ls-film-plane.ls-loaded::after{z-index:2}",
            ".ls-on .ls-film-plane.ls-loaded::before{z-index:3}",
            ".ls-on .head__body{transform:translateY(.26em)}",
            ".ls-on[data-ls-panel=solid] .wrap__left .menu,.ls-on[data-ls-panel=floating] .wrap__left .menu,.ls-on[data-ls-panel=rail] .wrap__left .menu{background:var(--ls-menu-fill)!important}",
            ".ls-on[data-ls-panel=rail] .wrap__left .menu{border-right:2px solid rgba(var(--ls-accent-rgb),var(--ls-menu-alpha))!important}",
            ".ls-on[data-ls-panel=soft] .wrap__left .menu{background:linear-gradient(90deg,var(--ls-menu-fill) 45%,transparent)!important}",
            ".ls-on [data-ls-layout=cinematic] .ls-film-canvas{min-height:var(--ls-hero-height,calc(100vh - 8em));padding-bottom:clamp(2em,5vh,3em)}",
            ".ls-on .ls-canvas-row{flex:none;gap:.45em}",
            ".ls-on .ls-canvas-zone{flex:1 1 0;width:auto;padding-top:0;padding-bottom:0}",
            ".ls-on .ls-canvas-row .ls-canvas-zone:not(:empty){flex-grow:1.55}",
            ".ls-on .ls-canvas-tile .full-start-new__buttons>* , .ls-on .ls-canvas-tile .full-start__buttons>*{margin:0;max-width:100%;min-width:0}",
            ".ls-on .ls-tile-buttons,.ls-on .ls-tile-reaction,.ls-on .ls-tile-rating{max-width:100%}",
            ".ls-on .ls-tile-rating .full-start__rate{background:var(--ls-chip-fill);border-radius:.5em}.ls-on .ls-tile-age .full-start__pg{background:transparent;border-color:var(--ls-theme-edge)}.ls-on .ls-tile-status .full-start__status{background:var(--ls-glass-accent);border:0;border-radius:1em}.ls-on .ls-canvas-tile .full-start-new__reactions>*{background:none;border:0;box-shadow:none;padding:0}",
            ".ls-on .ls-canvas-tile .full-start-new__reactions,.ls-on .ls-canvas-tile .full-start-new__rate-line{gap:.22em}",
            ".ls-on .card .card__view .card__vote,.ls-on .card .card__view .card__type,.ls-on .card .card__view .card__quality,.ls-on .card .card__view .card__marker{background:var(--ls-chip-fill)!important;color:var(--ls-theme-text)!important;border:1px solid var(--ls-theme-edge)!important;border-radius:.45em!important;box-shadow:none!important;z-index:5!important;margin:0!important;box-sizing:border-box;line-height:1.1;max-height:2em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
            ".ls-on .card .card__view .card__type{top:.32em!important;left:.32em!important;bottom:auto!important;right:auto!important;max-width:35%}",
            ".ls-on .card .card__view .card__quality{top:.32em!important;right:.32em!important;bottom:auto!important;left:auto!important;max-width:35%}",
            ".ls-on .card .card__view .card__icons{top:.38em!important;left:36%!important;width:28%!important;right:auto!important;overflow:hidden}",
            ".ls-on .card .card__view .card__marker{left:.32em!important;bottom:.32em!important;top:auto!important;right:auto!important;max-width:64%}",
            ".ls-on .card .card__view .card__vote{right:.32em!important;bottom:.32em!important;left:auto!important;top:auto!important;max-width:29%}",
            ".ls-on[data-ls-posters=overlay] .card:not(.card--collection):not(.card--promo)>.card__title{bottom:2.9em}",
            ".ls-on[data-ls-posters=overlay].ls-no-year .card:not(.card--collection):not(.card--promo)>.card__title{bottom:2.15em}",
            ".ls-on[data-ls-posters=overlay] .card:not(.card--collection):not(.card--promo)>.card__age{bottom:2.05em}",
            ".ls-on[data-ls-posters=compact] .card>.card__title,.ls-on[data-ls-posters=duotone] .card>.card__title,.ls-on[data-ls-posters=capsule] .card>.card__title{margin:.36em 0 0;padding:0 .25em;font-weight:750;line-height:1.13;-webkit-line-clamp:2}",
            ".ls-on[data-ls-posters=compact] .card>.card__age,.ls-on[data-ls-posters=capsule] .card>.card__age{margin:.14em 0 0;padding:0 .3em;font-size:.78em}",
            ".ls-on[data-ls-posters=duotone] .card>.card__title,.ls-on[data-ls-posters=duotone] .card>.card__age{margin:0;background:var(--ls-chip-fill);padding:.38em .6em}",
            ".ls-on[data-ls-posters=duotone] .card>.card__age{padding-top:0;border-radius:0 0 .65em .65em}",
            ".ls-on[data-ls-posters=capsule] .card>.card__view,.ls-on[data-ls-posters=capsule] .card>.card__view::after{border-radius:calc(var(--ls-radius) + 10px)!important}",
            ".ls-on .ls-decoded-frame{transition:opacity 640ms ease-in-out;opacity:1}",
            ".ls-on .ls-decoded-frame.ls-fade-pending{opacity:0}",
            ".ls-on .ls-decoded-frame.ls-fade-slide{transition:opacity 640ms ease-in-out,transform 640ms ease-out}",
            ".ls-on .ls-decoded-frame.ls-fade-slide.ls-fade-pending{transform:translateX(1.5%)}",
            ".ls-on .ls-banner-host>.ls-banner{isolation:isolate}",
            ".ls-on .ls-canvas-row .ls-canvas-zone.ls-zone-actions{flex:3.3 1 0}",
            ".ls-on .ls-canvas-row .ls-canvas-zone.ls-zone-chips{min-width:0}",
            ".ls-on .ls-film-chip-row{display:flex;align-items:center;flex-wrap:nowrap;max-width:100%}",
            ".ls-on .ls-film-chip-row>.ls-canvas-tile{min-width:0;white-space:nowrap;flex:0 1 auto}",
            ".ls-on .ls-film-chip-row>.ls-canvas-tile:not(:empty){margin-left:.36em}",
            ".ls-on .ls-film-chip-row .full-start-new__rate-line,.ls-on .ls-film-chip-row .full-start__rate-line,.ls-on .ls-tile-reaction .full-start-new__reactions,.ls-on .ls-tile-reaction .full-start__reactions{flex-wrap:nowrap}",
            ".ls-on .ls-film-chip-row .ls-tile-rating{flex-shrink:0}",
            ".ls-on .ls-film-chip-row .ls-tile-age{flex-shrink:0}",
            ".ls-on .ls-film-chip-row .ls-tile-status{overflow:hidden;text-overflow:ellipsis}",
            ".ls-on .ls-film-chip-row .ls-tile-status>*{max-width:100%;overflow:hidden;text-overflow:ellipsis;box-sizing:border-box}",
            ".ls-on .ls-tile-buttons{width:100%}",
            ".ls-on .ls-canvas-tile .full-start-new__buttons,.ls-on .ls-canvas-tile .full-start__buttons{flex-wrap:nowrap!important;width:100%;gap:0;padding-bottom:0!important}",
            ".ls-on .ls-canvas-tile .full-start-new__buttons>*,.ls-on .ls-canvas-tile .full-start__buttons>*{flex:0 1 auto;margin:0!important;min-width:0;padding-left:.64em;padding-right:.64em;white-space:nowrap}",
            ".ls-on .ls-tile-buttons .full-start__button+.full-start__button{margin-left:.42em!important}",
            ".ls-on .ls-tile-buttons .ls-action-label:not(:empty){white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}",
            ".ls-on .ls-tile-buttons .ls-action-icon{flex-shrink:0}",
            "@media(prefers-reduced-motion:reduce){.ls-on .ls-banner-host>.ls-banner{animation:none}.ls-on .ls-decoded-frame{transition:none!important}}",

            ".ls-on .ls-film-group{display:flex;flex-flow:row wrap;align-items:center;max-width:100%;column-gap:.6em}",
            ".ls-on .ls-film-group:not(.ls-group-column)>.ls-canvas-tile{margin-right:.45em}",
            ".ls-on .ls-film-group.ls-group-column{flex-direction:column;align-items:inherit}",
            ".ls-on .ls-zone-actions .ls-film-group{width:100%}",
            ".ls-on .ls-canvas-zone-r .ls-film-group{justify-content:flex-end}",
            ".ls-on .ls-canvas-zone-c .ls-film-group{justify-content:center}",
            ".ls-on .ls-canvas-tile .ls-film-logo.ls-loaded{width:auto;height:auto}",
            ".ls-on [data-ls-film-buttons=cinema] .full-start__button:not(.focus):not(.hover){background:linear-gradient(135deg,var(--ls-accent-fill),var(--ls-surface))!important;border:1px solid var(--ls-theme-edge)!important}",
            ".ls-on [data-ls-film-buttons=carbon] .full-start__button:not(.focus):not(.hover){background:var(--ls-surface)!important;box-shadow:inset 0 1px 0 var(--ls-theme-edge),0 3px 0 var(--ls-bg)!important}",
            ".ls-on [data-ls-film-buttons=underline] .full-start__button:not(.focus):not(.hover){background:transparent!important;border-width:0 0 2px!important;border-bottom-style:solid!important;border-bottom-color:var(--ls-accent)!important;border-radius:0!important}",
            ".ls-on [data-ls-film-buttons=quiet] .full-start__button:not(.focus):not(.hover){background:var(--ls-glass-accent)!important;border:0!important;box-shadow:none!important}",

            ".ls-on .ls-film-scrolled-away{opacity:0!important;pointer-events:none}",
            ".ls-on .ls-action-custom-icon>svg,.ls-on .ls-action-custom-icon>img,.ls-on .ls-action-custom-icon>i,.ls-on .ls-action-custom-title>span:not(.ls-action-icon):not(.ls-action-label):not(.ls-action-native-glyph){display:none!important}",
            ".ls-on[data-ls-theme-mode=mono] .ls-home-art.ls-loaded::after{background:var(--ls-bg)}",
            ".ls-on[data-ls-theme-mode=split] .ls-banner__meta,.ls-on[data-ls-theme-mode=split] .ls-tile-status{color:var(--ls-theme-companion)}",
            ".ls-on[data-ls-theme-mode=ink] .settings__content,.ls-on[data-ls-theme-mode=ink] .selectbox__content{background:linear-gradient(145deg,var(--ls-theme-panel-hi),var(--ls-panel-fill) 45%)}",
            ".ls-on .ls-banner__meta,.ls-on .ls-tile-year,.ls-on .ls-tile-country{color:var(--ls-theme-secondary)}",
            ".ls-on[data-ls-focus=glow] .card-parser.focus .card-parser__view,.ls-on[data-ls-focus=glow] .card-parser.hover .card-parser__view,.ls-on[data-ls-focus=glow] .card-parser:hover .card-parser__view,.ls-on[data-ls-focus=glow] .card-episode.focus .full-episode__img,.ls-on[data-ls-focus=glow] .card-episode:hover .full-episode__img,.ls-on[data-ls-focus=glow] .full-episode.focus,.ls-on[data-ls-focus=glow] .full-episode.hover,.ls-on[data-ls-focus=glow] .full-episode:hover,.ls-on[data-ls-focus=glow] .explorer-card.focus .explorer-card__img,.ls-on[data-ls-focus=glow] .explorer-card:hover .explorer-card__img,.ls-on[data-ls-focus=glow] .explorer-card__head-img.focus,.ls-on[data-ls-focus=glow] .card-more.focus .card-more__box,.ls-on[data-ls-focus=glow] .explorer__files-file.focus,.ls-on[data-ls-focus=pulse] .card-parser.focus .card-parser__view,.ls-on[data-ls-focus=pulse] .card-parser.hover .card-parser__view,.ls-on[data-ls-focus=pulse] .card-parser:hover .card-parser__view,.ls-on[data-ls-focus=pulse] .card-episode.focus .full-episode__img,.ls-on[data-ls-focus=pulse] .card-episode:hover .full-episode__img,.ls-on[data-ls-focus=pulse] .full-episode.focus,.ls-on[data-ls-focus=pulse] .full-episode.hover,.ls-on[data-ls-focus=pulse] .full-episode:hover,.ls-on[data-ls-focus=pulse] .explorer-card.focus .explorer-card__img,.ls-on[data-ls-focus=pulse] .explorer-card:hover .explorer-card__img,.ls-on[data-ls-focus=pulse] .explorer-card__head-img.focus,.ls-on[data-ls-focus=pulse] .card-more.focus .card-more__box,.ls-on[data-ls-focus=pulse] .explorer__files-file.focus{box-shadow:0 0 var(--ls-focus-glow) rgba(var(--ls-accent-rgb),.85),inset 0 0 var(--ls-focus-glow) rgba(var(--ls-accent-rgb),.6)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=glass] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=glass] .simple-button.selector:not(.focus):not(.hover){background:linear-gradient(155deg,rgba(255,255,255,.21),rgba(var(--ls-companion-rgb),.14) 43%,rgba(6,10,19,.61))!important;border:1px solid rgba(255,255,255,.25)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.22),0 4px 12px rgba(0,0,0,.2)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=frost] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=frost] .simple-button.selector:not(.focus):not(.hover){background:linear-gradient(145deg,rgba(var(--ls-companion-rgb),.37),rgba(14,18,28,.76))!important;border:1px solid rgba(255,255,255,.27)!important;box-shadow:inset 0 1px 1px rgba(255,255,255,.27)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=edge] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=edge] .simple-button.selector:not(.focus):not(.hover){background:var(--ls-bg)!important;border:1px solid var(--ls-theme-edge)!important;box-shadow:inset 0 -2px 0 var(--ls-accent),0 4px 10px rgba(0,0,0,.26)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=soft] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=soft] .simple-button.selector:not(.focus):not(.hover){background:var(--ls-theme-panel-hi)!important;border:1px solid transparent!important;box-shadow:0 3px 8px rgba(0,0,0,.24)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=contrast] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=contrast] .simple-button.selector:not(.focus):not(.hover){background:var(--ls-focus-fill)!important;color:var(--ls-focus-ink)!important;border:1px solid var(--ls-theme-edge)!important;border-radius:999px!important;box-shadow:none!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=frost] .full-start__button.focus,.ls-on[data-ls-button-style=frost] .simple-button.focus{background:linear-gradient(145deg,var(--ls-focus-fill),rgba(12,17,28,.76))!important;color:#fff!important;box-shadow:inset 0 0 0 2px var(--ls-accent)!important}",
            "@supports (backdrop-filter:blur(4px)){.ls-on [data-ls-layout=cinematic][data-ls-film-buttons=frost] .full-start__button.focus,.ls-on[data-ls-button-style=frost] .simple-button.focus{background:linear-gradient(145deg,rgba(var(--ls-accent-rgb),.43),rgba(12,17,28,.65))!important;backdrop-filter:blur(4px)}}",
            ".ls-on[data-ls-focus=glow] .card.focus .card__view::after,.ls-on[data-ls-focus=glow] .card.hover .card__view::after,.ls-on[data-ls-focus=glow] .card:hover .card__view::after,.ls-on[data-ls-focus=pulse] .card.focus .card__view::after,.ls-on[data-ls-focus=pulse] .card.hover .card__view::after,.ls-on[data-ls-focus=pulse] .card:hover .card__view::after{box-shadow:inset 0 0 var(--ls-focus-glow) rgba(var(--ls-accent-rgb),.44)}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=pearl] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=pearl] .simple-button.selector:not(.focus):not(.hover){border-radius:999px!important;background:linear-gradient(180deg,var(--ls-theme-text),var(--ls-focus-fill))!important;color:#10141C!important;border:0!important;box-shadow:0 3px 12px rgba(0,0,0,.24)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=pearl] .full-start__button.focus,.ls-on[data-ls-button-style=pearl] .simple-button.focus{border-radius:999px!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=obsidian] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=obsidian] .simple-button.selector:not(.focus):not(.hover){border-radius:5px!important;background:#0B0D12!important;color:var(--ls-theme-text)!important;border:1px solid var(--ls-theme-edge)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.13)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=obsidian] .full-start__button.focus,.ls-on[data-ls-button-style=obsidian] .simple-button.focus{border-radius:5px!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=frostTile] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=frostTile] .simple-button.selector:not(.focus):not(.hover){border-radius:14px!important;background:linear-gradient(145deg,rgba(255,255,255,.22),rgba(var(--ls-playback-rgb),.73))!important;border:1px solid rgba(255,255,255,.30)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.26)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=frostTile] .full-start__button.focus,.ls-on[data-ls-button-style=frostTile] .simple-button.focus{border-radius:14px!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=clearPill] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=clearPill] .simple-button.selector:not(.focus):not(.hover){border-radius:999px!important;background:linear-gradient(155deg,rgba(255,255,255,.23),rgba(255,255,255,.03) 56%,rgba(0,0,0,.33))!important;border:1px solid rgba(255,255,255,.25)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.16)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=clearPill] .full-start__button.focus,.ls-on[data-ls-button-style=clearPill] .simple-button.focus{border-radius:999px!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=chamfer] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=chamfer] .simple-button.selector:not(.focus):not(.hover){border-radius:0!important;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)!important;background:linear-gradient(140deg,var(--ls-theme-panel-hi),var(--ls-bg))!important;border:1px solid var(--ls-theme-edge)!important;box-shadow:inset 0 1px 0 var(--ls-theme-edge)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=chamfer] .full-start__button.focus,.ls-on[data-ls-button-style=chamfer] .simple-button.focus{border-radius:0!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=wire] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=wire] .simple-button.selector:not(.focus):not(.hover){border-radius:999px!important;background:transparent!important;border:2px solid var(--ls-theme-edge)!important;box-shadow:none!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=wire] .full-start__button.focus,.ls-on[data-ls-button-style=wire] .simple-button.focus{border-radius:999px!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=enamel] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=enamel] .simple-button.selector:not(.focus):not(.hover){border-radius:13px 13px 5px 5px!important;background:linear-gradient(180deg,var(--ls-focus-fill),var(--ls-accent))!important;color:var(--ls-accent-text)!important;border:1px solid var(--ls-theme-edge)!important;box-shadow:inset 0 2px 0 rgba(255,255,255,.27)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=enamel] .full-start__button.focus,.ls-on[data-ls-button-style=enamel] .simple-button.focus{border-radius:13px 13px 5px 5px!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=offset] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=offset] .simple-button.selector:not(.focus):not(.hover){border-radius:4px!important;background:var(--ls-surface)!important;border:1px solid var(--ls-theme-edge)!important;box-shadow:2px 3px 0 var(--ls-accent)!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=offset] .full-start__button.focus,.ls-on[data-ls-button-style=offset] .simple-button.focus{border-radius:4px!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=rail] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=rail] .simple-button.selector:not(.focus):not(.hover){border-radius:1px 8px 8px 1px!important;background:var(--ls-surface)!important;border:0!important;border-left:3px solid var(--ls-accent)!important;box-shadow:none!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=rail] .full-start__button.focus,.ls-on[data-ls-button-style=rail] .simple-button.focus{border-radius:1px 8px 8px 1px!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=bare] .full-start__button.selector:not(.focus):not(.hover),.ls-on[data-ls-button-style=bare] .simple-button.selector:not(.focus):not(.hover){border-radius:0!important;background:transparent!important;border:0!important;box-shadow:none!important}",
            ".ls-on [data-ls-layout=cinematic][data-ls-film-buttons=bare] .full-start__button.focus,.ls-on[data-ls-button-style=bare] .simple-button.focus{border-radius:0!important}",
            ".ls-on[data-ls-button-focus=ink] .full-start__button.selector.focus,.ls-on[data-ls-button-focus=ink] .full-start__button.selector.hover,.ls-on[data-ls-button-focus=ink] .simple-button.selector.focus{background:transparent!important;color:var(--ls-accent)!important;box-shadow:none!important;border-color:transparent!important;text-shadow:0 0 .45em rgba(var(--ls-accent-rgb),.65)}",
            ".ls-on[data-ls-button-focus=ink] .full-start__button.focus svg,.ls-on[data-ls-button-focus=ink] .full-start__button.hover svg,.ls-on[data-ls-button-focus=ink] .simple-button.focus svg{color:inherit;filter:drop-shadow(0 0 .28em var(--ls-accent))}",
            ".ls-on[data-ls-button-focus=ink] .full-start__button.focus .ls-action-native-glyph:not(svg),.ls-on[data-ls-button-focus=ink] .full-start__button.hover .ls-action-native-glyph:not(svg){filter:brightness(0) invert(1) drop-shadow(0 0 .35em var(--ls-accent))}",
            ".ls-on[data-ls-side-shape=square] .wrap__left .menu{border-radius:0!important}",
            ".ls-on[data-ls-side-shape=cut] .wrap__left .menu{border-radius:0!important;clip-path:polygon(14px 0,100% 0,100% calc(100% - 14px),calc(100% - 14px) 100%,0 100%,0 14px)}",
            ".ls-on[data-ls-side-shape=capsule] .wrap__left .menu{border-radius:2.4em!important}",
            ".ls-on[data-ls-side-shape=rounded] .wrap__left .menu{border-radius:var(--ls-radius)!important}",
            ".ls-on[data-ls-side-material=solid] .wrap__left .menu{background:var(--ls-surface)!important}",
            ".ls-on[data-ls-side-material=glass] .wrap__left .menu{background:linear-gradient(145deg,rgba(255,255,255,.12),var(--ls-menu-fill) 50%)!important;border:1px solid var(--ls-theme-edge)!important}",
            ".ls-on[data-ls-side-material=clear] .wrap__left .menu{background:transparent!important;box-shadow:none!important;border-color:transparent!important}",
            ".ls-on:not([data-ls-player-skin=native]) .player .player-panel{color:var(--ls-theme-text);font-size:var(--ls-player-size)}",
            ".ls-on:not([data-ls-player-skin=native]) .player .player-info{color:var(--ls-theme-text)}",
            ".ls-on:not([data-ls-player-skin=native]) .player .player-panel__body{background:linear-gradient(0deg,rgba(var(--ls-playback-rgb),var(--ls-player-alpha)),transparent);color:var(--ls-theme-text)}",
            ".ls-on[data-ls-player-skin=float] .player .player-panel__body{margin:0 1.4em .8em;border-radius:1.15em;background:rgba(var(--ls-playback-rgb),var(--ls-player-alpha));box-shadow:0 8px 20px rgba(0,0,0,.33)}",
            ".ls-on[data-ls-player-skin=minimal] .player .player-panel__body{background:none;text-shadow:0 1px .4em #000}",
            ".ls-on:not([data-ls-player-skin=native]) .player .player-panel__timeline{height:var(--ls-player-track);background-color:rgba(255,255,255,.23)}",
            ".ls-on:not([data-ls-player-skin=native]) .player .player-panel__position,.ls-on:not([data-ls-player-skin=native]) .player .player-panel__position>div::after{background-color:var(--ls-accent)}",
            ".ls-on:not([data-ls-player-skin=native]) .player .player-panel__peding{background:rgba(var(--ls-companion-rgb),.38)}",
            ".ls-on:not([data-ls-player-skin=native]) .player .player-panel .selector.focus{background:var(--ls-focus-fill)!important;color:var(--ls-focus-ink)!important}",
            ".ls-on[data-ls-player-info=false] .player .player-info__values{display:none!important}",
            ".ls-source-hero{display:none}",
            ".ls-on[data-ls-source-skin=showcase] .ls-sources .ls-source-hero,.ls-on[data-ls-source-skin=glass] .ls-sources .ls-source-hero{display:flex;align-items:flex-end;position:relative;min-height:var(--ls-source-height,12em);margin:0 1.5em 1em;overflow:hidden;border-radius:var(--ls-radius);background:var(--ls-surface);color:var(--ls-theme-text)}",
            ".ls-on .ls-source-hero__art{position:absolute;inset:0;pointer-events:none}",
            ".ls-on .ls-source-hero__art:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,var(--ls-bg) 4%,rgba(var(--ls-playback-rgb),.89) 31%,transparent 100%)}",
            ".ls-on .ls-source-hero__copy{position:relative;padding:1.25em;max-width:67%}",
            ".ls-on .ls-source-hero__copy h2{margin:0;font-size:1.65em}",
            ".ls-on .ls-source-hero__copy p{margin:.5em 0 0;line-height:1.4}",
            ".ls-on .ls-sources{--ls-source-padding:.72em;--ls-source-surface:var(--ls-surface)}",
            ".ls-on[data-ls-source-density=compact] .ls-sources{--ls-source-padding:.36em}",
            ".ls-on[data-ls-source-density=relaxed] .ls-sources{--ls-source-padding:1.03em}",
            ".ls-on[data-ls-source-skin=glass] .ls-sources{--ls-source-surface:linear-gradient(145deg,rgba(255,255,255,.14),var(--ls-panel-fill))}",
            ".ls-on[data-ls-source-skin=list] .ls-sources{--ls-source-surface:transparent}",
            ".ls-on:not([data-ls-source-skin=native]) .ls-sources .scroll__body{color:var(--ls-theme-text)}",
            ".ls-on:not([data-ls-source-skin=native]) .ls-sources .scroll__body .selector:not(.head__action):not(.focus):not(.hover){background:var(--ls-source-surface)!important;color:var(--ls-theme-text)!important;border-color:var(--ls-theme-edge);border-radius:var(--ls-control);padding-top:var(--ls-source-padding);padding-bottom:var(--ls-source-padding)}",
            ".ls-on:not([data-ls-source-skin=native]) .ls-sources .scroll__body .selector.focus{background:var(--ls-focus-fill)!important;color:var(--ls-focus-ink)!important}",
            ".ls-on[data-ls-banner-layout=edge] .ls-banner-host>.ls-banner,.ls-on[data-ls-banner-layout=cinema] .ls-banner-host>.ls-banner{margin-left:0;margin-right:0;width:100%;border-radius:0}",
            ".ls-on[data-ls-banner-layout=cinema] .ls-banner-host>.ls-banner{background:var(--ls-bg)}",
            ".ls-on[data-ls-banner-layout=cinema] .ls-banner__copy{justify-content:flex-end;padding-bottom:1.15em}",
            ".ls-on[data-ls-banner-layout=cinema] .ls-banner__poster{display:none!important}",
            ".ls-on[data-ls-banner-layout=cinema] .ls-banner::after{background:linear-gradient(0deg,var(--ls-bg),transparent 82%)!important}",
            ".ls-on[data-ls-banner-layout=split] .ls-banner__image{width:53%}",
            ".ls-on[data-ls-banner-layout=split] .ls-banner__copy{max-width:49%}",
            ".ls-on[data-ls-banner-layout=split] .ls-banner__poster{display:none!important}",
            ".ls-banner__logo{display:none}",
            ".ls-on .ls-banner__logo.ls-loaded{display:block;width:auto;max-width:73%;max-height:4.7em;object-fit:contain;object-position:left bottom;margin-bottom:.35em}",
            ".ls-on .ls-banner__logo.ls-loaded+.ls-banner__title{display:none}",
            ".ls-on[data-ls-card-shape=square] .card>.card__view,.ls-on[data-ls-card-shape=square] .card>.card__view::after{border-radius:0!important}",
            ".ls-on[data-ls-card-shape=cut] .card>.card__view{border-radius:0!important;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}",
            ".ls-on[data-ls-card-shape=ticket] .card>.card__view{border-radius:6px;clip-path:polygon(0 0,100% 0,100% 47%,96% 50%,100% 53%,100% 100%,0 100%,0 53%,4% 50%,0 47%)}",
            ".ls-on[data-ls-card-shape=arch] .card>.card__view,.ls-on[data-ls-card-shape=arch] .card>.card__view::after{border-radius:28% 28% 8px 8px!important}",
            ".ls-on[data-ls-focus=corners] .card.focus .card__view::after,.ls-on[data-ls-focus=corners] .card:hover .card__view::after{border:3px solid var(--ls-accent)!important;clip-path:polygon(0 0,100% 0,100% 22%,80% 22%,80% 78%,100% 78%,100% 100%,0 100%,0 78%,20% 78%,20% 22%,0 22%)}",
            ".ls-on[data-ls-focus=halo] .card.focus .card__view::after,.ls-on[data-ls-focus=halo] .card:hover .card__view::after{border:0!important;box-shadow:inset 0 0 14px var(--ls-accent),0 0 10px rgba(var(--ls-accent-rgb),.45)}",
            ".ls-on[data-ls-focus=sweep] .card.focus .card__view::after,.ls-on[data-ls-focus=sweep] .card:hover .card__view::after{border:1px solid var(--ls-accent)!important;background:linear-gradient(112deg,transparent 35%,rgba(var(--ls-accent-rgb),.28),transparent 62%);background-size:230% 100%;animation:ls-sweep 420ms ease-out both}",
            "@keyframes ls-sweep{from{background-position:100% 0}to{background-position:0 0}}",
            ".ls-on[data-ls-loader=scanner] .activity__loader::before{width:3.3em;height:3px;margin:-1px 0 0 -1.65em;border:0;border-radius:2px;background:var(--ls-accent);animation:ls-loader-scan .9s ease-in-out infinite alternate}",
            ".ls-on[data-ls-loader=iris] .activity__loader::before{border:2px solid var(--ls-theme-edge);border-top-color:var(--ls-accent);border-bottom-color:var(--ls-accent);box-shadow:inset 0 0 0 3px var(--ls-bg)}",
            ".ls-on[data-ls-loader=breath] .activity__loader::before{border:0;background:var(--ls-accent);animation:ls-loader-breath .85s ease-in-out infinite alternate}",
            ".ls-on[data-ls-loader=orbit] .activity__loader::before{box-shadow:none}",
            "@keyframes ls-loader-scan{from{transform:translateY(-.55em);opacity:.45}to{transform:translateY(.55em);opacity:1}}",
            "@keyframes ls-loader-breath{from{transform:scale(.35);opacity:.36}to{transform:scale(.85);opacity:1}}",
            ".ls-on[data-ls-film-motion=rise] .ls-film-canvas{animation:ls-film-rise 330ms ease-out both}",
            ".ls-on[data-ls-film-motion=fade] .ls-film-canvas{animation:ls-film-fade 330ms ease-out both}",
            ".ls-on[data-ls-film-motion=zoom] .ls-film-canvas{animation:ls-film-zoom 350ms ease-out both}",
            ".ls-on[data-ls-activation-motion=press] .ls-card-activated>.card__view{animation:ls-card-press 180ms ease-out}",
            ".ls-on[data-ls-activation-motion=flash] .ls-card-activated>.card__view{animation:ls-card-flash 220ms ease-out}",
            ".ls-on[data-ls-activation-motion=lift] .ls-card-activated>.card__view{animation:ls-card-lift 220ms ease-out}",
            "@keyframes ls-film-rise{from{transform:translateY(.55em)}to{transform:translateY(0)}}",
            "@keyframes ls-film-fade{from{filter:brightness(.5)}to{filter:brightness(1)}}",
            "@keyframes ls-film-zoom{from{transform:scale(.975)}to{transform:scale(1)}}",
            "@keyframes ls-card-press{40%{transform:scale(.97)}}",
            "@keyframes ls-card-flash{45%{filter:brightness(1.23)}}",
            "@keyframes ls-card-lift{50%{transform:translateY(-.3em)}}",
            "@media(prefers-reduced-motion:reduce){.ls-on .ls-film-canvas,.ls-on .ls-card-activated>.card__view,.ls-on .activity__loader::before,.ls-on .card .card__view::after{animation:none!important}}",
            ".ls-on [data-ls-layout=cinematic] .ls-canvas-tile .ls-film-logo.ls-loaded{max-height:min(28vh,calc(5.1em * var(--ls-film-logo-scale,1)));max-width:var(--ls-logo-width,80%)}",
            ".ls-on.ls-film-owned-background .background{visibility:hidden!important}",
            ".ls-on .ls-source-hero__art:not(.ls-loaded){visibility:hidden}",
            ".ls-on[data-ls-card-shape=cut] .card>.card__view::after,.ls-on[data-ls-card-shape=ticket] .card>.card__view::after{border-radius:0!important}",
            ".ls-on[data-ls-focus=halo] .card.hover .card__view::after{border:0!important;box-shadow:inset 0 0 14px var(--ls-accent)}",
            ".ls-on[data-ls-button-focus=ink] .full-start__button.focus svg [fill]:not([fill=none]){fill:currentColor}",
            ".ls-icon-ink{flood-color:var(--ls-accent)}",
            ".ls-on[data-ls-button-focus=ink] .full-start__button.focus img.ls-action-native-glyph,.ls-on[data-ls-button-focus=ink] .full-start__button.hover img.ls-action-native-glyph{filter:url(#ls-icon-accent) drop-shadow(0 0 .30em var(--ls-accent))}",
            ".ls-source-hero__logo{display:none}",
            ".ls-source-hero__logo.ls-loaded{display:block;width:auto;max-width:90%;max-height:4.2em;object-fit:contain;object-position:left bottom}",
            ".ls-source-hero__logo.ls-loaded+h2{display:none}",
            ".ls-on[data-ls-design=editorial]{--ls-panel-radius:.8em;--ls-layout-space:1.55em;--ls-section-weight:650;--ls-row-line:rgba(255,255,255,.1);--ls-row-pad:.68em}",
            ".ls-on[data-ls-design=grid]{--ls-panel-radius:.3em;--ls-layout-space:.85em;--ls-section-weight:600;--ls-row-line:var(--ls-theme-edge);--ls-row-pad:.40em}",
            ".ls-on[data-ls-design=lounge]{--ls-panel-radius:1.4em;--ls-layout-space:1.9em;--ls-section-weight:700;--ls-row-line:transparent;--ls-row-pad:.96em}",
            ".ls-on:not([data-ls-design=classic]) .settings__content,.ls-on:not([data-ls-design=classic]) .selectbox__content,.ls-on:not([data-ls-design=classic]) .modal__content{border-radius:var(--ls-panel-radius);color:var(--ls-theme-text);background:var(--ls-panel-fill)!important}",
            ".ls-on:not([data-ls-design=classic]) .items-line__title,.ls-on:not([data-ls-design=classic]) .full-descr__title,.ls-on:not([data-ls-design=classic]) .settings__title{font-weight:var(--ls-section-weight);letter-spacing:-.018em;color:var(--ls-theme-text)}",
            ".ls-on[data-ls-design=editorial] .items-line__title,.ls-on[data-ls-design=lounge] .items-line__title{font-size:1.36em}",
            ".ls-on[data-ls-design=grid] .items-line__title{font-size:1.06em;letter-spacing:.035em}",
            ".ls-on:not([data-ls-design=classic]) .settings-param,.ls-on:not([data-ls-design=classic]) .selectbox-item{padding-top:var(--ls-row-pad);padding-bottom:var(--ls-row-pad);border-radius:var(--ls-panel-radius)}",
            ".ls-on[data-ls-design=grid] .settings-param,.ls-on[data-ls-design=grid] .selectbox-item{border-bottom:1px solid var(--ls-row-line)}",
            ".ls-on[data-ls-design=lounge] .settings-param:not(.focus),.ls-on[data-ls-design=lounge] .selectbox-item:not(.focus){background:var(--ls-surface);margin-bottom:.28em}",
            ".ls-on[data-ls-design=editorial] .settings-param.focus,.ls-on[data-ls-design=editorial] .selectbox-item.focus,.ls-on[data-ls-design=editorial] .menu__item.focus{background:var(--ls-surface)!important;color:var(--ls-theme-text)!important;box-shadow:inset 3px 0 0 var(--ls-accent)!important}",
            ".ls-on[data-ls-design=grid] .settings-param.focus,.ls-on[data-ls-design=grid] .selectbox-item.focus,.ls-on[data-ls-design=grid] .menu__item.focus{background:var(--ls-surface)!important;color:var(--ls-theme-text)!important;box-shadow:inset 0 0 0 1px var(--ls-accent)!important}",
            ".ls-on[data-ls-design=lounge] .settings-param.focus,.ls-on[data-ls-design=lounge] .selectbox-item.focus,.ls-on[data-ls-design=lounge] .menu__item.focus{background:var(--ls-focus-fill)!important;color:var(--ls-focus-ink)!important;border-radius:1.4em}",
            ".ls-on:not([data-ls-design=classic])[data-ls-button-focus=fill] .full-start__button.selector.focus,.ls-on:not([data-ls-design=classic])[data-ls-button-focus=fill] .full-start__button.selector.hover,.ls-on:not([data-ls-design=classic])[data-ls-button-focus=fill] .simple-button.selector.focus{background:var(--ls-theme-text)!important;color:var(--ls-bg)!important;box-shadow:none!important;border-color:transparent!important;text-shadow:none}",
            ".ls-on[data-ls-design=grid][data-ls-button-focus=fill] .full-start__button.selector.focus,.ls-on[data-ls-design=grid][data-ls-button-focus=fill] .simple-button.selector.focus{background:var(--ls-bg)!important;color:var(--ls-accent)!important;box-shadow:inset 0 0 0 1px var(--ls-accent)!important}",
            ".ls-on[data-ls-design=lounge][data-ls-button-focus=fill] .full-start__button.selector.focus,.ls-on[data-ls-design=lounge][data-ls-button-focus=fill] .simple-button.selector.focus{background:var(--ls-surface)!important;color:var(--ls-theme-text)!important;box-shadow:inset 0 0 0 1px var(--ls-theme-edge)!important;border-radius:999px!important}",
            ".ls-on .ls-cinema-host{--ls-cinema-h:48vh}",
            ".ls-on .ls-cinema-host>.ls-banner,.ls-on .ls-cinema-host>.ls-banner:not(.ls-banner-has-art){height:var(--ls-cinema-h);margin:0;min-height:0;background:none!important;box-shadow:none!important;border:0!important;animation:none}",
            ".ls-on .ls-cinema-host>.ls-banner::before,.ls-on .ls-cinema-host>.ls-banner::after,.ls-on .ls-cinema-host>.ls-banner>.ls-banner__image,.ls-on .ls-cinema-host>.ls-banner>.ls-banner__poster{display:none!important}",
            ".ls-on .ls-cinema-host>.ls-banner .ls-banner__copy{padding:0 1.65em 1.20em;justify-content:flex-end;align-items:flex-start;margin:0;text-align:left;max-width:57%}",
            ".ls-on .ls-cinema-host>.scroll{max-height:calc(100vh - var(--ls-cinema-h) - 5.2em)!important}",
            ".ls-on.ls-cinema-home .ls-home-art.ls-loaded::after{background:linear-gradient(180deg,rgba(0,0,0,.1),transparent 16%,rgba(var(--ls-playback-rgb),.32) 38%,var(--ls-bg) 83%)!important;opacity:1}",
            ".ls-on.ls-cinema-home .ls-home-art .ls-decoded-frame{filter:none;object-position:center 25%}",
            ".ls-on[data-ls-home-backdrop=vignette]:not(.ls-cinema-home) .ls-home-art.ls-loaded::after{background:radial-gradient(ellipse at 68% 28%,transparent 10%,var(--ls-bg) 88%);opacity:.83}",
            ".ls-on[data-ls-home-backdrop=wash]:not(.ls-cinema-home) .ls-home-art.ls-loaded::after{background:var(--ls-bg);opacity:.62}",
            ".ls-on[data-ls-home-backdrop=wash]:not(.ls-cinema-home) .ls-home-art .ls-decoded-frame{transform:none;filter:none;animation:none;transition:none}",
            ".ls-on .card .card__view .card__vote,.ls-on .card .card__view .card__type,.ls-on .card .card__view .card__quality,.ls-on .card .card__view .card__marker{font-size:.70em!important;font-weight:650!important;padding:.15em .38em!important;line-height:1.2!important;border:0!important;background:rgba(var(--ls-playback-rgb),.88)!important;border-radius:.43em!important}",
            ".ls-on .card .card__view .card__marker svg,.ls-on .card .card__view .card__type svg{width:.9em!important;height:.9em!important}",
            ".ls-on:not([data-ls-source-skin=native]) .skaz,.ls-on:not([data-ls-source-skin=native]) .ls-sources .online-prestige-split{color:var(--ls-theme-text)!important}",
            ".ls-on:not([data-ls-source-skin=native]) .skaz .skaz__aside,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-toolbar,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-section__title{background:var(--ls-panel-fill)!important;color:var(--ls-theme-secondary)!important;border-radius:var(--ls-panel-radius,var(--ls-radius))}",
            ".ls-on:not([data-ls-source-skin=native]) .skaz .skaz-card,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-chip,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-btn,.ls-on:not([data-ls-source-skin=native]) .ls-sources .online-prestige,.ls-on:not([data-ls-source-skin=native]) .ls-sources .online-prestige-watched{background:var(--ls-surface)!important;color:var(--ls-theme-text)!important;border-radius:var(--ls-panel-radius,var(--ls-radius))!important;border-color:transparent!important;box-shadow:none!important}",
            ".ls-on[data-ls-source-skin=list] .skaz .skaz-card,.ls-on[data-ls-source-skin=list] .ls-sources .online-prestige{background:transparent!important;border-bottom:1px solid var(--ls-theme-edge)!important;border-radius:0!important}",
            ".ls-on[data-ls-source-skin=glass] .skaz .skaz-card,.ls-on[data-ls-source-skin=glass] .ls-sources .online-prestige{background:linear-gradient(120deg,rgba(255,255,255,.09),var(--ls-panel-fill))!important}",
            ".ls-on[data-ls-source-density=compact] .skaz .skaz-card__body,.ls-on[data-ls-source-density=compact] .ls-sources .online-prestige__body{padding-top:.42em!important;padding-bottom:.42em!important}",
            ".ls-on[data-ls-source-density=relaxed] .skaz .skaz-card__body,.ls-on[data-ls-source-density=relaxed] .ls-sources .online-prestige__body{padding-top:1.12em!important;padding-bottom:1.12em!important}",
            ".ls-on:not([data-ls-source-skin=native]) .skaz .skaz-card.focus,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-chip.focus,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-btn.focus,.ls-on:not([data-ls-source-skin=native]) .ls-sources .online-prestige.focus{background:var(--ls-surface)!important;color:var(--ls-theme-text)!important;box-shadow:inset 0 0 0 1px var(--ls-accent),inset 3px 0 var(--ls-accent)!important}",
            ".ls-on:not([data-ls-source-skin=native]) .ls-sources .online-prestige.focus::after{border:0!important;box-shadow:none!important}",
            ".ls-on:not([data-ls-source-skin=native]) .skaz .skaz-hero__shade{background:linear-gradient(90deg,var(--ls-bg),rgba(var(--ls-playback-rgb),.54) 52%,transparent)!important}",
            ".ls-on:not([data-ls-source-skin=native]) .skaz .skaz-card__meta,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-hero__meta,.ls-on:not([data-ls-source-skin=native]) .ls-sources .online-prestige__info{color:var(--ls-theme-secondary)!important}",
            ".ls-on:not([data-ls-source-skin=native]) .skaz .skaz-card__line,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-hero__progress,.ls-on:not([data-ls-source-skin=native]) .ls-sources .time-line{accent-color:var(--ls-accent)}",
            ".ls-on .iptv-content,.ls-on .ls-live-tv,.ls-on .iptv-hud__content{color:var(--ls-theme-text)!important}",
            ".ls-on .iptv-content .iptv-menu,.ls-on .iptv-content .iptv-details,.ls-on .iptv-hud__content,.ls-on .ls-live-tv .iptv-list{background:var(--ls-panel-fill)!important;border-radius:var(--ls-panel-radius,var(--ls-radius))}",
            ".ls-on .iptv-content .iptv-channel,.ls-on .iptv-playlist-item,.ls-on .iptv-hud .iptv-channel,.ls-on .ls-live-tv .selector:not(.focus){background:var(--ls-surface)!important;color:var(--ls-theme-text)!important;border-radius:var(--ls-panel-radius,var(--ls-radius))!important}",
            ".ls-on .iptv-content .selector.focus,.ls-on .iptv-hud .selector.focus,.ls-on .iptv-playlist-item.focus,.ls-on .ls-live-tv .selector.focus{background:var(--ls-surface)!important;color:var(--ls-theme-text)!important;box-shadow:inset 3px 0 var(--ls-accent)!important}",
            ".ls-on .iptv-content .selector.focus::after,.ls-on .iptv-hud .selector.focus::after,.ls-on .ls-live-tv .selector.focus::after{border-color:transparent!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__timeline{height:var(--ls-player-track)!important;background:rgba(255,255,255,.23)!important;border:0!important;box-shadow:none!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__position,.ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__position>div::after{background:var(--ls-accent)!important;border:0!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__peding{background:var(--ls-theme-edge)!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__playpause{background:var(--ls-theme-text)!important;color:var(--ls-bg)!important;box-shadow:none!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__playpause svg{color:inherit;fill:currentColor}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__playlist,.ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__quality,.ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__settings,.ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__tracks,.ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__subs{background:var(--ls-panel-fill)!important;color:var(--ls-theme-text)!important;border-radius:var(--ls-panel-radius,var(--ls-control))!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .selector.focus,.ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__playpause.focus{background:var(--ls-focus-fill)!important;color:var(--ls-focus-ink)!important;box-shadow:none!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .skaz-sb{border-color:var(--ls-theme-edge)!important;border-radius:var(--ls-panel-radius,var(--ls-control))!important}",
            ".ls-on:not([data-ls-source-skin=native]) .skaz .skaz-card__line .time-line>div,.ls-on:not([data-ls-source-skin=native]) .skaz .skaz-hero__progress .time-line>div,.ls-on:not([data-ls-source-skin=native]) .ls-sources .online-prestige .time-line>div{background:var(--ls-accent)!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-panel .player-panel__volume-range,.ls-on:not([data-ls-player-skin=native]) body .player-panel input[type=range]{accent-color:var(--ls-accent)}",
            ".ls-on:not([data-ls-design=classic]) .ls-banner-host .items-line__title{margin-bottom:calc(var(--ls-layout-space) * .38)}",
            ".ls-on[data-ls-design=grid] .ls-banner-host .items-line{margin-bottom:.72em}",
            ".ls-on[data-ls-design=lounge] .ls-banner-host .items-line{margin-bottom:1.48em}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-next,.ls-on:not([data-ls-player-skin=native]) body .player-panel-iptv__channel,.ls-on:not([data-ls-player-skin=native]) body .player-info .player-info__values>div{color:var(--ls-theme-text)!important;border-color:var(--ls-theme-edge)!important}",
            ".ls-on:not([data-ls-player-skin=native]) body .player-next.focus{background:var(--ls-surface)!important;box-shadow:inset 3px 0 var(--ls-accent)!important}",
        ].join('\n');
        (document.head || root).appendChild(style);
    }

    if (!app || window[id]) return;
    window[id] = { version: '3.8.0' };
    if (window.appready) safe(start)();
    else if (app.Listener) app.Listener.follow('app', safe(function (event) {
        if (event.type === 'ready') start();
    }));
}());
