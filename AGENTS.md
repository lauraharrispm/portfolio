<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Production and drafts

- Check the current branch and working tree before editing or publishing. Both
  Claude Code and Codex use this repository; a local change is not necessarily
  part of the live site.
- `codex/production-referral-photos` records the production source plus the
  referral photos published on 2026-12-01. Verify the current live deployment's
  source before using it as the baseline for a future release.
- `codex/services-how-i-work-drafts` preserves the unpublished Services and
  How I work revisions. Keep those separate from production until requested.
- `codex/workspace-backup-2026-12-01` preserves the complete workspace before
  cleanup, including other edits, design explorations, and generated assets.
- See `docs/workspace-state.md` for the cleanup record. Publish only the changes
  authorized for the current task.

# Recommendations group chat

- Built and live in `src/components/Recommendations.tsx` and its CSS module.
- Contains five real recommendations. LinkedIn headshots are stored locally in
  `public/recommendations/`, with initials as the image-error fallback.
- Historical prototypes contain invented names and quotes; do not use them as
  production copy. Current source takes precedence over historical design notes.
