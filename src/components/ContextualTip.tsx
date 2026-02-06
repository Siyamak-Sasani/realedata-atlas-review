import React, { useState, useEffect } from 'react';
import { X, Info, CheckCircle, AlertTriangle, Lightbulb } from 'lucide-react';

interface ContextualTipProps {
  id: string;
  title?: string;
  message: string;
  type?: 'info' | 'success' | 'warning' | 'tip';
  position?: 'top' | 'bottom' | 'inline';
  showOnce?: boolean;
}

export const ContextualTip: React.FC<ContextualTipProps> = ({
  id,
  title,
  message,
  type = 'tip',
  position = 'inline',
  showOnce = true,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const storageKey = `tip-dismissed-${id}`;

  useEffect(() => {
    if (showOnce) {
      const isDismissed = localStorage.getItem(storageKey);
      setIsVisible(!isDismissed);
    } else {
      setIsVisible(true);
    }
  }, [id, showOnce, storageKey]);

  const handleDismiss = () => {
    if (showOnce) {
      localStorage.setItem(storageKey, 'true');
    }
    setIsVisible(false);
  };

  if (!isVisible) return null;

  const getIcon = () => {
    switch (type) {
      case 'info':
        return <Info className="w-5 h-5" />;
      case 'success':
        return <CheckCircle className="w-5 h-5" />;
      case 'warning':
        return <AlertTriangle className="w-5 h-5" />;
      case 'tip':
        return <Lightbulb className="w-5 h-5" />;
    }
  };

  const getStyles = () => {
    switch (type) {
      case 'info':
        return 'bg-blue-50 border-blue-200 text-blue-800';
      case 'success':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200 text-yellow-800';
      case 'tip':
        return 'bg-purple-50 border-purple-200 text-purple-800';
    }
  };

  const positionClasses = position === 'top' 
    ? 'mb-4' 
    : position === 'bottom' 
    ? 'mt-4' 
    : '';

  return (
    <div className={`border rounded-lg p-4 ${getStyles()} ${positionClasses} relative`}>
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {getIcon()}
        </div>
        <div className="flex-1">
          {title && <h4 className="font-semibold mb-1">{title}</h4>}
          <p className="text-sm">{message}</p>
        </div>
        <button
          onClick={handleDismiss}
          className="flex-shrink-0 hover:opacity-70 transition-opacity"
          aria-label="Dismiss tip"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
