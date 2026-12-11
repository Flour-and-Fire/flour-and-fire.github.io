(() => {
  const nav = document.querySelector(".masthead .site-nav");
  if (!nav) return;

  const header = nav.closest("header");
  const compact = window.matchMedia("(max-width: 56rem)");
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "navigation-toggle";
  nav.id = "main-navigation";
  toggle.setAttribute("aria-controls", nav.id);
  const icon = document.createElement("span");
  icon.className = "navigation-icon";
  icon.setAttribute("aria-hidden", "true");
  toggle.append(icon, "Explore");
  nav.before(toggle);

  function setOpen(open) {
    toggle.setAttribute("aria-expanded", String(open));
    nav.hidden = compact.matches && !open;
  }

  function resize() {
    const active = document.activeElement;
    toggle.hidden = !compact.matches;
    setOpen(false);
    if (compact.matches && nav.contains(active)) toggle.focus();
    if (!compact.matches && active === toggle) nav.querySelector("a").focus();
  }

  toggle.addEventListener("click", () => setOpen(nav.hidden));
  header.addEventListener("keydown", event => {
    if (event.key === "Escape" && compact.matches && !nav.hidden) {
      setOpen(false);
      toggle.focus();
    }
  });
  document.addEventListener("click", event => {
    if (!header.contains(event.target) && compact.matches && !nav.hidden) setOpen(false);
  });
  compact.addEventListener("change", resize);
  resize();
})();
