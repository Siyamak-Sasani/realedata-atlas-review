import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export const useKeyboardShortcuts = () => {
  const navigate = useNavigate();
  const [lastKey, setLastKey] = useState('');
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Ignore if typing in input/textarea/contenteditable
      const target = e.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        return;
      }

      // Cmd/Ctrl + K = Focus Search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.querySelector('[data-search-input]') as HTMLInputElement;
        if (searchInput) {
          searchInput.focus();
        }
      }

      // Cmd/Ctrl + E = Export
      if ((e.metaKey || e.ctrlKey) && e.key === 'e') {
        e.preventDefault();
        const exportBtn = document.querySelector('[data-export-csv]') as HTMLButtonElement;
        if (exportBtn) {
          exportBtn.click();
        }
      }

      // Cmd/Ctrl + B = Toggle Bulk Mode
      if ((e.metaKey || e.ctrlKey) && e.key === 'b') {
        e.preventDefault();
        const selectAllBtn = document.querySelector('[data-select-all]') as HTMLButtonElement;
        if (selectAllBtn) {
          selectAllBtn.click();
        }
      }

      // Escape = Clear/Close
      if (e.key === 'Escape') {
        const clearBtn = document.querySelector('[data-clear-selection]') as HTMLButtonElement;
        if (clearBtn) {
          clearBtn.click();
        }
      }

      // ? = Show shortcuts help
      if (e.key === '?' && !e.shiftKey) {
        e.preventDefault();
        setShowHelp(true);
      }

      // G then D = Go to Dashboard
      if (e.key === 'd' && lastKey === 'g') {
        navigate('/');
      }

      // G then P = Go to Properties/Listings
      if (e.key === 'p' && lastKey === 'g') {
        navigate('/listings');
      }

      // G then U = Go to Upload
      if (e.key === 'u' && lastKey === 'g') {
        navigate('/smart-bulk-upload');
      }

      // G then A = Go to Analytics
      if (e.key === 'a' && lastKey === 'g') {
        navigate('/analytics');
      }

      // Update last key
      setLastKey(e.key);
      setTimeout(() => setLastKey(''), 1000);
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [navigate, lastKey]);

  return { showHelp, setShowHelp };
};



