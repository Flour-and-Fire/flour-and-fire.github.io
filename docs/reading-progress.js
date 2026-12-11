(() => {
  const bar = document.createElement("progress");
  bar.className = "reading-progress";
  bar.max = 100;
  bar.value = 0;
  bar.hidden = true;
  bar.setAttribute("aria-label", "Page scroll progress");
  document.body.prepend(bar);

  const page = document.scrollingElement;
  let pending = false;

  function update() {
    pending = false;
    const distance = page.scrollHeight - document.documentElement.clientHeight;
    bar.hidden = distance <= 1;
    if (!bar.hidden) {
      bar.value = Math.min(100, Math.max(0, 100 * page.scrollTop / distance));
    }
  }

  function scheduleUpdate() {
    if (!pending) {
      pending = true;
      requestAnimationFrame(update);
    }
  }

  window.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate);
  window.addEventListener("hashchange", scheduleUpdate);
  window.addEventListener("pageshow", scheduleUpdate);
  new ResizeObserver(scheduleUpdate).observe(document.body);
  update();
})();
