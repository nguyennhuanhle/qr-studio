// POST /api/short/admin — trang quản trị (UC-36→40, KT-25).
import { allowedOrigins, handlers } from '../../lib/env.js';
import { withCors } from '../../lib/http.js';

const handle = withCors(allowedOrigins(), 'POST', (req) => handlers().admin(req));
export const POST = handle;
export const OPTIONS = handle;
