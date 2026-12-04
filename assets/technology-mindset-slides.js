
(() => {
  const main = document.querySelector('main');
  const slides = [...main.children].filter(node => node.matches('header, section, nav'));
  slides.filter(slide => slide.matches('.chapter') && !slide.matches('.notes')).forEach(slide => {
    if (slide.querySelector(':scope > .story-copy')) return;
    const copy = document.createElement('div');
    copy.className = 'story-copy';
    const text = [...slide.children].filter(node => node.matches('h2, h3, p, ul'));
    if (text.length) {
      slide.prepend(copy);
      text.forEach(node => copy.append(node));
    }
  });
  const controls = document.createElement('nav');
  controls.className = 'slide-controls';
  controls.setAttribute('aria-label', 'Story navigation');
  controls.innerHTML = '<button type="button" class="slide-prev">← Previous</button><span class="slide-position" aria-live="polite"></span><button type="button" class="slide-next">Next →</button>';
  document.body.append(controls);
  const previous = controls.querySelector('.slide-prev');
  const next = controls.querySelector('.slide-next');
  const position = controls.querySelector('.slide-position');
  let current = 0;
  const audio = new Audio();
  audio.preload = 'metadata';
  const listen = document.createElement('button');
  listen.type = 'button';
  listen.textContent = 'Listen';
  listen.setAttribute('aria-label', 'Listen to this page');
  const autoLabel = document.createElement('label');
  autoLabel.className = 'audio-auto-label';
  const autoTurn = document.createElement('input');
  autoTurn.type = 'checkbox';
  autoTurn.checked = true;
  autoLabel.append(autoTurn, document.createTextNode(' Auto-turn pages'));
  const audioControls = document.createElement('div');
  audioControls.className = 'story-audio-controls';
  audioControls.append(listen, autoLabel);
  const audioToolbar = document.createElement('div');
  audioToolbar.className = 'story-audio-toolbar';
  const speedLabel = document.createElement('label');
  speedLabel.textContent = 'Playback speed ';
  const speed = document.createElement('select');
  speed.setAttribute('aria-label', 'Playback speed');
  [0.75, 1, 1.25, 1.5].forEach(rate => {
    const option = document.createElement('option');
    option.value = rate;
    option.textContent = rate + '×';
    option.selected = rate === 1;
    speed.append(option);
  });
  speed.addEventListener('change', () => { audio.playbackRate = Number(speed.value); });
  speedLabel.append(speed);
  audioControls.replaceChildren(listen, autoLabel, speedLabel);
  const backToCover = document.createElement('button');
  backToCover.type = 'button';
  backToCover.className = 'back-to-cover';
  backToCover.textContent = '← Back to cover';
  backToCover.addEventListener('click', () => {
    listening = false;
    clearTimeout(autoTurnTimer);
    audio.pause();
    history.replaceState(null, '', location.pathname + location.search);
    show(0);
  });
  audioToolbar.append(backToCover, audioControls);
  main.before(audioToolbar);
  function setAudioLabel(label, paused) {
    listen.replaceChildren();
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    icon.setAttribute('viewBox', '0 0 24 24');
    icon.setAttribute('width', '19');
    icon.setAttribute('height', '19');
    icon.setAttribute('aria-hidden', 'true');
    icon.innerHTML = paused
      ? '<path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="3"/>'
      : '<path d="M11 5 6 9H3v6h3l5 4V5Zm4 3a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>';
    listen.append(icon, document.createTextNode(label));
  }
  let listening = false;
  let autoTurnTimer;
  function updateAudioButton() {
    setAudioLabel(listening && !audio.paused ? 'Pause' : 'Listen', listening && !audio.paused);
    listen.setAttribute('aria-label', audio.paused ? 'Listen to this page' : 'Pause narration');
  }
  function playPage() {
    const source = '/assets/audio/classcue/page' + (current + 1) + '.mp3?v=20261204-revised';
    if (audio.getAttribute('src') !== source) audio.src = source;
    audio.playbackRate = Number(speed.value);
    audio.play().then(updateAudioButton).catch(() => {
      listening = false;
      setAudioLabel('Retry audio', false);
      listen.setAttribute('aria-label', 'Retry narration for this page');
    });
  }
  listen.addEventListener('click', () => {
    if (listening) {
      clearTimeout(autoTurnTimer);
      listening = false;
      audio.pause();
      updateAudioButton();
    } else {
      listening = true;
      if (audio.ended) audio.currentTime = 0;
      playPage();
    }
  });
  autoTurn.addEventListener('change', () => {
    if (!autoTurn.checked) { clearTimeout(autoTurnTimer); if (audio.ended) { listening = false; updateAudioButton(); } }
  });
  audio.addEventListener('ended', () => {
    if (listening && autoTurn.checked && current < slides.length - 1) {
      autoTurnTimer = setTimeout(() => {
        if (listening && autoTurn.checked) {
          if (slides[current].contains(document.activeElement)) listen.focus({preventScroll: true});
          show(current + 1, false);
        }
      }, 2000);
    } else {
      listening = false;
      updateAudioButton();
    }
  });
  audio.addEventListener('error', () => {
    listening = false;
    setAudioLabel('Retry audio', false);
    listen.setAttribute('aria-label', 'Retry narration for this page');
  });

  function fitPage() {
    const page = slides[current];
    page.style.transform = '';
    const available = main.clientHeight;
    const needed = Math.max(page.scrollHeight, page.getBoundingClientRect().height);
    if (needed > available) page.style.transform = 'scale(' + (available / needed) + ')';
  }
  window.addEventListener('resize', fitPage);
  window.addEventListener('load', fitPage);
  document.fonts.ready.then(fitPage);
  main.querySelectorAll('img, video').forEach(media => {
    media.addEventListener('load', fitPage);
    media.addEventListener('loadedmetadata', fitPage);
  });
  function render(index, focus = true) {
    const direction = index < current ? -1 : 1;
    clearTimeout(autoTurnTimer);
    audio.pause();
    audio.removeAttribute('src');
    current = Math.max(0, Math.min(index, slides.length - 1));
    slides.forEach((slide, i) => { slide.hidden = i !== current; });
    const active = slides[current];
    slides.forEach((slide, i) => slide.querySelectorAll('video').forEach(video => {
      if (i === current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && video.dataset.userPaused !== 'true') video.play().catch(() => {});
      else video.pause();
    }));
    backToCover.hidden = current === 0;
    previous.disabled = current === 0;
    next.disabled = current === slides.length - 1;
    position.textContent = 'Page ' + (current + 1) + ' of ' + slides.length;
    const heading = slides[current].querySelector('h1, h2');
    if (focus && heading) {
      heading.tabIndex = -1;
      heading.focus({preventScroll: true});
    }
    if (listening) playPage();
    else updateAudioButton();
    fitPage();
    window.scrollTo({top: 0, behavior: 'instant'});
  }
  function show(index, focus = true) {
    const target = Math.max(0, Math.min(index, slides.length - 1));
    const direction = target < current ? -1 : 1;
    main.querySelectorAll('.turning-leaf').forEach(leaf => leaf.remove());
    main.classList.remove('book-transition');
    render(target, focus);
    if (focus && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const leaf = document.createElement('div');
      leaf.className = 'turning-leaf ' + (direction > 0 ? 'turn-forward' : 'turn-back');
      leaf.setAttribute('aria-hidden', 'true');
      main.append(leaf);
      leaf.addEventListener('animationend', () => leaf.remove(), {once: true});
    }
  }
  previous.addEventListener('click', () => show(current - 1));
  next.addEventListener('click', () => show(current + 1));
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.target.closest('input, textarea, select, iframe, [contenteditable]')) return;
    if (event.key === 'ArrowRight') { event.preventDefault(); show(current + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); show(current - 1); }
  });
  function openHash() {
    if (!location.hash) return;
    let target;
    try { target = document.getElementById(decodeURIComponent(location.hash.slice(1))); } catch { return; }
    const index = slides.findIndex(slide => slide === target || slide.contains(target));
    if (index >= 0) show(index);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.getAttribute('href').slice(1));
    const index = slides.findIndex(slide => slide === target || slide.contains(target));
    if (index >= 0) { event.preventDefault(); history.pushState(null, '', link.getAttribute('href')); show(index); }
  });
  window.addEventListener('hashchange', openHash);
  let touchStart = null;
  main.addEventListener('touchstart', event => {
    if (event.target.closest('iframe, input, textarea, button, a')) return;
    const touch = event.changedTouches[0];
    touchStart = {x: touch.clientX, y: touch.clientY};
  }, {passive: true});
  main.addEventListener('touchend', event => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      show(current + (dx < 0 ? 1 : -1));
    }
  }, {passive: true});
  main.addEventListener('touchcancel', () => { touchStart = null; });
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  main.querySelectorAll('video').forEach(video => {
    video.removeAttribute('autoplay');
    if (motionPreference.matches) video.pause();
    // Keep the existing appearance while making the animation a named playback toggle.
    video.controls = false;
    video.tabIndex = 0;
    video.setAttribute('role', 'button');
    function updateVideoLabel() {
      video.setAttribute('aria-label', (video.paused ? 'Play' : 'Pause') + ' student check-in animation');
      video.setAttribute('aria-pressed', String(!video.paused));
    }
    function toggleVideo() {
      if (video.paused) video.play().catch(() => {});
      else video.pause();
    }
    video.addEventListener('click', toggleVideo);
    video.addEventListener('keydown', event => {
      if (event.key === ' ' || event.key === 'Enter') {
        event.preventDefault();
        event.stopPropagation();
        toggleVideo();
      }
    });
    video.addEventListener('play', updateVideoLabel);
    video.addEventListener('pause', updateVideoLabel);
    updateVideoLabel();
    video.addEventListener('pause', () => {
      if (slides[current].contains(video) && !video.ended) video.dataset.userPaused = 'true';
    });
    video.addEventListener('play', () => { video.dataset.userPaused = 'false'; });
  });
  motionPreference.addEventListener('change', event => {
    if (event.matches) main.querySelectorAll('video').forEach(video => video.pause());
  });
  document.body.classList.add('slide-mode');
  show(0, false);
  openHash();
})();
