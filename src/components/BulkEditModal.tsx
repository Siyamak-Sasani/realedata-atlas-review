import { useState } from 'react';
import toast from 'react-hot-toast';
import { X } from 'lucide-react';

interface BulkEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (updates: {
    status?: string;
    price_adjustment?: number;
  }) => void;
  selectedCount: number;
  isLoading?: boolean;
}

const BulkEditModal = ({ isOpen, onClose, onSubmit, selectedCount, isLoading }: BulkEditModalProps) => {
  const [status, setStatus] = useState('');
  const [priceAdjustment, setPriceAdjustment] = useState<number>(0);

  if (!isOpen) return null;

  const handleSubmit = () => {
    const updates: any = {};
    
    if (status) {
      updates.status = status;
    }
    
    if (priceAdjustment !== 0) {
      updates.price_adjustment = priceAdjustment;
    }

    if (Object.keys(updates).length === 0) {
      toast.error('Please select at least one field to update');
      return;
    }

    onSubmit(updates);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-900">
            Bulk Edit {selectedCount} Properties
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Status Update */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Change Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="">-- No Change --</option>
              <option value="Available">✅ Available</option>
              <option value="Reserved">🟡 Reserved</option>
              <option value="Sold">✔️ Sold</option>
            </select>
          </div>

          {/* Price Adjustment */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Adjust Price (%)
            </label>
            <input
              type="number"
              placeholder="e.g., +10 or -5"
              value={priceAdjustment}
              onChange={(e) => setPriceAdjustment(parseFloat(e.target.value) || 0)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <p className="text-sm text-gray-500 mt-2">
              <span className="font-medium">Examples:</span><br />
              +10 = increase by 10%<br />
              -5 = decrease by 5%
            </p>
            {priceAdjustment !== 0 && (
              <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800">
                  {priceAdjustment > 0 ? '📈' : '📉'} Prices will {priceAdjustment > 0 ? 'increase' : 'decrease'} by {Math.abs(priceAdjustment)}%
                </p>
              </div>
            )}
          </div>

          {/* Preview */}
          {(status || priceAdjustment !== 0) && (
            <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <h3 className="font-semibold text-blue-900 mb-2">
                Changes to apply to {selectedCount} properties:
              </h3>
              <ul className="text-sm text-blue-800 space-y-1">
                {status && <li>• Status → {status}</li>}
                {priceAdjustment !== 0 && (
                  <li>• Price adjustment: {priceAdjustment > 0 ? '+' : ''}{priceAdjustment}%</li>
                )}
              </ul>
            </div>
          )}
        </div>

        <div className="flex gap-3 justify-end p-6 border-t bg-gray-50 rounded-b-lg">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isLoading}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? 'Applying Changes...' : 'Apply Changes'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BulkEditModal;


