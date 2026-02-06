/**
 * WebSocket Hook for Real-Time Notifications
 * 
 * Connects to the backend WebSocket endpoint and manages notifications
 * Created: 2025-10-17
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  data?: any;
  timestamp: string;
  isRead?: boolean;
}

interface UseWebSocketReturn {
  isConnected: boolean;
  notifications: Notification[];
  unreadCount: number;
  markAsRead: (notificationId: string) => void;
  clearNotification: (notificationId: string) => void;
  clearAll: () => void;
}

export const useWebSocket = (userId: string): UseWebSocketReturn => {
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout>>();
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 10;
  
  const connect = useCallback(() => {
    if (!userId) {
      console.warn('Cannot connect WebSocket: No user ID');
      return;
    }
    
    // Get JWT token from localStorage
    const token = localStorage.getItem('token');
    if (!token) {
      console.warn('Cannot connect WebSocket: No auth token');
      return;
    }
    
    // Determine WebSocket URL
    // Uses VITE_WS_HOST env var if set, otherwise falls back to current host
    const wsProtocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = import.meta.env.VITE_WS_HOST || window.location.host;
    const wsUrl = `${wsProtocol}//${wsHost}/ws/${userId}?token=${token}`;
    
    console.log(`🔌 Connecting to WebSocket: ${wsProtocol}//${wsHost}/ws/${userId}`);
    
    try {
      const ws = new WebSocket(wsUrl);
      
      ws.onopen = () => {
        console.log('✅ WebSocket connected');
        setIsConnected(true);
        reconnectAttempts.current = 0;
        
        // Clear reconnect timeout if exists
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
        }
        
        // Send ping every 30 seconds to keep connection alive
        const pingInterval = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          } else {
            clearInterval(pingInterval);
          }
        }, 30000);
        
        // Store interval ID to clear later
        (ws as any).pingInterval = pingInterval;
      };
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          // Handle different message types
          if (data.type === 'connected') {
            console.log('📬 WebSocket handshake complete');
            return;
          }
          
          if (data.type === 'pong') {
            // Heartbeat response
            return;
          }
          
          // It's a notification
          const notification: Notification = {
            id: data.id,
            type: data.type,
            title: data.title,
            message: data.message,
            data: data.data,
            timestamp: data.timestamp,
            isRead: false
          };
          
          console.log('📬 Notification received:', notification);
          
          // Add to notifications list (prepend to show newest first)
          setNotifications(prev => [notification, ...prev]);
          
          // Show toast notification
          showNotificationToast(notification);
          
          // Trigger custom event for components to listen
          window.dispatchEvent(new CustomEvent('notification', { detail: notification }));
          
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };
      
      ws.onerror = (error) => {
        console.error('❌ WebSocket error:', error);
      };
      
      ws.onclose = (event) => {
        console.log(`🔌 WebSocket disconnected (code: ${event.code}, reason: ${event.reason || 'unknown'})`);
        setIsConnected(false);
        
        // Clear ping interval
        if ((ws as any).pingInterval) {
          clearInterval((ws as any).pingInterval);
        }
        
        // Attempt to reconnect with exponential backoff
        if (reconnectAttempts.current < maxReconnectAttempts) {
          const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000);
          reconnectAttempts.current++;
          
          console.log(`🔄 Attempting to reconnect in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})`);
          
          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        } else {
          console.error('❌ Max reconnection attempts reached. Please refresh the page.');
          toast.error('Lost connection to server. Please refresh the page.', { duration: 10000 });
        }
      };
      
      wsRef.current = ws;
      
    } catch (error) {
      console.error('Failed to create WebSocket:', error);
    }
  }, [userId]);
  
  useEffect(() => {
    if (userId) {
      connect();
    }
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, [userId, connect]);
  
  const markAsRead = useCallback((notificationId: string) => {
    setNotifications(prev =>
      prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
    );
    
    // Send mark as read message to server
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'mark_read',
        notification_id: notificationId
      }));
    }
  }, []);
  
  const clearNotification = useCallback((notificationId: string) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  }, []);
  
  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);
  
  const unreadCount = notifications.filter(n => !n.isRead).length;
  
  return {
    isConnected,
    notifications,
    unreadCount,
    markAsRead,
    clearNotification,
    clearAll
  };
};

const showNotificationToast = (notification: Notification) => {
  const icon = {
    new_property: '🏢',
    property_sold: '💰',
    import_complete: '✅',
    import_error: '❌',
    system_alert: '⚠️',
    message: '💬'
  }[notification.type] || '📬';
  
  toast.custom(
    (t) => (
      <div
        className={`${
          t.visible ? 'animate-enter' : 'animate-leave'
        } max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}
        style={{ zIndex: 9999 }}
      >
        <div className="flex-1 w-0 p-4">
          <div className="flex items-start">
            <div className="flex-shrink-0 pt-0.5 text-2xl">
              {icon}
            </div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-gray-900">
                {notification.title}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {notification.message}
              </p>
            </div>
          </div>
        </div>
        <div className="flex border-l border-gray-200">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-blue-600 hover:text-blue-500 focus:outline-none"
          >
            Close
          </button>
        </div>
      </div>
    ),
    { duration: 5000 }
  );
};

