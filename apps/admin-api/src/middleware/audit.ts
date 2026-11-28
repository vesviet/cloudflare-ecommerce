import { createMiddleware } from 'hono/factory';
import { createDb } from '@ecommerce/database';
import { localSchema } from '@ecommerce/core-services';
import { Bindings } from '../types';

export type AuditLogData = {
  coupon_id?: string;
  entity_type?: string;
  entity_id?: string;
  action: string;
  diff_json?: any;
  method?: string;
  path?: string;
};

type Variables = {
  adminUser: { id: string; email: string; role: string };
  auditLogData: AuditLogData;
};

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function deriveEntityIdFromPath(path: string): string {
  const segments = path.split('/').filter(Boolean);
  for (let i = segments.length - 1; i >= 0; i--) {
    const seg = segments[i];
    if (!['approve', 'reject', 'cancel', 'refund', 'process', 'fulfill', 'api', 'admin'].includes(seg)) {
      return seg;
    }
  }
  return path;
}

export function createAuditMiddleware(defaultEntityType: string = 'promotion') {
  return createMiddleware<{ Bindings: Bindings; Variables: Variables }>(async (c, next) => {
    await next();

    if (c.res.status < 200 || c.res.status >= 300) return;

    const auditData = c.get('auditLogData');
    const isMutating = MUTATING_METHODS.has(c.req.method.toUpperCase());

    if (!auditData && (defaultEntityType === 'promotion' || !isMutating)) {
      return;
    }

    const user = c.get('adminUser');
    const db = createDb(c.env.DB);
    const ipAddress = c.req.header('cf-connecting-ip') || c.req.header('x-forwarded-for') || 'unknown';
    const entityType = auditData?.entity_type || defaultEntityType;
    const entityId = auditData?.entity_id || auditData?.coupon_id || deriveEntityIdFromPath(c.req.path);
    const action = auditData?.action || `${c.req.method.toUpperCase()} ${c.req.path}`;

    const payloadObj: Record<string, any> = {
      diff_json: auditData?.diff_json || null,
      ip_address: ipAddress,
    };
    if (auditData?.method || (!auditData && isMutating)) {
      payloadObj.method = auditData?.method || c.req.method.toUpperCase();
    }
    if (auditData?.path || (!auditData && isMutating)) {
      payloadObj.path = auditData?.path || c.req.path;
    }

    try {
      await db.insert(localSchema.auditLogs).values({
        id: crypto.randomUUID(),
        admin_id: user?.id || null,
        action,
        entity_type: entityType,
        entity_id: entityId,
        payload_json: JSON.stringify(payloadObj),
      }).execute();
    } catch (e) {
      console.error('Failed to write audit log', e);
    }
  });
}

export const auditMiddleware = createAuditMiddleware('promotion');
