(() => {
  if (typeof document.startViewTransition !== "function") return;

  const page = document.querySelector(".story-page");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  document.documentElement.classList.add("story-transitions");
  let currentTransition;

  page.addEventListener("click", (event) => {
    const link = event.target.closest("a[href^='#']");
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || reducedMotion.matches) return;

    const destination = document.getElementById(link.hash.slice(1));
    if (!destination || !destination.matches(".profile, .story-choices")) return;
    event.preventDefault();

    currentTransition?.skipTransition();
    page.querySelector(".story-morph-name")?.classList.remove("story-morph-name");
    const cardName = link.querySelector(".choice-name");
    const heading = destination.querySelector("h2");
    if (cardName && heading) cardName.classList.add("story-morph-name");

    const transition = document.startViewTransition(() => {
      if (transition !== currentTransition) return;
      if (location.hash !== link.hash) location.hash = link.hash;
      destination.focus({ preventScroll: true });
      destination.scrollIntoView({ block: "start", behavior: "instant" });
      if (cardName && heading) {
        cardName.classList.remove("story-morph-name");
        heading.classList.add("story-morph-name");
      }
    });
    currentTransition = transition;
    // A second selection can cancel the first snapshot before it is ready.
    transition.ready.catch((error) => {
      if (error.name !== "AbortError") console.warn("Story transition unavailable.", error);
    });
    transition.finished.finally(() => {
      if (currentTransition !== transition) return;
      page.querySelector(".story-morph-name")?.classList.remove("story-morph-name");
      currentTransition = undefined;
    });
  });
})();
