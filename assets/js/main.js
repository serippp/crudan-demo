'use strict';

const root = document.documentElement;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const inMobileLayout = matchMedia('(max-width: 680px)');

const menu = document.querySelector('#menu');
const menuToggle = document.querySelector('.menu-toggle');
function setMenu(open) {
  menu.classList.toggle('open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
}
menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
menu.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false);
    menuToggle.focus();
  }
});
root.classList.add('has-js');

const heroVideo = document.querySelector('.hero-video');
const motionToggle = document.querySelector('.motion-toggle');
let visitorPaused = false;
let heroVisible = true;
heroVideo.muted = true;

function showVideoControl(paused) {
  motionToggle.setAttribute('aria-pressed', String(paused));
  motionToggle.setAttribute('aria-label', paused ? 'Reproduzir vídeo de abertura' : 'Pausar vídeo de abertura');
}
function playHero() {
  if (!heroVideo.src) heroVideo.src = heroVideo.dataset.src;
  heroVideo.play().catch(() => {
    heroVideo.classList.remove('is-playing');
    if (!visitorPaused && !document.hidden && heroVisible && !reducedMotion.matches) {
      motionToggle.hidden = false;
      showVideoControl(true);
    }
  });
}
heroVideo.addEventListener('playing', () => {
  heroVideo.classList.add('is-playing');
  motionToggle.hidden = false;
  showVideoControl(false);
});
heroVideo.addEventListener('error', () => {
  heroVideo.classList.remove('is-playing');
  motionToggle.hidden = true;
});
motionToggle.addEventListener('click', () => {
  visitorPaused = !heroVideo.paused;
  if (visitorPaused) {
    heroVideo.pause();
    showVideoControl(true);
  } else {
    playHero();
  }
});
function updateHeroPlayback() {
  if (reducedMotion.matches) {
    heroVideo.pause();
    heroVideo.classList.remove('is-playing');
    motionToggle.hidden = true;
  } else if (document.hidden || !heroVisible) {
    heroVideo.pause();
  } else if (!visitorPaused) {
    playHero();
  }
}
document.addEventListener('visibilitychange', updateHeroPlayback);
reducedMotion.addEventListener('change', updateHeroPlayback);
if ('IntersectionObserver' in window) {
  const visibility = new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    updateHeroPlayback();
  }, { threshold: .12 });
  visibility.observe(heroVideo);
} else {
  updateHeroPlayback();
}

if (!reducedMotion.matches) {
  const intro = document.querySelector('.intro');
  if (!location.hash && window.scrollY < 15) {
    root.classList.add('entering');
    intro.classList.add('active');
    intro.addEventListener('animationend', (event) => {
      if (event.target === intro) intro.classList.remove('active');
    });
  }
}

if ('IntersectionObserver' in window && typeof Element.prototype.animate === 'function') {
  const revealObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const element = entry.target;
      revealObserver.unobserve(element);
      if (reducedMotion.matches) continue;
      if (element.classList.contains('wipe')) {
        element.classList.add('wiping');
        element.addEventListener('animationend', () => element.classList.remove('wiping'), { once: true });
        continue;
      }
      const parts = element.matches('.service-row') ? Array.from(element.children)
        : element.matches('.process-list') ? Array.from(element.children)
        : [element.querySelector('h2') || element];
      parts.forEach((part, index) => {
        part.animate([
          { opacity: .35, transform: 'translateY(17px)' },
          { opacity: 1, transform: 'translateY(0)' },
        ], { duration: 460, delay: index * 58, easing: 'cubic-bezier(.22,.65,.23,1)' });
      });
    }
  }, { threshold: .13 });
  document.querySelectorAll('.reveal, .wipe').forEach((element) => revealObserver.observe(element));
}

const progress = document.querySelector('.progress');
const steamLines = document.querySelector('.steam-lines');
let painting = false;
function paintScroll() {
  const maxScroll = root.scrollHeight - window.innerHeight;
  progress.style.transform = 'scaleX(' + (maxScroll > 0 ? window.scrollY / maxScroll : 0) + ')';
  if (!reducedMotion.matches && !inMobileLayout.matches) {
    const top = steamLines.getBoundingClientRect().top;
    if (top > -300 && top < window.innerHeight + 280) {
      steamLines.style.transform = 'translateY(' + Math.round((window.innerHeight / 2 - top) * .04) + 'px)';
    }
  }
  painting = false;
}
window.addEventListener('scroll', () => {
  if (!painting) {
    painting = true;
    requestAnimationFrame(paintScroll);
  }
}, { passive: true });
window.addEventListener('resize', paintScroll);
paintScroll();

const form = document.querySelector('#formulario');
const serviceSelect = document.querySelector('#servico');
const files = document.querySelector('#fotografias');
const filenames = document.querySelector('#ficheiros');
const formStatus = document.querySelector('#form-status');
form.addEventListener('submit', (event) => {
  event.preventDefault();
  formStatus.hidden = false;
  formStatus.focus({ preventScroll: true });
});
form.querySelector('button[type="submit"]').disabled = false;
files.addEventListener('change', () => {
  const selected = Array.from(files.files);
  const error = selected.length > 3 ? 'Selecione até três fotografias.'
    : selected.some((file) => file.type && !file.type.startsWith('image/')) ? 'Selecione ficheiros de imagem.' : '';
  files.setCustomValidity(error);
  filenames.textContent = error || selected.map((file) => file.name).join(', ') || 'Nenhum ficheiro selecionado.';
});
document.querySelectorAll('[data-service]').forEach((link) => {
  link.addEventListener('click', () => {
    serviceSelect.value = link.dataset.service;
    formStatus.hidden = true;
  });
});

const dialog = document.querySelector('#media-dialog');
if (typeof dialog.showModal === 'function') {
  const gallery = Array.from(document.querySelectorAll('[data-gallery]'));
  const mediaArea = dialog.querySelector('.dialog-media');
  const caption = dialog.querySelector('#media-caption');
  const close = dialog.querySelector('.dialog-close');
  const previous = dialog.querySelector('.dialog-prev');
  const next = dialog.querySelector('.dialog-next');
  let activeIndex = -1;
  let opener;
  function renderMedia(link) {
    const isVideo = link.hasAttribute('data-video');
    const item = document.createElement(isVideo ? 'video' : 'img');
    item.src = link.href;
    if (isVideo) {
      item.poster = link.dataset.poster;
      item.controls = true;
      item.playsInline = true;
      item.preload = 'metadata';
      item.setAttribute('aria-label', link.dataset.caption);
    } else {
      item.alt = link.querySelector('img').alt;
    }
    caption.textContent = link.dataset.caption;
    previous.hidden = isVideo;
    next.hidden = isVideo;
    mediaArea.replaceChildren(item);
    if (isVideo) item.play().catch(() => {});
  }
  function changeImage(step) {
    activeIndex = (activeIndex + step + gallery.length) % gallery.length;
    renderMedia(gallery[activeIndex]);
  }
  document.querySelectorAll('[data-gallery], [data-video]').forEach((link) => {
    link.addEventListener('click', (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      activeIndex = gallery.indexOf(link);
      dialog.showModal();
      renderMedia(link);
      close.focus({ preventScroll: true });
    });
  });
  close.addEventListener('click', () => dialog.close());
  previous.addEventListener('click', () => changeImage(-1));
  next.addEventListener('click', () => changeImage(1));
  dialog.addEventListener('click', (event) => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right
      || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });
  dialog.addEventListener('keydown', (event) => {
    if (activeIndex === -1) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      changeImage(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  dialog.addEventListener('close', () => {
    mediaArea.querySelector('video')?.pause();
    mediaArea.replaceChildren();
    opener?.focus({ preventScroll: true });
  });
}

