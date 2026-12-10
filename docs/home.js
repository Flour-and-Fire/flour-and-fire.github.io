const track = document.querySelector('.album-track');
const controls = document.querySelector('.album-controls');
const position = controls.querySelector('.album-position');
const slides = Array.from(track.children);
let selected = 0;
let trackWidth = track.clientWidth;
let settleTimer;

function selectPhoto(index) {
  selected = index;
  position.textContent = 'Photo ' + (index + 1) + ' of ' + slides.length;
}

function goTo(index) {
  clearTimeout(settleTimer);
  selectPhoto((index + slides.length) % slides.length);
  track.scrollTo({ left: slides[selected].offsetLeft });
}

function alignAfterResize() {
  if (track.clientWidth === trackWidth) return;
  trackWidth = track.clientWidth;
  clearTimeout(settleTimer);
  track.scrollTo({ left: slides[selected].offsetLeft, behavior: 'instant' });
}

controls.hidden = false;
for (const button of controls.querySelectorAll('button')) {
  button.addEventListener('click', () => goTo(selected + Number(button.dataset.step)));
}
track.addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  goTo(selected + (event.key === 'ArrowRight' ? 1 : -1));
});
track.addEventListener('scroll', () => {
  alignAfterResize();
  clearTimeout(settleTimer);
  settleTimer = setTimeout(() => {
    const visible = Math.round(track.scrollLeft / track.clientWidth);
    const index = Math.max(0, Math.min(visible, slides.length - 1));
    if (index !== selected) selectPhoto(index);
  }, 120);
}, { passive: true });

new ResizeObserver(alignAfterResize).observe(track);
