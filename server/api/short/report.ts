// POST /api/short/report — báo cáo link vi phạm (UC-33).
import { allowedOrigins, handlers } from '../../lib/env.js';
import { withCors } from '../../lib/http.js';

const handle = withCors(allowedOrigins(), 'POST', (req) => handlers().report(req));
export const POST = handle;
export const OPTIONS = handle;
