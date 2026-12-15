# Founder situations and engagement menu review

Built from verified successful production deployment `8292199514`, commit `9969ad8c67bae2ba74a31557f393d821479db14b`, on branch `codex/founder-situations-menu`.

The founder section follows the last approved mockup in this chat: three equal blush panels, 12px gaps, 8px corners, coral bullets, no quote, illustrations, sequence numbers, or italic emphasis. It replaces the rendered Services component and retains `#services`.

The menu follows desktop A5 and mobile D from the handover dated December 15, 2026. It replaces the rendered HowIWork component and retains `#how`. Copy is preserved with nonbreaking spaces to keep final words together. The case study link opens `#work-patient-intake`, and the intro CTA retains the approved analytics event.

## Verification

- Production build and TypeScript pass.
- ESLint passes with five existing warnings in unrelated files.
- Seven tests pass: menu hold intervals, continuous ordered transitions, mobile focus order on initialization and resize, reduced-motion preference handling, and existing measurement protections.
- Browser checked at desktop viewport widths 1440 and 1280 and phone viewport widths 390 and 430. Desktop panels are exactly 400px each at 1440; no horizontal document overflow at checked widths.
- Verified the blank-cover opening, hover examples, moving into the example to click its link, keyboard focus opening, Escape closing with focus preserved, course dots, fast scroll settling at Mains, intake reading-view link, and intro CTA navigation.
- Screenshots are from the optimized local production build. The screenshot API excludes browser scrollbars and may return fewer bitmap pixels than the CSS viewport width indicated in each filename.
- Safari/iOS touch behavior and a full Lighthouse accessibility comparison have not been independently verified here. Review the Vercel preview on a real phone and desktop before approving merge.

## Integration adjustments from standalone mockups

- The mobile sticky box begins below the existing fixed 64px site navigation, so the heading is not obscured.
- Short displays or enlarged text use a plain stack when the content cannot fit in the pinned area. Reduced motion also uses the required open desktop/stacked mobile layout.
- Offscreen mobile panels are inert, with keyboard-accessible labeled course buttons. Site anchor navigation bypasses the flick-settling guard.
- Mockup replay controls, spacer content, and stub labels are omitted.

## Scope decisions and follow-up

- Laura explicitly chose to keep Recommendations unchanged, including Lo's entry, on December 15, 2026.
- Navigation labels remain unchanged. Existing anchors still work.
- FAQ and `src/content/chat/knowledge.md` still need the paid 2-week trial and the two continuing options added in a separate approved change.
- No production deployment or merge is authorized until Laura has reviewed the preview on desktop and phone.

## Screenshots

![Founder section, desktop viewport 1440](founders-1440.jpg)
![Menu, desktop viewport 1440](menu-1440.jpg)
![Menu, desktop viewport 1280](menu-1280.jpg)
![Appetizer, phone viewport 390](menu-390-appetizer.jpg)
![Mains, phone viewport 390](menu-390-mains.jpg)
![Dessert, phone viewport 390](menu-390-dessert.jpg)
![Menu, phone viewport 430](menu-430.jpg)
