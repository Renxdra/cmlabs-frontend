'use client';

import { useEffect } from 'react';
import { AlertTriangle, X } from 'lucide-react';

interface PermissionDeniedProps {
  isOpen: boolean;
  onClose: () => void;
  action?: string;
  resource?: string;
}

export default function PermissionDenied({ 
  isOpen, 
  onClose, 
  action = 'perform this action',
  resource = 'resource'
}: PermissionDeniedProps) {
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        onClose();
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed top-4 right-4 z-50 animate-in slide-in-from-right duration-300">
      <div className="bg-white rounded-xl border border-red-200 shadow-lg p-4 min-w-[320px] max-w-md">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-sm font-semibold text-gray-900">Akses Ditolak</h3>
            <p className="text-sm text-gray-600 mt-1">
              Anda tidak memiliki izin untuk {action === 'create' ? 'membuat' : action === 'update' ? 'mengubah' : action === 'delete' ? 'menghapus' : 'mengakses'} {resource === 'leads' ? 'lead' : resource === 'invoices' ? 'invoice' : resource}.
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Hubungi admin tim untuk mendapatkan akses.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
