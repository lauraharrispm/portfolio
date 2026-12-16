const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

// Scoped listeners are disposed on React remounts. There is no scroll container,
// pinning, or fold state: the page always uses its native vertical flow.
export function setupEngagementMenu(section: HTMLElement) {
  const steps = section.querySelector<HTMLElement>("[data-process-steps]")!;
  const items = [...section.querySelectorAll<HTMLElement>("[data-process-step]")];
  const growBody = section.querySelector<HTMLElement>("[data-process-grow-body]")!;
  const marks = [...section.querySelectorAll<HTMLElement>("[data-menu-mark]")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const mobile = window.matchMedia("(max-width: 900px)");
  const cleanup: (() => void)[] = [];
  const listen = (target: EventTarget, type: string, handler: EventListener) => {
    target.addEventListener(type, handler);
    cleanup.push(() => target.removeEventListener(type, handler));
  };
  let current: { button: HTMLElement; pop: HTMLElement } | null = null;
  let pinnedExample = false;
  let quietFocus = false;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let observer: IntersectionObserver | undefined;
  let disposed = false;

  function hide(refocus = false) {
    clearTimeout(hideTimer);
    if (!current) return;
    const { button, pop } = current;
    pop.removeAttribute("data-open");
    button.setAttribute("aria-expanded", "false");
    button.closest("[data-process-step]")?.removeAttribute("data-lift");
    current = null;
    pinnedExample = false;
    if (refocus) {
      quietFocus = true;
      button.focus({ preventScroll: true });
      quietFocus = false;
    }
  }

  function place(button: HTMLElement, pop: HTMLElement) {
    const host = pop.offsetParent as HTMLElement;
    const hostBox = host.getBoundingClientRect();
    // A span can wrap: anchor the card to its last line, rather than the
    // bounding box of the entire phrase.
    const lines = button.querySelector("span")!.getClientRects();
    const lastLine = lines[lines.length - 1] || button.getBoundingClientRect();
    const column = button.closest("[data-process-step]")!.getBoundingClientRect();
    const width = pop.offsetWidth;
    const height = pop.offsetHeight;
    const minX = Math.max(column.left, 20);
    const maxX = Math.min(column.right - width, innerWidth - 20 - width);
    const x = clamp(lastLine.left + lastLine.width / 2 - width / 2, minX, Math.max(minX, maxX));
    let y = lastLine.bottom + 8;
    const navHeight = parseFloat(getComputedStyle(section).getPropertyValue("--nav-height")) || 64;
    if (y + height > innerHeight - 12) y = Math.max(navHeight + 8, lastLine.top - 8 - height);
    pop.style.left = `${x - hostBox.left}px`;
    pop.style.top = `${y - hostBox.top}px`;
  }

  function show(button: HTMLElement) {
    clearTimeout(hideTimer);
    if (current?.button === button) return;
    hide();
    const pop = section.querySelector<HTMLElement>(`#${button.getAttribute("aria-controls")}`)!;
    button.closest("[data-process-step]")?.setAttribute("data-lift", "");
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
    let pointerType = "";
    const pop = section.querySelector<HTMLElement>(`#${button.getAttribute("aria-controls")}`)!;
    listen(button, "pointerenter", (event) => { if ((event as PointerEvent).pointerType === "mouse") show(button); });
    listen(button, "pointerleave", (event) => { if ((event as PointerEvent).pointerType === "mouse") hideLater(); });
    listen(button, "pointerdown", (event) => { pointerType = (event as PointerEvent).pointerType; });
    listen(button, "keydown", (event) => {
      pointerType = "";
      const key = (event as KeyboardEvent).key;
      if (key === "Enter" || key === " ") { event.preventDefault(); button.click(); }
    });
    listen(button, "focus", () => {
      button.closest("[data-process-step]")?.setAttribute("data-visible", "");
      if (!quietFocus) show(button);
    });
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

  function measureRail() {
    // Layout offsets exclude the entrance transforms, so the rail endpoint
    // stays at the paragraph even while the Grow step is rising into place.
    const grow = items[2];
    const marker = grow.querySelector<HTMLElement>("p")!;
    const bodyBottom = grow.offsetTop + growBody.offsetTop + growBody.offsetHeight;
    const dotCenter = grow.offsetTop + marker.offsetTop + marker.offsetHeight / 2;
    steps.style.setProperty("--railEnd", mobile.matches ? `${Math.max(0, steps.offsetHeight - bodyBottom)}px` : "0px");
    steps.style.setProperty("--fade", mobile.matches ? `${Math.max(40, (bodyBottom - dotCenter) * .6)}px` : "120px");
  }
  function configure() {
    observer?.disconnect();
    measureRail();
    if (reduce.matches) {
      section.removeAttribute("data-animate");
      return;
    }
    section.setAttribute("data-animate", "");
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-visible", "");
        steps.setAttribute("data-visible", "");
        observer?.unobserve(entry.target);
      }
    }, { threshold: .15 });
    if (mobile.matches) items.forEach(item => observer!.observe(item));
    else observer.observe(steps);
  }
  listen(window, "resize", () => { measureRail(); if (current) place(current.button, current.pop); });
  listen(mobile, "change", configure);
  listen(reduce, "change", configure);
  // Observe layout changes, including font loading, without a scroll handler.
  const resizeObserver = new ResizeObserver(measureRail);
  resizeObserver.observe(steps);
  configure();
  void document.fonts.ready.then(() => { if (!disposed) measureRail(); });

  return () => {
    disposed = true;
    hide();
    cleanup.forEach(dispose => dispose());
    observer?.disconnect();
    resizeObserver.disconnect();
    section.removeAttribute("data-animate");
  };
}
