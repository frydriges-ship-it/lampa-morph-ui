(function () {
    'use strict';
    try {
        var oldStyle = document.getElementById('morph-ui-style');
        if (oldStyle && oldStyle.parentNode) oldStyle.parentNode.removeChild(oldStyle);

        var oldHero = document.getElementById('morph-ui-hero');
        if (oldHero && oldHero.parentNode) oldHero.parentNode.removeChild(oldHero);

        if (document.body && document.body.className) {
            var list = String(document.body.className).split(/\s+/);
            var keep = [];
            for (var i = 0; i < list.length; i++) {
                if (list[i].indexOf('morph-') !== 0) keep.push(list[i]);
            }
            document.body.className = keep.join(' ');
        }

        console.log('[Morph UI] EMERGENCY DISABLED');
    } catch (e) {}
})();