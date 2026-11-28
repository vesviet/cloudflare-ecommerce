import { describe, it, expect, vi } from 'vitest';

vi.mock('../../middleware/auth', () => ({
  requireRole: () => async (_c: any, next: any) => await next(),
}));

const mockDbGet = vi.fn();
const mockDbAll = vi.fn();

vi.mock('@ecommerce/database', () => ({
  createDb: vi.fn(() => ({
    get: mockDbGet,
    all: mockDbAll,
  })),
}));

import metrics from '../metrics';

function extractSqlText(arg: any): string {
  if (!arg) return '';
  if (typeof arg === 'string') return arg;
  if (Array.isArray(arg.queryChunks)) {
    return arg.queryChunks
      .map((chunk: any) => {
        if (typeof chunk === 'string') return chunk;
        if (chunk?.value && Array.isArray(chunk.value)) return chunk.value.join('');
        return '';
      })
      .join(' ');
  }
  return '';
}

describe('Admin Metrics Route Parity', () => {
  it('GET /metrics counts revenue across confirmed, processing, shipped, and completed orders', async () => {
    mockDbGet.mockResolvedValueOnce({ totalSales: 1500000, totalOrders: 3, refundedOrders: 0 });
    const res = await metrics.request('/metrics', {}, { DB: {} } as any);

    expect(res.status).toBe(200);
    const data = (await res.json()) as any;
    expect(data.success).toBe(true);
    expect(data.data.totalSales).toBe(1500000);

    const queryText = extractSqlText(mockDbGet.mock.calls[0][0]);
    for (const status of ['confirmed', 'processing', 'shipped', 'completed']) {
      expect(queryText).toContain(`'${status}'`);
    }
  });
});
