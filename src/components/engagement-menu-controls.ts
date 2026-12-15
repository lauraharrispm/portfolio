const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));

// The controller is scoped to this section. Its cleanup also runs when React
// remounts effects in development, so no scroll or document handlers accumulate.
export function setupEngagementMenu(section: HTMLElement) {
  const menu = section.querySelector<HTMLElement>("[data-menu]")!;
  const panels = [...section.querySelectorAll<HTMLElement>("[data-menu-panel]")];
  const dots = [...section.querySelectorAll<HTMLButtonElement>("[data-menu-dot]")];
  const marks = [...section.querySelectorAll<HTMLButtonElement>("[data-menu-mark]")];
  const stage = section.querySelector<HTMLElement>("[data-menu-stage]")!;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 900px)");
  const cleanup: (() => void)[] = [];
  const listen = (target: EventTarget, type: string, handler: EventListener, options?: AddEventListenerOptions) => {
    target.addEventListener(type, handler, options);
    cleanup.push(() => target.removeEventListener(type, handler, options));
  };
  let current: { button: HTMLButtonElement; pop: HTMLElement } | null = null;
  let pinnedExample = false;
  let quietFocus = false;
  let pointerType = "";
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let openingTimer: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  let opened = false;
  let observer: IntersectionObserver | undefined;
  let selected = 0;
  const navHeight = () => parseFloat(getComputedStyle(section).getPropertyValue("--nav-height")) || 64;

  function hide(refocus = false) {
    clearTimeout(hideTimer);
    if (!current) return;
    const { button, pop } = current;
    pop.removeAttribute("data-open");
    button.setAttribute("aria-expanded", "false");
    button.closest("[data-menu-panel]")?.removeAttribute("data-lift");
    current = null;
    pinnedExample = false;
    if (refocus) {
      quietFocus = true;
      button.focus({ preventScroll: true });
      quietFocus = false;
    }
  }

  function place(button: HTMLButtonElement, pop: HTMLElement) {
    const host = pop.offsetParent as HTMLElement;
    const hostBox = host.getBoundingClientRect();
    const buttonBox = button.getBoundingClientRect();
    const innerBox = button.closest("[data-menu-inner]")!.getBoundingClientRect();
    const width = pop.offsetWidth;
    const height = pop.offsetHeight;
    const minX = Math.max(innerBox.left + 12, 16);
    const maxX = Math.min(innerBox.right - 12 - width, innerWidth - 16 - width);
    const x = clamp(buttonBox.left + buttonBox.width / 2 - width / 2, minX, Math.max(minX, maxX));
    let y = buttonBox.bottom + 10;
    const bottom = Math.min(innerBox.bottom - 12, innerHeight - 12);
    if (y + height > bottom) y = Math.max(navHeight() + 8, innerBox.top + 8, buttonBox.top - 10 - height);
    pop.style.left = `${x - hostBox.left}px`;
    pop.style.top = `${y - hostBox.top}px`;
  }

  function show(button: HTMLButtonElement) {
    clearTimeout(hideTimer);
    if (current?.button === button) return;
    hide();
    const pop = section.querySelector<HTMLElement>(`#${button.getAttribute("aria-controls")}`)!;
    button.closest("[data-menu-panel]")?.setAttribute("data-lift", "");
    place(button, pop);
    pop.setAttribute("data-open", "");
    button.setAttribute("aria-expanded", "true");
    current = { button, pop };
  }

  function hideLater() {
    if (pinnedExample) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (!pinnedExample) hide(); }, 220);
  }

  for (const button of marks) {
    const pop = section.querySelector<HTMLElement>(`#${button.getAttribute("aria-controls")}`)!;
    listen(button, "pointerenter", (event) => { if ((event as PointerEvent).pointerType === "mouse") show(button); });
    listen(button, "pointerleave", (event) => { if ((event as PointerEvent).pointerType === "mouse") hideLater(); });
    listen(button, "pointerdown", (event) => { pointerType = (event as PointerEvent).pointerType; });
    listen(button, "keydown", () => { pointerType = ""; });
    listen(button, "focus", () => { if (!quietFocus) show(button); });
    listen(button, "click", (event) => {
      event.stopPropagation();
      if (pointerType === "mouse") return;
      if (current?.button === button && pinnedExample) hide();
      else { show(button); pinnedExample = true; }
    });
    listen(pop, "pointerenter", () => clearTimeout(hideTimer));
    listen(pop, "pointerleave", hideLater);
    listen(pop, "click", (event) => {
      event.stopPropagation();
      if ((event.target as HTMLElement).closest("a")) hide();
    });
    const onFocusOut = (event: Event) => {
      const next = (event as FocusEvent).relatedTarget as Node | null;
      if (next && (next === button || pop.contains(next))) return;
      if (current?.button === button && !button.matches(":hover") && !pop.matches(":hover")) hide();
    };
    listen(button, "focusout", onFocusOut);
    listen(pop, "focusout", onFocusOut);
  }
  listen(document, "click", () => hide());
  listen(document, "keydown", (event) => {
    if ((event as KeyboardEvent).key === "Escape" && current) { event.preventDefault(); hide(true); }
  });

  function finishOpening() {
    clearTimeout(openingTimer);
    section.removeAttribute("data-folded");
    section.removeAttribute("data-opening");
    panels.forEach(panel => { panel.inert = false; });
  }
  function open() {
    if (opened) return;
    opened = true;
    section.setAttribute("data-opening", "");
    openingTimer = setTimeout(finishOpening, 2000);
    observer?.disconnect();
  }
  function observeOpening() {
    observer?.disconnect();
    if (opened || reduce.matches || mobile.matches) { finishOpening(); return; }
    section.setAttribute("data-folded", "");
    // Nothing printed inside the closed menu should be a hidden tab stop.
    panels.forEach(panel => { panel.inert = true; });
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= .85 || (entry.isIntersecting && entry.boundingClientRect.top < innerHeight * .15)) open();
      }
    }, { threshold: [0, .25, .5, .75, .85, 1] });
    observer.observe(menu);
  }

  function select(index: number) {
    selected = index;
    dots.forEach((dot, i) => dot.setAttribute("aria-current", i === index ? "true" : "false"));
    panels.forEach((panel, i) => { panel.inert = mobile.matches && i !== index; });
  }
  function targetLeft(index: number) {
    const panel = panels[index];
    return Math.max(0, panel.offsetLeft - (stage.clientWidth - panel.offsetWidth) / 2);
  }
  function goTo(index: number, animate = true) {
    if (!mobile.matches) return;
    hide();
    stage.scrollTo({ left: targetLeft(index), top: 0, behavior: animate && !reduce.matches ? "smooth" : "auto" });
    if (!animate || reduce.matches) select(index);
  }
  function render() {
    frame = 0;
    if (!mobile.matches) return;
    const nearest = panels.reduce((best, _panel, index) =>
      Math.abs(targetLeft(index) - stage.scrollLeft) < Math.abs(targetLeft(best) - stage.scrollLeft) ? index : best, 0);
    select(nearest);
  }
  // Only this local scroll container drives the carousel. Vertical page scroll
  // stays native and never changes courses or pins the menu to the viewport.
  listen(stage, "scroll", () => {
    hide();
    if (!frame) frame = requestAnimationFrame(render);
  }, { passive: true });
  listen(stage, "keydown", (event) => {
    if (event.target !== stage || !mobile.matches) return;
    const key = (event as KeyboardEvent).key;
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
    event.preventDefault();
    goTo(key === "Home" ? 0 : key === "End" ? 2 : clamp(selected + (key === "ArrowRight" ? 1 : -1), 0, 2));
  });
  for (const [index, dot] of dots.entries()) {
    listen(dot, "click", () => goTo(index));
    listen(dot, "keydown", (event) => {
      const key = (event as KeyboardEvent).key;
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(key)) return;
      event.preventDefault();
      const target = key === "Home" ? 0 : key === "End" ? 2 : clamp(index + (key === "ArrowRight" ? 1 : -1), 0, 2);
      dots[target].focus({ preventScroll: true });
      goTo(target);
    });
  }
  function configure() {
    hide();
    finishOpening();
    section.toggleAttribute("data-carousel", mobile.matches);
    if (mobile.matches) {
      stage.setAttribute("role", "region");
      stage.setAttribute("aria-roledescription", "carousel");
      stage.setAttribute("aria-labelledby", "menu-heading");
      stage.tabIndex = 0;
    } else {
      for (const name of ["role", "aria-roledescription", "aria-labelledby", "tabindex"]) stage.removeAttribute(name);
      stage.scrollLeft = 0;
    }
    observeOpening();
    if (mobile.matches) goTo(selected, false);
  }
  listen(window, "resize", configure);
  listen(mobile, "change", configure);
  listen(reduce, "change", configure);
  configure();
  let disposed = false;
  void document.fonts.ready.then(() => { if (!disposed) configure(); });

  return () => {
    disposed = true;
    cleanup.forEach(dispose => dispose());
    observer?.disconnect();
    clearTimeout(hideTimer);
    clearTimeout(openingTimer);
    cancelAnimationFrame(frame);
    hide();
    finishOpening();
    section.removeAttribute("data-carousel");
    for (const name of ["role", "aria-roledescription", "aria-labelledby", "tabindex"]) stage.removeAttribute(name);
  };
}
