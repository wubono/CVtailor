# CV Tailor — Project Notes

## Project Path
`/Users/wojtek/Desktop/AIProjects/Claude/CVgen`

> Previously located at `/Users/wojtek/Desktop/🤖AI Projects/Claude/CVgen` — renamed in March 2026.

## Stack
- **Framework**: Next.js 14 App Router, TypeScript, Tailwind CSS
- **Auth & DB**: Supabase (PostgreSQL + Auth + Storage) with RLS
- **AI**: `@anthropic-ai/sdk` — claude-haiku for parsing, claude-opus-4-5 for tailoring
- **PDF**: `@react-pdf/renderer` — 5 custom templates (Hello, Creative, Editorial, Structured, Bold)
- **Themes**: `next-themes` for light/dark mode

## Key Directories
- `src/app/(dashboard)/` — all authenticated pages (my-cv, generate, cv-list, profile, page.tsx dashboard)
- `src/lib/pdf/templates/` — PDF template components
- `src/lib/openai/prompts.ts` — AI prompt builders (TAILOR_CV_SYSTEM_PROMPT, buildTailoringUserPrompt)
- `src/app/api/generate-cv/route.ts` — main CV generation endpoint
- `src/types/index.ts` — Zod schemas + TypeScript types

## PDF Template Notes
- **SVG icons** in react-pdf: use `Svg`/`Path` from `@react-pdf/renderer`, NOT lucide
- **Full-bleed header + next-page padding**: `page: { paddingTop: N }` + `header: { marginTop: -N }`
- **Prevent page-splits**: `wrap={false}` on `<View>` blocks

## DB Tables
- `user_cvs` — stores structured CV data as JSON in `structured_data`
- `generated_cvs` — stores tailored CVs; columns include `template_id`, `accent_color`, `language`
- No schema migration needed for `paragraphDescription`/`convertToBullets` (stored in `structured_data` JSON)
- Run: `ALTER TABLE generated_cvs ADD COLUMN IF NOT EXISTS language text;`

## Feature Status (as of March 2026)
### Completed
- 5 PDF templates with accent color picker
- CV Library with grouped/deduped rows, template badge X-delete, colored pickers
- Hello, Creative, Editorial, Structured, Bold template refinements (icons, layouts, fonts)

### In Progress
- `src/types/index.ts`: Added `paragraphDescription`, `convertToBullets` to CVExperience schema
- Remaining: language field, generate page language picker, my-cv paragraph textarea, layout topbar dropdown, dashboard page, profile page, cv-list collapsed/expanded redesign
