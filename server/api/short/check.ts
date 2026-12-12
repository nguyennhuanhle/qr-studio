// GET /api/short/check?slug= — kiểm tra tên khi đang gõ (UC-30, LO-19→21).
import { allowedOrigins, handlers } from '../../lib/env.js';
import { withCors } from '../../lib/http.js';

const handle = withCors(allowedOrigins(), 'GET', (req) => handlers().check(req));
export const GET = handle;
export const OPTIONS = handle;
