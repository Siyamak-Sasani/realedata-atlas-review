import { Edit, Trash2, X } from 'lucide-react';

interface BulkActionBarProps {
  selectedCount: number;
  onEdit: () => void;
  onDelete: () => void;
  onClear: () => void;
  isLoading?: boolean;
}

const BulkActionBar = ({ selectedCount, onEdit, onDelete, onClear, isLoading }: BulkActionBarProps) => {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-blue-600 to-blue-700 text-white px-8 py-4 rounded-xl shadow-2xl flex items-center gap-6 z-50 animate-slide-up">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-white text-blue-600 rounded-full flex items-center justify-center font-bold">
          {selectedCount}
        </div>
        <span className="font-semibold text-lg">
          {selectedCount} {selectedCount === 1 ? 'property' : 'properties'} selected
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onEdit}
          disabled={isLoading}
          className="bg-white text-blue-600 px-5 py-2.5 rounded-lg hover:bg-gray-100 transition font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          <Edit className="w-4 h-4" />
          Edit
        </button>

        <button
          onClick={onDelete}
          disabled={isLoading}
          className="bg-red-500 text-white px-5 py-2.5 rounded-lg hover:bg-red-600 transition font-medium flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
        >
          <Trash2 className="w-4 h-4" />
          Delete
        </button>

        <button
          onClick={onClear}
          disabled={isLoading}
          className="text-white hover:text-gray-200 transition p-2 disabled:opacity-50"
          title="Clear selection"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default BulkActionBar;


