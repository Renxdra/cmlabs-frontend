'use client';

import { useEffect, useState } from 'react';
import { 
  ExternalLink, 
  CheckCircle, 
  XCircle, 
  Clock,
  Loader2,
  FileText
} from 'lucide-react';
import { subscriptionApi, BillingHistoryItem } from '@/lib/api';
import { Button, Card, Badge, Loading, EmptyState } from '@/components/ui';

const formatPrice = (amount: number, currency: string = 'IDR') => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
  }).format(amount);
};

const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('id-ID', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'PAID':
      return <Badge variant="success">Paid</Badge>;
    case 'PENDING':
      return <Badge variant="warning">Pending</Badge>;
    case 'FAILED':
      return <Badge variant="danger">Failed</Badge>;
    case 'EXPIRED':
      return <Badge>Expired</Badge>;
    default:
      return <Badge>{status}</Badge>;
  }
};

export default function BillingPage() {
  const [invoices, setInvoices] = useState<BillingHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const response = await subscriptionApi.getBillingHistory();
      setInvoices(response.data.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load billing history');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loading size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Billing History</h1>
          <p className="text-muted">View your payment history and download invoices</p>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600">
          {error}
        </div>
      )}

      <Card padding="none">
        {invoices.length === 0 ? (
          <EmptyState
            icon={<FileText className="w-12 h-12 text-muted" />}
            title="No billing history"
            description="Your payment history will appear here after your first subscription payment."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-line">
                  <th className="text-left p-4 text-sm font-medium text-muted">Invoice</th>
                  <th className="text-left p-4 text-sm font-medium text-muted">Date</th>
                  <th className="text-left p-4 text-sm font-medium text-muted">Amount</th>
                  <th className="text-left p-4 text-sm font-medium text-muted">Status</th>
                  <th className="text-right p-4 text-sm font-medium text-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-line/50 hover:bg-gray-50/50">
                    <td className="p-4">
                      <div>
                        <p className="font-medium">{invoice.invoiceNumber}</p>
                        {invoice.paymentMethod && (
                          <p className="text-sm text-muted">{invoice.paymentMethod}</p>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-sm">
                      {invoice.paidAt ? formatDate(invoice.paidAt) : formatDate(invoice.createdAt)}
                    </td>
                    <td className="p-4 font-medium">
                      {formatPrice(invoice.amount, invoice.currency)}
                    </td>
                    <td className="p-4">
                      {getStatusBadge(invoice.status)}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {invoice.invoiceUrl && (
                          <a
                            href={invoice.invoiceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-primary hover:underline flex items-center gap-1"
                          >
                            View <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
