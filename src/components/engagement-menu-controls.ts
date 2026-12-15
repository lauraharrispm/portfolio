const HOLD_ENDS = [0.22, 0.61];
const HOLD_STARTS = [0.39, 0.78];
const CENTERS = [0.11, 0.5, 0.89];
const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
const ease = (t: number) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function menuPosition(progress: number) {
  if (progress <= HOLD_ENDS[0]) return 0;
  if (progress < HOLD_STARTS[0]) return ease((progress - HOLD_ENDS[0]) / (HOLD_STARTS[0] - HOLD_ENDS[0]));
  if (progress <= HOLD_ENDS[1]) return 1;
  if (progress < HOLD_STARTS[1]) return 1 + ease((progress - HOLD_ENDS[1]) / (HOLD_STARTS[1] - HOLD_ENDS[1]));
  return 2;
}

// The controller is scoped to this section. Its cleanup also runs when React
// remounts effects in development, so no scroll or document handlers accumulate.
export function setupEngagementMenu(section: HTMLElement) {
  const menu = section.querySelector<HTMLElement>("[data-menu]")!;
  const panels = [...section.querySelectorAll<HTMLElement>("[data-menu-panel]")];
  const dots = [...section.querySelectorAll<HTMLButtonElement>("[data-menu-dot]")];
  const marks = [...section.querySelectorAll<HTMLButtonElement>("[data-menu-mark]")];
  const pinbox = section.querySelector<HTMLElement>("[data-menu-pinbox]")!;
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
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  let openingTimer: ReturnType<typeof setTimeout> | undefined;
  let frame = 0;
  let opened = false;
  let observer: IntersectionObserver | undefined;
  let position = 0;
  let lastRest = -1;
  let autoTarget: number | null = null;
  let shortViewport = false;
  let navigating = false;
  const navHeight = () => parseFloat(getComputedStyle(section).getPropertyValue("--nav-height")) || 64;
  const isPinned = () => mobile.matches && !reduce.matches && !shortViewport;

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

  function geometry() {
    return {
      top: section.getBoundingClientRect().top + scrollY - navHeight(),
      // Measure the natural sticky box so its entry and release retain the
      // same section spacing as the rest of the mobile page.
      length: Math.max(1, section.offsetHeight - pinbox.offsetHeight),
    };
  }
  function progress() { const g = geometry(); return (scrollY - g.top) / g.length; }
  function resetPanels() {
    section.removeAttribute("data-pinned");
    menu.style.removeProperty("transform");
    panels.forEach(panel => {
      panel.style.removeProperty("transform");
      panel.style.removeProperty("transform-origin");
      panel.querySelector<HTMLElement>("[data-menu-face]")?.style.removeProperty("--shade");
      panel.inert = false;
    });
  }
  function render() {
    frame = 0;
    if (!isPinned()) return;
    section.setAttribute("data-pinned", "");
    const p = progress();
    position = menuPosition(clamp(p));
    menu.style.transform = `translateX(${-position * panels[0].offsetWidth}px)`;
    panels.forEach((panel, index) => {
      const distance = clamp(index - position, -1, 1);
      panel.style.transformOrigin = distance > 0 ? "0 50%" : "100% 50%";
      panel.style.transform = `rotateY(${distance * 28}deg)`;
      panel.querySelector<HTMLElement>("[data-menu-face]")!.style.setProperty("--shade", String(Math.min(1, Math.abs(distance) * 1.3)));
      // Offscreen panels are not extra invisible tab stops. The course buttons
      // provide keyboard and screen reader access to every panel.
      panel.inert = Math.abs(index - position) > .02;
    });
    const nearest = Math.round(position);
    dots.forEach((dot, index) => dot.setAttribute("aria-current", index === nearest ? "true" : "false"));
    if (current && Math.abs(position - Number(current.button.closest<HTMLElement>("[data-menu-panel]")!.dataset.menuPanel)) > .02) hide();
  }
  function goTo(index: number) {
    if (!isPinned()) return;
    hide();
    autoTarget = index;
    lastRest = index;
    const g = geometry();
    window.scrollTo({ top: g.top + CENTERS[index] * g.length, behavior: "smooth" });
  }
  function settle() {
    if (!isPinned()) return;
    const p = progress();
    const next = Math.round(menuPosition(clamp(p)));
    if (navigating) {
      navigating = false;
      autoTarget = null;
      lastRest = p <= 0 ? -1 : p >= 1 ? 3 : next;
      return;
    }
    if (autoTarget !== null) {
      autoTarget = null;
      lastRest = next;
      return;
    }
    // A touch/wheel flick can cross several hold bands in one event. Require
    // a rest on Mains before continuing in either direction through the menu.
    if ((lastRest <= 0 && p >= HOLD_STARTS[1]) || (lastRest >= 2 && p <= HOLD_ENDS[0])) {
      goTo(1);
      return;
    }
    if (p <= 0 || p >= 1) { lastRest = p <= 0 ? -1 : 3; return; }
    if ((p > HOLD_ENDS[0] && p < HOLD_STARTS[0]) || (p > HOLD_ENDS[1] && p < HOLD_STARTS[1])) goTo(next);
    else lastRest = next;
  }
  function onScroll() {
    if (!isPinned()) return;
    if (!frame) frame = requestAnimationFrame(render);
    clearTimeout(settleTimer);
    settleTimer = setTimeout(settle, 140);
  }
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
  // A new gesture can interrupt a dot-triggered smooth scroll.
  for (const type of ["wheel", "touchstart"]) listen(window, type, () => { autoTarget = null; }, { passive: true });
  // Site navigation and case-study deep links must not be mistaken for a
  // fast scroll gesture and pulled back into the pinned menu.
  listen(document, "click", (event) => {
    if ((event.target as HTMLElement).closest('a[href^="#"]')) navigating = true;
  });
  listen(window, "hashchange", () => { navigating = true; });

  function configure() {
    hide();
    finishOpening();
    resetPanels();
    shortViewport = false;
    if (mobile.matches && !reduce.matches) {
      section.setAttribute("data-pinned", "");
      // On short displays or enlarged text, preserve readable, reachable copy
      // using the same plain stack as the reduced-motion fallback.
      shortViewport = pinbox.scrollHeight > innerHeight - navHeight() + 2;
      if (shortViewport) resetPanels();
      else lastRest = Math.round(menuPosition(clamp(progress())));
    }
    observeOpening();
    if (isPinned()) render();
  }
  listen(window, "scroll", onScroll, { passive: true });
  listen(window, "resize", configure);
  listen(mobile, "change", configure);
  listen(reduce, "change", configure);
  configure();
  // Webfont arrival can change the minimum height of the pinned menu.
  let disposed = false;
  void document.fonts.ready.then(() => { if (!disposed) configure(); });

  return () => {
    disposed = true;
    cleanup.forEach(dispose => dispose());
    observer?.disconnect();
    clearTimeout(hideTimer);
    clearTimeout(settleTimer);
    clearTimeout(openingTimer);
    cancelAnimationFrame(frame);
    hide();
    finishOpening();
    resetPanels();
  };
}
