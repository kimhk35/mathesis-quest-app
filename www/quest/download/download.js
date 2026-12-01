// 내려받기 쪽: 지금 기기의 칸을 맨 앞에 두고 「이 기기」 표시, 그 기기의 설치 방법을 펼친다.
(function () {
  var ua = navigator.userAgent;
  var os = /android/i.test(ua) ? 'android'
    : /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? 'ios'
    : /macintosh|mac os x/i.test(ua) ? 'mac'
    : /windows/i.test(ua) ? 'windows' : '';
  if (!os) return;
  var cards = document.getElementById('cards');
  var mine = cards.querySelector('[data-os="' + os + '"]');
  if (mine) { mine.classList.add('mine'); cards.prepend(mine); }
  var d = document.querySelector('details[data-os="' + os + '"]');
  if (d) d.open = true;
})();
