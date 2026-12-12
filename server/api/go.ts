// GET /go/<tên> (vercel.json chuyển về đây) — chuyển hướng tới link đích (UC-35, LO-28, LO-29).
// edtechcorner.com/short/<tên> được Netlify proxy sang đây.
import { handlers } from '../lib/env.js';

export const GET = (req: Request) => handlers().go(req);
