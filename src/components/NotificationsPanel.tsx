/**
 * Notifications Panel Component
 * 
 * Displays real-time notifications with dropdown panel
 * Created: 2025-10-17
 */

import React, { useState } from 'react';
import { useWebSocket } from '../hooks/useWebSocket.tsx';
import { Bell, X, Check, Trash2 } from 'lucide-react';
import axios from 'axios';
import toast from 'react-hot-toast';

interface NotificationsPanelProps {
  userId: string;
}

export const NotificationsPanel: React.FC<NotificationsPanelProps> = ({ userId }) => {
  const { isConnected, notifications, unreadCount, markAsRead, clearNotification, clearAll } = useWebSocket(userId);
  const [isOpen, setIsOpen] = useState(false);
  
  const handleMarkAsRead = async (notificationId: string) => {
    markAsRead(notificationId);
    
    // Also call API to persist
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `/api/notifications/${notificationId}/read`,
        {},
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  };
  
  const handleDelete = async (notificationId: string) => {
    clearNotification(notificationId);
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(
        `/api/notifications/${notificationId}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
    } catch (error) {
      console.error('Failed to delete notification:', error);
    }
  };
  
  const handleMarkAllAsRead = async () => {
    // Mark all as read locally
    notifications.forEach(n => markAsRead(n.id));
    
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        '/api/notifications/mark-all-read',
        {},
        { headers: { 'Authorization': `Bearer ${token}` } }
      );
      toast.success('All notifications marked as read');
    } catch (error) {
      console.error('Failed to mark all as read:', error);
      toast.error('Failed to mark all as read');
    }
  };
  
  const handleClearAll = () => {
    if (confirm('Clear all notifications? This cannot be undone.')) {
      clearAll();
      toast.success('All notifications cleared');
    }
  };
  
  return (
    <div className="relative">
      {/* Notification Bell Icon */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-900 transition-colors rounded-lg hover:bg-gray-100"
        title="Notifications"
      >
        <Bell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
        {!isConnected && (
          <span className="absolute bottom-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse" title="Disconnected" />
        )}
      </button>
      
      {/* Notifications Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          
          {/* Dropdown Panel */}
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border border-gray-200 z-50 max-h-[32rem] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 sticky top-0">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-gray-900">Notifications</h3>
                {unreadCount > 0 && (
                  <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500 animate-pulse'}`} />
                  <span className="text-xs text-gray-500">
                    {isConnected ? 'Live' : 'Reconnecting...'}
                  </span>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            
            {/* Actions */}
            {notifications.length > 0 && (
              <div className="p-2 border-b border-gray-200 flex gap-2 bg-gray-50">
                <button
                  onClick={handleMarkAllAsRead}
                  className="text-xs px-3 py-1 bg-blue-100 text-blue-600 rounded hover:bg-blue-200 transition-colors flex items-center gap-1"
                >
                  <Check className="w-3 h-3" /> Mark all read
                </button>
                <button
                  onClick={handleClearAll}
                  className="text-xs px-3 py-1 bg-gray-100 text-gray-600 rounded hover:bg-gray-200 transition-colors flex items-center gap-1"
                >
                  <Trash2 className="w-3 h-3" /> Clear all
                </button>
              </div>
            )}
            
            {/* Notifications List */}
            <div className="overflow-y-auto flex-1">
              {notifications.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <div className="text-4xl mb-2">📭</div>
                  <p className="font-medium">No notifications yet</p>
                  <p className="text-sm mt-1">You'll be notified about important updates</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {notifications.map((notification) => (
                    <NotificationItem
                      key={notification.id}
                      notification={notification}
                      onMarkAsRead={handleMarkAsRead}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

interface NotificationItemProps {
  notification: any;
  onMarkAsRead: (id: string) => void;
  onDelete: (id: string) => void;
}

const NotificationItem: React.FC<NotificationItemProps> = ({ notification, onMarkAsRead, onDelete }) => {
  const [isHovered, setIsHovered] = useState(false);
  
  const getNotificationIcon = (type: string) => {
    const icons = {
      new_property: '🏢',
      property_sold: '💰',
      import_complete: '✅',
      import_error: '❌',
      system_alert: '⚠️',
      message: '💬'
    };
    return icons[type as keyof typeof icons] || '📬';
  };
  
  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    if (diffMins < 10080) return `${Math.floor(diffMins / 1440)}d ago`;
    return date.toLocaleDateString();
  };
  
  return (
    <div
      className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors relative ${
        !notification.isRead ? 'bg-blue-50 border-l-4 border-blue-500' : ''
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={() => !notification.isRead && onMarkAsRead(notification.id)}
    >
      <div className="flex items-start gap-3">
        <div className="text-2xl flex-shrink-0">
          {getNotificationIcon(notification.type)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium text-gray-900">
              {notification.title}
            </p>
            {!notification.isRead && (
              <div className="w-2 h-2 bg-blue-500 rounded-full flex-shrink-0 mt-1" />
            )}
          </div>
          <p className="text-sm text-gray-600 mt-1 line-clamp-2">
            {notification.message}
          </p>
          <div className="flex items-center justify-between mt-2">
            <p className="text-xs text-gray-400">
              {formatTimestamp(notification.timestamp)}
            </p>
            {isHovered && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(notification.id);
                }}
                className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" /> Delete
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default NotificationsPanel;

