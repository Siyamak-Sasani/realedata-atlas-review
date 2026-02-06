import { X } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const KeyboardShortcutsModal = ({ isOpen, onClose }: KeyboardShortcutsModalProps) => {
  if (!isOpen) return null;

  const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  const modKey = isMac ? '⌘' : 'Ctrl';

  const shortcuts = [
    { keys: [`${modKey}`, 'K'], description: 'Focus search' },
    { keys: [`${modKey}`, 'E'], description: 'Export to CSV' },
    { keys: [`${modKey}`, 'B'], description: 'Toggle bulk select' },
    { keys: ['Esc'], description: 'Clear selection / Close modal' },
    { keys: ['?'], description: 'Show this help' },
    { keys: ['G', 'D'], description: 'Go to Dashboard', isSequence: true },
    { keys: ['G', 'P'], description: 'Go to Properties', isSequence: true },
    { keys: ['G', 'U'], description: 'Go to Upload', isSequence: true },
    { keys: ['G', 'A'], description: 'Go to Analytics', isSequence: true },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999]">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center p-6 border-b sticky top-0 bg-white rounded-t-xl">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              ⌨️ Keyboard Shortcuts
            </h2>
            <p className="text-sm text-gray-600 mt-1">Navigate faster with keyboard commands</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6">
          <div className="space-y-3">
            {shortcuts.map((shortcut, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition"
              >
                <span className="text-gray-700">{shortcut.description}</span>
                <div className="flex items-center gap-1">
                  {shortcut.keys.map((key, keyIdx) => (
                    <span key={keyIdx}>
                      <kbd className="px-3 py-1.5 bg-white border-2 border-gray-300 rounded-lg text-sm font-mono font-semibold text-gray-800 shadow-sm">
                        {key}
                      </kbd>
                      {keyIdx < shortcut.keys.length - 1 && (
                        <span className="mx-1 text-gray-400">
                          {shortcut.isSequence ? 'then' : '+'}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">💡 Pro Tips</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Use <kbd className="px-2 py-0.5 bg-white rounded text-xs">G</kbd> shortcuts for quick navigation</li>
              <li>• Press <kbd className="px-2 py-0.5 bg-white rounded text-xs">?</kbd> anytime to show this help</li>
              <li>• Keyboard shortcuts work on any page</li>
            </ul>
          </div>
        </div>

        <div className="p-6 border-t bg-gray-50 rounded-b-xl">
          <button
            onClick={onClose}
            className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
          >
            Got it!
          </button>
        </div>
      </div>
    </div>
  );
};

export default KeyboardShortcutsModal;



