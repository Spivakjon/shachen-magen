// services/admin/adminGuard.js — auth preHandler for the project's own admin endpoints
// Accepts either a valid shared-dashboard session token (Bearer) or the raw
// ADMIN_SECRET via x-admin-secret header (for scripts/tests).
import { timingSafeEqual } from 'crypto';
import { config } from '../../core/config.js';
import { logger } from '../../core/logger.js';
import { isValidSession } from '../../lib/shared/security.js';

let warnedOpen = false;

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  return timingSafeEqual(Buffer.from(a), Buffer.from(b));
}

export function adminGuard(request, reply, done) {
  if (!config.admin.secret) {
    if (!warnedOpen) {
      logger.warn('ADMIN_SECRET not set — admin API endpoints are OPEN. Set ADMIN_SECRET in .env before launch.');
      warnedOpen = true;
    }
    done();
    return;
  }

  const auth = request.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (token && isValidSession(token)) { done(); return; }

  // GET download links (<a href>) can't carry headers — accept the session token as ?auth=
  const queryToken = request.method === 'GET' ? request.query?.auth : null;
  if (queryToken && isValidSession(queryToken)) { done(); return; }

  if (safeEqual(request.headers['x-admin-secret'] || '', config.admin.secret)) { done(); return; }

  reply.code(401).send({ error: 'נדרשת התחברות אדמין' });
}
