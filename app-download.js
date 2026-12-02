'use strict';

(() => {
  const userAgent = navigator.userAgent || '';
  const isAppleMobile = /iPhone|iPad|iPod/i.test(userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const destination = isAppleMobile
    ? 'https://apps.apple.com/search?term=CheQBuy%20African%20Trade'
    : /Android/i.test(userAgent)
      ? 'https://play.google.com/store/search?q=CheQBuy%20African%20Trade&c=apps'
      : 'https://app.cheqbuy.com';

  document.querySelectorAll('[data-app-download]').forEach(link => {
    link.href = destination;
  });
})();
