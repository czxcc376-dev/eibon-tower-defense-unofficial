const destination = new URL('./play.html', location.href);
destination.search = location.search;
destination.hash = location.hash;
const touch = matchMedia('(pointer:coarse)').matches || matchMedia('(hover:none)').matches || navigator.maxTouchPoints > 0 || innerWidth <= 700;
if (!touch) {
  location.replace(destination.href);
} else {
  const frame = document.createElement('iframe');
  frame.title = '异象大战伊波恩 · 横屏游戏';
  frame.allow = 'autoplay; fullscreen';
  frame.allowFullscreen = true;
  frame.setAttribute('data-eibon-landscape', 'true');
  const fit = () => {
    const width = visualViewport?.width || document.documentElement.clientWidth;
    const height = visualViewport?.height || document.documentElement.clientHeight;
    const rotated = height > width;
    Object.assign(frame.style, {
      width: `${rotated ? height : width}px`, height: `${rotated ? width : height}px`,
      left: `${rotated ? width : 0}px`, top: '0px', transform: rotated ? 'rotate(90deg)' : 'none',
    });
  };
  // Fullscreen the host, never the rotated child document. Its landscape viewport
  // then remains intact even in browsers that cannot lock physical orientation.
  window.EibonLandscapeHost = {
    isFullscreen: () => Boolean(document.fullscreenElement),
    async toggleFullscreen() {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
      fit();
    },
  };
  document.addEventListener('fullscreenchange', () => {
    fit();
    frame.contentWindow?.postMessage({ type: 'eibon:fullscreen-change' }, location.origin);
  });
  addEventListener('resize', fit);
  addEventListener('orientationchange', fit);
  visualViewport?.addEventListener('resize', fit);
  fit();
  frame.src = destination.href;
  document.body.replaceChildren(frame);
}
