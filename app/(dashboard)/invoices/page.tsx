'use client';

import { useState, useEffect } from 'react';
import { useTeam } from '@/lib/team-context';
import { usePeriod } from '@/lib/period-context';
import { invoicesApi, leadsApi } from '@/lib/api';
import { INVOICE_STATUSES } from '@/lib/constants';
import { formatCurrency, formatDate } from '@/lib/utils';
import PermissionDenied from '@/components/PermissionDenied';
import {
  Plus,
  Search,
  FileText,
  Loader2,
  X,
  Eye,
  Send,
  CheckCircle,
} from 'lucide-react';

interface Invoice {
  id: string;
  invoiceNumber: string;
  status: string;
  invoiceDate: string;
  dueDate: string;
  subtotal: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  lead?: {
    id: string;
    title: string;
    companyName?: string;
  };
}

interface Lead {
  id: string;
  title: string;
  companyName?: string;
}

export default function InvoicesPage() {
  const { hasPermission } = useTeam();
  const { getApiParams } = usePeriod();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState<{ isOpen: boolean; action: string; resource: string }>({
    isOpen: false,
    action: '',
    resource: '',
  });

  useEffect(() => {
    fetchInvoices();
    fetchLeads();
  }, [statusFilter, getApiParams]);

  const fetchInvoices = async () => {
    try {
      const params: any = statusFilter ? { status: statusFilter } : {};
      
      // Add period filter parameters
      const periodParams = getApiParams();
      if (periodParams.year !== undefined) params.year = periodParams.year;
      if (periodParams.month !== undefined) params.month = periodParams.month;
      
      const response = await invoicesApi.getAll(params);
      const invoicesData = response.data.data?.invoices || response.data.data || [];
      setInvoices(Array.isArray(invoicesData) ? invoicesData : []);
    } catch (error) {
      console.error('Error fetching invoices:', error);
      setInvoices([]);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLeads = async () => {
    try {
      const response = await leadsApi.getAll({ stage: 'WON' });
      setLeads(response.data.data.leads || []);
    } catch (error) {
      console.error('Error fetching leads:', error);
    }
  };

  const handleStatusChange = async (id: string, status: string) => {
    // Check permission
    if (!hasPermission('invoices', 'update')) {
      setPermissionDenied({ isOpen: true, action: 'update', resource: 'invoices' });
      return;
    }

    try {
      await invoicesApi.updateStatus(id, status);
      await fetchInvoices();
    } catch (error: any) {
      console.error('Error updating invoice status:', error);
      const errorMessage = error.response?.data?.message || 'Failed to update invoice status';
      alert(errorMessage);
    }
  };

  const handleViewInvoice = (id: string) => {
    if (!hasPermission('invoices', 'read')) {
      setPermissionDenied({ isOpen: true, action: 'read', resource: 'invoices' });
      return;
    }
    setSelectedInvoice(id);
  };

  const getStatusColor = (status: string) => {
    const found = INVOICE_STATUSES.find((s) => s.key === status);
    return found?.color || 'bg-gray-100 text-gray-600';
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Invoices</h1>
          <p className="text-muted text-sm mt-1">Manage and track your invoices</p>
        </div>
        {hasPermission('invoices', 'create') && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90"
          >
            <Plus className="w-4 h-4" />
            Create Invoice
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search invoices..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
        >
          <option value="">All Status</option>
          {INVOICE_STATUSES.map((status) => (
            <option key={status.key} value={status.key}>
              {status.label}
            </option>
          ))}
        </select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="text-sm text-muted">Total Invoices</p>
          <p className="text-2xl font-bold mt-1">{invoices.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="text-sm text-muted">Draft</p>
          <p className="text-2xl font-bold mt-1">
            {invoices.filter((i) => i.status === 'DRAFT').length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="text-sm text-muted">Sent</p>
          <p className="text-2xl font-bold mt-1">
            {invoices.filter((i) => i.status === 'SENT').length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <p className="text-sm text-muted">Paid</p>
          <p className="text-2xl font-bold mt-1 text-green-600">
            {invoices.filter((i) => i.status === 'PAID').length}
          </p>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-100">
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Invoice
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Lead / Company
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Date
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Due Date
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Amount
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Status
              </th>
              <th className="text-left text-xs font-semibold text-muted uppercase tracking-wide px-5 py-4">
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center text-muted py-12">
                  No invoices found
                </td>
              </tr>
            ) : (
              invoices.map((invoice) => (
                <tr key={invoice.id} className="border-b border-gray-50 hover:bg-gray-50/50">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-primary" />
                      </div>
                      <span className="font-medium text-sm">{invoice.invoiceNumber}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <p className="text-sm font-medium">{invoice.lead?.title || '-'}</p>
                    <p className="text-xs text-muted">{invoice.lead?.companyName || ''}</p>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm">{formatDate(invoice.invoiceDate)}</span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm">{formatDate(invoice.dueDate)}</span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-sm font-semibold">
                      {formatCurrency(invoice.totalAmount)}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        invoice.status
                      )}`}
                    >
                      {INVOICE_STATUSES.find((s) => s.key === invoice.status)?.label || invoice.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      {hasPermission('invoices', 'read') && (
                        <button 
                          onClick={() => handleViewInvoice(invoice.id)}
                          className="p-2 hover:bg-gray-100 rounded-lg text-gray-500" 
                          title="View"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      )}
                      {hasPermission('invoices', 'update') && invoice.status === 'DRAFT' && (
                        <button
                          onClick={() => handleStatusChange(invoice.id, 'SENT')}
                          className="p-2 hover:bg-blue-50 rounded-lg text-blue-500"
                          title="Send"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      )}
                      {hasPermission('invoices', 'update') && invoice.status === 'SENT' && (
                        <button
                          onClick={() => handleStatusChange(invoice.id, 'PAID')}
                          className="p-2 hover:bg-green-50 rounded-lg text-green-500"
                          title="Mark as Paid"
                        >
                          <CheckCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Invoice Modal */}
      {showAddModal && (
        <AddInvoiceModal
          leads={leads}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            fetchInvoices();
          }}
        />
      )}

      {/* View Invoice Modal */}
      {selectedInvoice && (
        <ViewInvoiceModal
          invoiceId={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {/* Permission Denied Notification */}
      <PermissionDenied
        isOpen={permissionDenied.isOpen}
        onClose={() => setPermissionDenied({ isOpen: false, action: '', resource: '' })}
        action={permissionDenied.action}
        resource={permissionDenied.resource}
      />
    </div>
  );
}

function AddInvoiceModal({
  leads,
  onClose,
  onSuccess,
}: {
  leads: Lead[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    leadId: '',
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: '',
    notes: '',
    taxRate: 10,
  });
  const [items, setItems] = useState([
    { itemName: '', quantity: 1, unitPrice: '' as unknown as number },
  ]);

  const addItem = () => {
    setItems([...items, { itemName: '', quantity: 1, unitPrice: '' as unknown as number }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: string, value: string | number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const taxAmount = subtotal * (formData.taxRate / 100);
  const total = subtotal + taxAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const validItems = items
        .filter((item) => item.itemName.trim() && item.quantity > 0 && item.unitPrice > 0)
        .map(({ itemName, quantity, unitPrice }) => ({
          itemName: itemName.trim(),
          quantity: Number(quantity),
          unitPrice: Number(unitPrice),
        }));

      if (validItems.length === 0) {
        alert('Please add at least one valid item');
        setIsLoading(false);
        return;
      }

      await invoicesApi.create({
        leadId: formData.leadId,
        invoiceDate: formData.invoiceDate,
        dueDate: formData.dueDate,
        notes: formData.notes || undefined,
        taxRate: formData.taxRate,
        items: validItems,
      });
      onSuccess();
    } catch (error) {
      console.error('Error creating invoice:', error);
      alert('Failed to create invoice. Please check all fields.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <h2 className="text-lg font-bold">Create Invoice</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Lead *</label>
            <select
              value={formData.leadId}
              onChange={(e) => setFormData({ ...formData, leadId: e.target.value })}
              required
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Select lead</option>
              {leads.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.title} {lead.companyName && `(${lead.companyName})`}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Date *</label>
              <input
                type="date"
                value={formData.invoiceDate}
                onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Due Date *</label>
              <input
                type="date"
                value={formData.dueDate}
                onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                required
                className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700">Items *</label>
              <button
                type="button"
                onClick={addItem}
                className="text-sm text-primary font-medium hover:underline"
              >
                + Add Item
              </button>
            </div>
            <div className="space-y-3">
              {items.map((item, index) => (
                <div key={index} className="flex gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className="flex-1">
                    <input
                      type="text"
                      placeholder="Item name"
                      value={item.itemName}
                      onChange={(e) => updateItem(index, 'itemName', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="w-20">
                    <input
                      type="number"
                      placeholder="Qty"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="w-32">
                    <input
                      type="number"
                      placeholder="Price"
                      min="0"
                      step="0.01"
                      value={item.unitPrice === 0 ? '' : item.unitPrice}
                      onChange={(e) => updateItem(index, 'unitPrice', e.target.value === '' ? 0 : parseFloat(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(index)}
                    className="p-2 hover:bg-red-50 rounded-lg text-red-500"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Summary */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Tax ({formData.taxRate}%)</span>
              <span>{formatCurrency(taxAmount)}</span>
            </div>
            <div className="flex justify-between font-semibold border-t border-gray-200 pt-2">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
            <textarea
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              rows={2}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              placeholder="Additional notes..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-5 py-2.5 bg-primary text-white rounded-xl text-sm font-medium hover:bg-primary/90 disabled:opacity-50 flex items-center gap-2"
            >
              {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
              Create Invoice
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ViewInvoiceModal({
  invoiceId,
  onClose,
}: {
  invoiceId: string;
  onClose: () => void;
}) {
  const [invoice, setInvoice] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchInvoice();
  }, [invoiceId]);

  const fetchInvoice = async () => {
    try {
      const response = await invoicesApi.getById(invoiceId);
      setInvoice(response.data.data);
    } catch (error) {
      console.error('Error fetching invoice:', error);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  if (!invoice) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold">Invoice Details</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-lg">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Header Info */}
          <div className="grid grid-cols-2 gap-6">
            <div>
              <p className="text-sm text-muted mb-1">Invoice Number</p>
              <p className="font-semibold">{invoice.invoiceNumber}</p>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Status</p>
              <span
                className={`inline-block px-2.5 py-1 rounded-full text-xs font-medium ${
                  invoice.status === 'DRAFT'
                    ? 'bg-gray-100 text-gray-600'
                    : invoice.status === 'SENT'
                    ? 'bg-blue-100 text-blue-600'
                    : 'bg-green-100 text-green-600'
                }`}
              >
                {invoice.status}
              </span>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Invoice Date</p>
              <p className="font-semibold">{formatDate(invoice.invoiceDate)}</p>
            </div>
            <div>
              <p className="text-sm text-muted mb-1">Due Date</p>
              <p className="font-semibold">{formatDate(invoice.dueDate)}</p>
            </div>
          </div>

          {/* Lead Info */}
          {invoice.lead && (
            <div className="p-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-muted mb-2">Lead / Company</p>
              <p className="font-semibold">{invoice.lead.title}</p>
              {invoice.lead.companyName && (
                <p className="text-sm text-muted">{invoice.lead.companyName}</p>
              )}
            </div>
          )}

          {/* Items */}
          <div>
            <p className="text-sm font-semibold text-muted mb-3">Items</p>
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left text-xs font-semibold text-muted px-4 py-3">Item</th>
                    <th className="text-right text-xs font-semibold text-muted px-4 py-3">Qty</th>
                    <th className="text-right text-xs font-semibold text-muted px-4 py-3">Price</th>
                    <th className="text-right text-xs font-semibold text-muted px-4 py-3">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items?.map((item: any, index: number) => (
                    <tr key={index} className="border-t border-gray-100">
                      <td className="px-4 py-3 text-sm">{item.itemName}</td>
                      <td className="px-4 py-3 text-sm text-right">{item.quantity}</td>
                      <td className="px-4 py-3 text-sm text-right">{formatCurrency(item.unitPrice)}</td>
                      <td className="px-4 py-3 text-sm text-right font-semibold">
                        {formatCurrency(item.totalPrice)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals */}
          <div className="border-t border-gray-200 pt-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <span className="font-semibold">{formatCurrency(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted">Tax ({invoice.taxRate}%)</span>
              <span className="font-semibold">{formatCurrency(invoice.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-2 border-t border-gray-200">
              <span>Total</span>
              <span>{formatCurrency(invoice.totalAmount)}</span>
            </div>
          </div>

          {/* Notes */}
          {invoice.notes && (
            <div className="p-4 bg-gray-50 rounded-xl">
              <p className="text-sm text-muted mb-1">Notes</p>
              <p className="text-sm">{invoice.notes}</p>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 p-6 border-t border-gray-100">
          <button
            onClick={onClose}
            className="px-5 py-2.5 border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
