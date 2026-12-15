# Founder situations and engagement menu review

Built from verified successful production deployment `8292199514`, commit `9969ad8c67bae2ba74a31557f393d821479db14b`, on branch `codex/founder-situations-menu`.

The founder section follows the last approved mockup in this chat: three equal cream panels with fine borders, 12px gaps, 8px corners, coral bullets, no quote, illustrations, sequence numbers, or italic emphasis. It replaces the rendered Services component and uses `#fit`.

The menu follows desktop A5 and mobile D from the handover dated December 15, 2026, with Laura’s subsequent approved heading “How we work together” and consistent mobile spacing. It replaces the rendered HowIWork component and uses `#process`. Copy is preserved with nonbreaking spaces to keep final words together. The case study link opens `#work-patient-intake`, and the intro CTA retains the approved analytics event.

## Verification

- Production build and TypeScript pass.
- ESLint passes with five existing warnings in unrelated files.
- Nine tests pass: menu hold intervals, continuous ordered transitions, mobile focus order on initialization and resize, reduced-motion preference handling, both navigation variants and their analytics labels, and existing measurement protections.
- Browser checked at desktop viewport widths 1440 and 1280 and phone viewport widths 390 and 430. Desktop panels are exactly 400px each at 1440; no horizontal document overflow at checked widths.
- Verified the blank-cover opening, hover examples, moving into the example to click its link, keyboard focus opening, Escape closing with focus preserved, course dots, fast scroll settling at Mains, intake reading-view link, and intro CTA navigation.
- Screenshots are from the optimized local production build. The screenshot API excludes browser scrollbars and may return fewer bitmap pixels than the CSS viewport width indicated in each filename.
- Safari/iOS touch behavior and a full Lighthouse accessibility comparison have not been independently verified here. Review the Vercel preview on a real phone and desktop before approving merge.

## Integration adjustments from standalone mockups

- The mobile sticky box begins below the existing fixed 64px site navigation. Its height follows its content, with 28px padding at both ends, so entry and release match the regular 56px gaps between sections. Heading-to-content gaps use a shared 24px mobile token across the page.
- Short displays or enlarged text use a plain stack when the content cannot fit in the pinned area. Reduced motion also uses the required open desktop/stacked mobile layout.
- Offscreen mobile panels are inert, with keyboard-accessible labeled course buttons. Site anchor navigation bypasses the flick-settling guard.
- Mockup replay controls, spacer content, and stub labels are omitted.

## Scope decisions and follow-up

- Laura explicitly chose to keep Recommendations unchanged, including Lo's entry, on December 15, 2026.
- Navigation is Fit, Process, Work, FAQ, References in both desktop and mobile views. The first two targets are `#fit` and `#process`, with matching navigation CTA and section-view labels. The measurement contract continues accepting legacy IDs for in-flight events.
- Laura requested neutral founder cards to keep the hero’s blush dominant, a direct “How we work together” heading, and consistent mobile spacing. FAQ, AI chat, Recommendations, and booking styles only change their mobile heading-to-content gaps. Recommendations content is unchanged.
- Laura subsequently requested two roadmap sentences, explicit spacing in “1 to 3 days,” and removal of Lo’s menu quote on both desktop and mobile. Desktop panels are 480px tall, reduced from 560px; the checked 390px phone panels are 443px tall. Lo’s original recommendation remains in References.
- FAQ copy and `src/content/chat/knowledge.md` still need the paid 2-week trial and the two continuing options added in a separate approved change.
- Laura authorized publication on December 15, 2026, with final edits: “Even if we’re not a fit, you keep the findings,” more space above the founder heading (88px desktop / 56px mobile), and a “Let’s chat” menu CTA. The CTA analytics label is `lets_chat`, with location `process`.

## Screenshots

![Founder section, desktop viewport 1440](founders-1440.jpg)
![Menu, desktop viewport 1440](menu-1440.jpg)
![Menu, desktop viewport 1280](menu-1280.jpg)
![Appetizer, phone viewport 390](menu-390-appetizer.jpg)
![Mains, phone viewport 390](menu-390-mains.jpg)
![Dessert, phone viewport 390](menu-390-dessert.jpg)
![Menu, phone viewport 430](menu-430.jpg)
