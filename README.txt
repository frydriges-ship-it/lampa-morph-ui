LAMPA MORPH UI v0.2.1 LG SAFE
==============================

Это специальная сборка для LG webOS со старым Chromium.

Убрано ради совместимости:
- CSS :has()
- color-mix()
- CSS @supports selector()
- JavaScript template literals
- современные DOM shortcuts
- зависимость от requestAnimationFrame
- сложные crossfade-эффекты Hero
- type=static в Settings API

Добавлено:
- closest() polyfill
- MutationObserver fallback
- ES5-совместимый синтаксис JavaScript
- максимально простой CSS для старых webOS
- защита запуска try/catch
- сообщение Morph UI LG SAFE при runtime-ошибке

URL плагина после загрузки в Cloudflare остаётся:
https://lampa-morph-ui.pages.dev/lampa-morph-ui.js

ВАЖНО:
Загрузи этот ZIP как новый Production deployment.
После этого полностью закрой LAMPA на LG и запусти снова.

Если LG снова выдаст ошибку, сфотографируй её целиком.
Особенно важен текст после слов Error / SyntaxError / TypeError.
