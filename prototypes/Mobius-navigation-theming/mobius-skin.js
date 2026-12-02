/* Mobius skin switch (Laurence, 12 October 2026).

   Sets `html[data-skin="mobius"]`, which mobius-skin.css dresses as current
   Mobius; without it the prototype is Buckholt. Loaded in <head> so the
   page is drawn in the right look first time, without a flash.

   Every visit opens in the Mobius look (Laurence, 20 October 2026), unless
   the address says `?skin=buckholt`. The browser does not remember the
   choice. The floating Switch that flipped the look was removed from the
   theming copy; the look is now chosen in the Brand Lab (brand-lab.html),
   or by `?skin=buckholt` in the address.
   (A second Switch, the client menu's A/B test, was removed on 29 October
   2026 when B was chosen; an old `?menu=` in the address is dropped.) */
(function () {
  'use strict';
  var root = document.documentElement;

  /* Choices remembered by earlier versions are cleared, so they no longer win. */
  try { localStorage.removeItem('mob-skin'); } catch (e) { /* storage blocked */ }

  var skin = (/[?&]skin=(mobius|buckholt)\b/.exec(location.search) || [])[1] || 'mobius';

  /* An old `?menu=` in the address is ignored. */

  /* Both looks carry the OGI logo (Laurence, 28 October 2026); the
     "open gi" wordmark is gone. */
  function apply(v) {
    skin = v;
    if (v === 'mobius') root.setAttribute('data-skin', 'mobius'); else root.removeAttribute('data-skin');
  }
  apply(skin);
})();
