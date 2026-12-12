const track = document.querySelector('.album-track');
const controls = document.querySelector('.album-controls');
const position = controls.querySelector('.album-position');
const slides = Array.from(track.children);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let selected = 0;
let queuedSteps = 0;
let animations = [];

function displayPhoto(index) {
  selected = index;
  slides[selected].hidden = false;
  slides[selected].setAttribute('aria-hidden', 'false');
  const caption = slides[selected].querySelector('figcaption').textContent;
  position.textContent = 'Photo ' + (selected + 1) + ' of ' + slides.length + '. ' + caption;
}

function advance() {
  const step = Math.sign(queuedSteps);
  queuedSteps -= step;
  const outgoing = slides[selected];
  outgoing.setAttribute('aria-hidden', 'true');
  displayPhoto((selected + step + slides.length) % slides.length);
  const incoming = slides[selected];

  if (reducedMotion.matches || !track.animate) {
    outgoing.hidden = true;
    if (queuedSteps) advance();
    return;
  }

  // Dissolve the new photo over an opaque backdrop so the frame never dims.
  // The pan follows the requested direction, even across the last/first boundary.
  const duration = queuedSteps ? 245 : 560;
  const pan = { duration, easing: 'cubic-bezier(.32,.08,.22,1)', fill: 'both' };
  const reveal = incoming.querySelector('img').animate([
    { opacity: 0, transform: 'translateX(' + step * 6 + '%) scale(1.13)' },
    { opacity: 1, transform: 'none' }
  ], pan);
  const drift = outgoing.querySelector('img').animate([
    { transform: 'none' },
    { transform: 'translateX(' + step * -4 + '%) scale(1.09)' }
  ], pan);
  const oldCaption = outgoing.querySelector('figcaption').animate(
    [{ opacity: 1 }, { opacity: 0 }], { duration: duration * .32, fill: 'both' }
  );
  const newCaption = incoming.querySelector('figcaption').animate([
    { opacity: 0, transform: 'translateX(' + step * 10 + 'px)' },
    { opacity: 1, transform: 'none' }
  ], { delay: duration * .35, duration: duration * .65, easing: 'ease-out', fill: 'both' });

  animations = [reveal, drift, oldCaption, newCaption];
  reveal.onfinish = () => {
    outgoing.hidden = true;
    for (const animation of animations) animation.cancel();
    animations = [];
    if (queuedSteps) advance();
  };
}

function move(step) {
  queuedSteps += step;
  if (!animations.length) {
    advance();
    return;
  }
  // A burst of taps should catch up promptly, without replaying entire laps.
  if (Math.abs(queuedSteps) > slides.length) queuedSteps %= slides.length;
  for (const animation of animations) animation.playbackRate = 2.3;
}

for (const slide of slides) slide.hidden = true;
track.classList.add('is-looping');
displayPhoto(0);
controls.hidden = false;
for (const button of controls.querySelectorAll('button')) {
  button.addEventListener('click', () => move(Number(button.dataset.step)));
}
track.closest('.album').addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  move(event.key === 'ArrowRight' ? 1 : -1);
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) {
    for (const animation of animations) animation.finish();
  }
});

let gesture;
track.addEventListener('dragstart', event => event.preventDefault());
track.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
  track.setPointerCapture(event.pointerId);
});
track.addEventListener('lostpointercapture', event => {
  if (gesture?.id === event.pointerId) gesture = null;
});
track.addEventListener('pointerup', event => {
  if (gesture?.id !== event.pointerId) return;
  const dx = event.clientX - gesture.x;
  const dy = event.clientY - gesture.y;
  gesture = null;
  if (Math.abs(dx) > Math.max(Math.abs(dy), Math.min(48, track.clientWidth * .1))) {
    move(dx < 0 ? 1 : -1);
  }
});

// A horizontal trackpad swipe can emit many wheel events as it coasts.
let wheelDistance = 0;
let wheelTimer;
track.addEventListener('wheel', event => {
  if (event.ctrlKey || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
  event.preventDefault();
  clearTimeout(wheelTimer);
  wheelTimer = setTimeout(() => { wheelDistance = 0; }, 160);
  if (Math.abs(wheelDistance) >= 28) return;
  wheelDistance += event.deltaX;
  if (Math.abs(wheelDistance) >= 28) move(Math.sign(wheelDistance));
}, { passive: false });

if (!reducedMotion.matches && 'IntersectionObserver' in window) {
  const entrances = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-arriving');
      entrances.unobserve(entry.target);
    }
  });
  for (const section of document.querySelectorAll('.home-events-inner, .window-layout')) {
    entrances.observe(section);
  }
}
