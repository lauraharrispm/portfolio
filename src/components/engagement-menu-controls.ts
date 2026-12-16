const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

// Scoped listeners are disposed on React remounts. There is no scroll container,
// pinning, or fold state: the page always uses its native vertical flow.
export type ExampleOpen = {
  section_id: "process";
  step_id: string;
  example_id: string;
  interaction_method: "hover" | "focus" | "tap" | "keyboard";
};

// onExampleOpen is injected (EngagementMenu passes trackEvent) so this
// controller stays free of imports and testable on its own.
export function setupEngagementMenu(
  section: HTMLElement,
  onExampleOpen: (open: ExampleOpen) => void = () => {},
) {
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
  let current: { button: HTMLElement; pop: HTMLElement; tracked: boolean } | null = null;
  let dwellTimer: ReturnType<typeof setTimeout> | undefined;
  let pinnedExample = false;
  let quietFocus = false;
  let hideTimer: ReturnType<typeof setTimeout> | undefined;
  let observer: IntersectionObserver | undefined;
  let disposed = false;

  // One process_example_open per closed-to-open transition. Taps and
  // keyboard opens count right away; hover and focus only count once the
  // example has stayed open for a second, so a passing cursor isn't a view.
  function recordOpen(button: HTMLElement, method: ExampleOpen["interaction_method"]) {
    if (current?.button !== button || current.tracked) return;
    current.tracked = true;
    onExampleOpen({
      section_id: "process",
      step_id: button.closest("[data-process-step]")?.getAttribute("data-process-step") ?? "",
      example_id: (button.getAttribute("aria-controls") ?? "").replace(/^menu-example-/, ""),
      interaction_method: method,
    });
  }
  function recordAfterDwell(button: HTMLElement, method: "hover" | "focus") {
    clearTimeout(dwellTimer);
    dwellTimer = setTimeout(() => {
      if (document.visibilityState === "visible") recordOpen(button, method);
    }, 1000);
  }

  function hide(refocus = false) {
    clearTimeout(hideTimer);
    clearTimeout(dwellTimer);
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
    current = { button, pop, tracked: false };
  }
  function hideLater() {
    if (pinnedExample) return;
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => { if (!pinnedExample) hide(); }, 220);
  }

  for (const button of marks) {
    let pointerType = "";
    const pop = section.querySelector<HTMLElement>(`#${button.getAttribute("aria-controls")}`)!;
    listen(button, "pointerenter", (event) => {
      if ((event as PointerEvent).pointerType !== "mouse") return;
      show(button);
      recordAfterDwell(button, "hover");
    });
    listen(button, "pointerleave", (event) => { if ((event as PointerEvent).pointerType === "mouse") hideLater(); });
    listen(button, "pointerdown", (event) => { pointerType = (event as PointerEvent).pointerType; });
    listen(button, "keydown", (event) => {
      pointerType = "";
      const key = (event as KeyboardEvent).key;
      if (key === "Enter" || key === " ") { event.preventDefault(); button.click(); }
    });
    listen(button, "focus", () => {
      button.closest("[data-process-step]")?.setAttribute("data-visible", "");
      if (quietFocus) return;
      show(button);
      recordAfterDwell(button, "focus");
    });
    listen(button, "click", (event) => {
      event.stopPropagation();
      if (pointerType === "mouse") return;
      if (current?.button === button && pinnedExample) hide();
      else {
        show(button);
        pinnedExample = true;
        // Keyboard Enter/Space arrive here via button.click() with no pointer.
        recordOpen(button, pointerType ? "tap" : "keyboard");
      }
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
