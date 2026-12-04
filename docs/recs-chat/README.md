# Recommendations group chat — built and live

The recommendations section is implemented in
`src/components/Recommendations.tsx` and `Recommendations.module.css`, mounted
at `#references` in `src/app/page.tsx`.

It contains real recommendations from Lo Bauman, Stephanie Fung, Gianna Gross,
Rad Wakefield, and Chandini Ramesh. On 2026-12-01, Laura approved and published
their LinkedIn photos in the existing circular message and typing avatars.
The photos live in `public/recommendations/`; failed images fall back to initials.

The heading is "Your reference check, done." The chat header is "Teammates".
The source includes Laura's blush opener, three heart reactions, warm reply
bubbles, LinkedIn sender links, and reduced-motion support. The current source
is authoritative for layout, copy, animation, and placement.

## Historical design archive

The October prototypes and screenshots are preserved on branch
`codex/workspace-backup-2026-12-01` under `docs/recs-chat/`. The prototype contains
invented names and quotes and differs from the shipped design. Its old README
incorrectly described the section as unbuilt and blocked on real messages.
Treat those materials as design history, not current implementation instructions.

See `docs/workspace-state.md` for the production baseline and preserved branches.
