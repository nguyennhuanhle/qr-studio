// GET /api/cron/rescan — Vercel Cron gọi mỗi ngày, kèm "Authorization: Bearer $CRON_SECRET" (UC-41).
import { handlers } from '../../lib/env.js';

export const GET = (req: Request) => handlers().rescan(req);
