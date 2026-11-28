import React, { useState } from 'react';
import useSWR from 'swr';
import { RotateCcw, CheckCircle, XCircle } from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { apiFetch } from '../lib/apiFetch';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

interface ReturnsTabProps {
  API_BASE_URL: string;
  addToast: (message: string, type: 'success' | 'error') => void;
  userRole?: string;
}

const STATUS_TABS = ['all', 'pending', 'approved', 'rejected', 'refunded'] as const;

export const ReturnsTab: React.FC<ReturnsTabProps> = ({ addToast, userRole }) => {
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [confirmAction, setConfirmAction] = useState<{ id: string; action: 'approve' | 'reject' } | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const { data, mutate } = useSWR<{ success: boolean; data: any[] }>(
    `/returns?status=${encodeURIComponent(statusFilter)}&limit=50`
  );

  const canModerate = !userRole || userRole === 'superadmin' || userRole === 'manager';

  const handleProcess = async (returnId: string, action: 'approve' | 'reject') => {
    setConfirmAction(null);
    setProcessingId(returnId);
    try {
      const res = await apiFetch(`/returns/${returnId}/process`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      const result = await res.json();
      if (res.ok && result.success) {
        addToast(
          action === 'approve' ? 'Đã duyệt RMA và hoàn tiền/nhập kho' : 'Đã từ chối yêu cầu RMA',
          'success'
        );
        mutate();
      } else {
        addToast(result.error || 'Xử lý yêu cầu RMA thất bại', 'error');
      }
    } catch (err: any) {
      addToast(err.message || 'Xử lý yêu cầu RMA thất bại', 'error');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="tab-container">
      <div className="tab-header">
        <div>
          <h2><RotateCcw className="inline-block mr-2" /> Returns &amp; RMA Queue</h2>
          <p className="text-muted">Xem xét, duyệt hoàn tiền hoặc từ chối yêu cầu trả hàng từ khách hàng</p>
        </div>
        <div className="flex gap-2">
          {STATUS_TABS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={statusFilter === status ? 'btn-primary' : 'btn-secondary'}
              style={{ padding: '6px 12px', fontSize: '0.85rem', textTransform: 'capitalize' }}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      <GlassCard>
        <div className="table-responsive">
          <table className="admin-table">
            <thead>
              <tr>
                <th>RMA ID</th>
                <th>Đơn hàng</th>
                <th>Khách hàng</th>
                <th>Lý do trả hàng</th>
                <th>Giá trị hoàn (VND)</th>
                <th>Trạng thái</th>
                <th className="text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data?.data?.map((rma: any) => (
                <tr key={rma.id}>
                  <td><code>{String(rma.id).slice(0, 8)}</code></td>
                  <td>
                    <div><code>{String(rma.order_id).slice(0, 8)}</code></div>
                    {rma.order_status && (
                      <div className="text-muted" style={{ fontSize: '0.8rem' }}>{rma.order_status}</div>
                    )}
                  </td>
                  <td>{rma.customer_email || rma.customer_id}</td>
                  <td>{rma.reason}</td>
                  <td style={{ fontWeight: 'bold' }}>
                    {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
                      rma.refund_amount ?? rma.order_total ?? 0
                    )}
                  </td>
                  <td>
                    <span className={`status-badge ${rma.status === 'approved' || rma.status === 'refunded' ? 'published' : rma.status === 'rejected' ? 'text-danger' : 'draft'}`}>
                      {rma.status}
                    </span>
                  </td>
                  <td className="text-right">
                    {rma.status === 'pending' && canModerate ? (
                      <div className="flex gap-2 justify-end">
                        <button
                          type="button"
                          disabled={processingId === rma.id}
                          className="btn-primary"
                          style={{ padding: '6px 12px', fontSize: '0.85rem', background: '#10b981' }}
                          onClick={() => setConfirmAction({ id: rma.id, action: 'approve' })}
                        >
                          <CheckCircle className="w-4 h-4 mr-1 inline" /> Duyệt
                        </button>
                        <button
                          type="button"
                          disabled={processingId === rma.id}
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.85rem', color: '#ef4444', borderColor: '#ef4444' }}
                          onClick={() => setConfirmAction({ id: rma.id, action: 'reject' })}
                        >
                          <XCircle className="w-4 h-4 mr-1 inline" /> Từ chối
                        </button>
                      </div>
                    ) : (
                      <span className="text-muted" style={{ fontSize: '0.85rem' }}>
                        {rma.status === 'pending' ? 'Chỉ Manager/Superadmin' : 'Đã xử lý'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {!data?.data?.length && (
                <tr>
                  <td colSpan={7} className="text-center text-muted py-8">
                    Không có yêu cầu RMA nào ở trạng thái này.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction?.action === 'approve' ? 'Duyệt yêu cầu RMA?' : 'Từ chối yêu cầu RMA?'}
        message={
          confirmAction?.action === 'approve'
            ? 'Xác nhận hoàn tiền (nếu thanh toán Stripe) và nhập lại tồn kho cho đơn hàng này?'
            : 'Bạn có chắc chắn muốn từ chối yêu cầu trả hàng này không?'
        }
        confirmLabel={confirmAction?.action === 'approve' ? 'Duyệt RMA' : 'Từ chối'}
        cancelLabel="Quay lại"
        danger={confirmAction?.action === 'reject'}
        onConfirm={() => confirmAction && handleProcess(confirmAction.id, confirmAction.action)}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
};
