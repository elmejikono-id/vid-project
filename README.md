# Short Video Automation

Cloud-first short-video publishing dashboard built with Next.js, Vercel, and Supabase.

## Product scope
- Dynamic multi-account management for YouTube, TikTok, Instagram, and Facebook.
- Content groups: VIDEO AI and VIDEO CLIPPERS.
- Per-account captions, destinations, and schedules.
- Independent publish status, retries, and history per destination.
- Automatic source-video cleanup only after all selected destinations are confirmed published and a retention delay has passed.

## Architecture
- Next.js App Router for the dashboard and server endpoints.
- Supabase Auth, PostgreSQL, and Storage.
- Vercel for deployment and server-side execution.
- Vercel Cron or an external scheduler for dispatching due jobs.
- Official social platform APIs only.

## Safety rules
- Never commit video files or secrets to Git.
- Social OAuth tokens remain server-side.
- Each selected social account gets its own publish job.
- A failed destination must not repeat successful destinations.
- Never delete the source video while a destination is pending, processing, or failed.
- Vercel functions are not permanent workers; scheduled processing must be idempotent and respect execution limits.

## Development
```bash
npm install
npm run dev
npm run build
```

Copy `.env.example` to `.env.local` and configure the Supabase values.
