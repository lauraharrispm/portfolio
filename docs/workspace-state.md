# Workspace cleanup — 2026-12-01

## Production baseline

The live deployment before the photo update was Vercel deployment
`dpl_4bz7AsJ8r6hhEKBuAMrU1wiHhh4h`, built from Git commit
`1b74b5aa2ac91e0283a0a90a15048ec9537d03a9`.

The referral photo update was published as deployment
`dpl_EkVTDkek14kGVoYmfq5obKCKEiqL`. Its source was compared file by file with
that production commit: only `Recommendations.tsx`, its CSS module, and the five
images in `public/recommendations/` differed. All five photos were verified
loading on lauraharrispm.com.

`codex/production-referral-photos` records those published application files.
The instruction updates and this record are local repository documentation;
they do not change the site. The deployment was made from a source export, so
its Vercel Git metadata does not point to the new local photo commit.

## Preserved work

- `codex/workspace-backup-2026-12-01`, commit `fd7ec19`, is the complete
  pre-cleanup workspace snapshot, based on `codex/chat-reliability`. It preserves
  every tracked and non-ignored untracked file. Ignored files such as local
  configuration and dependencies were not committed.
- `codex/services-how-i-work-drafts` starts from the clean photo branch and
  contains only the Services and How I work TSX/CSS revisions and their matching
  chat knowledge changes. These are unpublished drafts.
- The backup also preserves the local FAQ/navigation removal, older case-study
  stacking code, Redis dependency update, and additional design files. None of
  those changes is included in the clean production branch.
- Historical recommendation prototypes and screenshots, FAQ explorations,
  generated images, and share-image variants remain on the backup branch.
  Their organization is deferred; nothing has been discarded.

## Working across tools

Use the clean production branch as the starting point for new production work,
after checking that it still matches the live deployment. Keep unfinished work
on its own branch and commit it before switching tools or branches. Compare
against the actual production source, not only `git status` on an older branch.

These branches are local. This cleanup does not push, merge, or redeploy them.
