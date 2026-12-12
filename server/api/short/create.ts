// POST /api/short/create — tạo link rút gọn (UC-29, UC-30).
import { allowedOrigins, handlers } from '../../lib/env.js';
import { withCors } from '../../lib/http.js';

const handle = withCors(allowedOrigins(), 'POST', (req) => handlers().create(req));
export const POST = handle;
export const OPTIONS = handle;
