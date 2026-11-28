import { eq } from 'drizzle-orm';
import { getCookie, deleteCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import * as dbMod from '@ecommerce/database';

export type CustomerAuthEnv = {
  Bindings: {
    DB?: D1Database;
    JWT_SECRET?: string;
  };
  Variables: {
    customerId: string;
  };
};

export type CustomerSessionResult =
  | { status: 'guest' }
  | { status: 'authenticated'; customerId: string }
  | { status: 'unauthorized' | 'forbidden' | 'error'; httpStatus: 401 | 403 | 500; error: string };

/**
 * Verifies the `aura_token` cookie when present, enforcing JWT scope,
 * customer active status, and `token_version` revocation.
 */
export async function resolveOptionalCustomer(
  c: any,
  missingTokenMessage: string = 'Unauthorized: Sign in to continue'
): Promise<CustomerSessionResult> {
  const token = getCookie(c, 'aura_token');
  if (!token) {
    return { status: 'guest' };
  }

  if (!c.env?.JWT_SECRET) {
    return { status: 'error', httpStatus: 500, error: 'Internal Server Error: Missing JWT_SECRET' };
  }

  let payload: any;
  try {
    payload = await dbMod.verifyJWT(token, c.env.JWT_SECRET);
  } catch {
    return { status: 'unauthorized', httpStatus: 401, error: 'Unauthorized: Invalid token' };
  }

  if (!payload?.customer_id) {
    return { status: 'unauthorized', httpStatus: 401, error: 'Unauthorized: Invalid token' };
  }

  // Reject scoped utility tokens (2fa-login, password-reset, order-receipt, cart-recovery).
  if (payload.scope && payload.scope !== 'customer') {
    return { status: 'unauthorized', httpStatus: 401, error: 'Unauthorized: Invalid token scope' };
  }

  const customerId = String(payload.customer_id);
  if (c.env.DB && typeof dbMod.createDb === 'function') {
    const db = dbMod.createDb(c.env.DB) as any;
    let schemaObj: any;
    try {
      schemaObj = 'schema' in dbMod ? (dbMod as any).schema : undefined;
    } catch {
      schemaObj = undefined;
    }
    if (db && typeof db.select === 'function' && schemaObj?.customers) {
      const customer = await db.select({
        status: schemaObj.customers.status,
        token_version: schemaObj.customers.token_version,
        deleted_at: schemaObj.customers.deleted_at,
      })
        .from(schemaObj.customers)
        .where(eq(schemaObj.customers.id, customerId))
        .get();

      if (customer && (customer.deleted_at || (customer.status && customer.status !== 'active'))) {
        deleteCookie(c, 'aura_token', { path: '/' });
        return { status: 'forbidden', httpStatus: 403, error: 'Tài khoản của bạn đã bị khóa.' };
      }

      if (
        customer &&
        customer.token_version !== undefined &&
        (payload.tv ?? 0) !== (customer.token_version ?? 0)
      ) {
        deleteCookie(c, 'aura_token', { path: '/' });
        return {
          status: 'unauthorized',
          httpStatus: 401,
          error: 'Unauthorized: Session expired, please sign in again',
        };
      }
    }
  }

  return { status: 'authenticated', customerId };
}

/**
 * Resolves the customer from the session cookie and exposes it as `customerId`.
 * Routes must never take a customer id from the request body.
 */
export const requireCustomer = (options: { message?: string } = {}) => {
  const { message = 'Unauthorized: Sign in to continue' } = options;

  return createMiddleware<CustomerAuthEnv>(async (c, next) => {
    const session = await resolveOptionalCustomer(c, message);
    if (session.status === 'guest') {
      return c.json({ success: false, error: message }, 401);
    }
    if (session.status !== 'authenticated') {
      return c.json({ success: false, error: session.error }, session.httpStatus);
    }

    c.set('customerId', session.customerId);
    await next();
  });
};
