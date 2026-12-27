/* Lightbox */
const lightbox = document.querySelector('.lightbox');
const triggers = [...document.querySelectorAll('[data-lightbox]')];
const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');
let currentImage = 0;
let imageTrigger = null;

function resolveTriggerSrc(trigger) {
  if (darkScheme.matches && trigger.dataset.darkImage) return trigger.dataset.darkImage;
  const source = trigger.querySelector('img');
  return trigger.dataset.image || source?.currentSrc || source?.src || trigger.getAttribute('href');
}

function showImage(index) {
  if (!lightbox || !triggers.length) return;
  currentImage = (index + triggers.length) % triggers.length;
  const trigger = triggers[currentImage];
  const source = trigger.querySelector('img');
  const image = lightbox.querySelector('img');
  const src = resolveTriggerSrc(trigger);
  image.src = src;
  image.alt = trigger.dataset.alt || source?.alt || '';
  image.width = Number(source?.getAttribute('width')) || 1920;
  image.height = Number(source?.getAttribute('height')) || 1080;
  lightbox.querySelector('.image-count').textContent = `${currentImage + 1} / ${triggers.length}`;
  lightbox.querySelector('.lightbox-footer p').textContent = trigger.dataset.caption || '';
  lightbox.querySelector('.original-image').href = src;
}

triggers.forEach((trigger, index) => {
  trigger.addEventListener('click', event => {
    event.preventDefault();
    imageTrigger = trigger;
    showImage(index);
    lightbox.showModal();
  });
});

lightbox?.querySelector('.close-image')?.addEventListener('click', () => lightbox.close());
lightbox?.querySelector('.previous-image')?.addEventListener('click', () => showImage(currentImage - 1));
lightbox?.querySelector('.next-image')?.addEventListener('click', () => showImage(currentImage + 1));
lightbox?.addEventListener('keydown', event => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  showImage(currentImage + (event.key === 'ArrowRight' ? 1 : -1));
});
lightbox?.addEventListener('click', event => {
  if (event.target !== lightbox) return;
  const rect = lightbox.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
    lightbox.close();
  }
});
lightbox?.addEventListener('close', () => imageTrigger?.focus({ preventScroll: true }));

/* Interactive Umbratic parallel worktrees & blind review scene */

// The film plays silently while it is on screen. With reduced motion it waits for the button.
const film = document.querySelector('[data-film]');
if (film) {
  const video = film.querySelector('video');
  const toggle = film.querySelector('.film-toggle');
  let wanted = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seen = false;

  const update = () => {
    toggle.classList.toggle('is-playing', wanted);
    toggle.setAttribute('aria-label', wanted ? 'Pause the film' : 'Play the film');
    if (!wanted || !seen) {
      video.pause();
      return;
    }
    if (!video.src) video.src = window.matchMedia('(max-width: 720px)').matches ? video.dataset.tall : video.dataset.wide;
    video.play().catch(error => {
      // The browser refused to autoplay: leave the picture up and offer the button.
      if (error.name === 'NotAllowedError') { wanted = false; update(); }
    });
  };

  video.addEventListener('playing', () => film.classList.add('is-started'));
  toggle.addEventListener('click', () => { wanted = !wanted; seen = true; update(); });
  toggle.hidden = false;
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; update(); }, { threshold: 0.25 }).observe(film);
}
