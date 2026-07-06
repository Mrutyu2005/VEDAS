import { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';
import { getRecentAlerts } from '../api';

const NotificationContext = createContext();

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [toasts, setToasts] = useState([]);
  
  // Track IDs that have been toasted to prevent duplicates
  const alreadyToasted = useRef(new Set());
  const intervalId = useRef(null);

  // Load seen IDs from localStorage
  const getSeenIds = () => {
    const stored = localStorage.getItem('cpp_seen_alert_ids');
    if (!stored) return new Set();
    try {
      return new Set(JSON.parse(stored));
    } catch (e) {
      console.error('Failed to parse seen alert IDs', e);
      return new Set();
    }
  };

  const saveSeenIds = (idsSet) => {
    localStorage.setItem('cpp_seen_alert_ids', JSON.stringify(Array.from(idsSet)));
  };

  const addToast = (alert) => {
    const toastId = alert.id || Math.random().toString(36).substring(2, 9);
    const duration = alert.severity === 'Alert' ? 8000 : 6000;
    
    setToasts((prev) => [
      ...prev,
      {
        id: toastId,
        alert,
        dismissed: false,
      },
    ]);
  };

  const dismissToast = (id) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, dismissed: true } : t))
    );
    // Remove from array after transition completes
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 300);
  };

  const pollAlerts = async () => {
    if (!user) return;
    try {
      const data = await getRecentAlerts();
      const alerts = data?.alerts || [];
      setNotifications(alerts);

      const seenIds = getSeenIds();
      let unread = 0;
      
      alerts.forEach((alert) => {
        if (!seenIds.has(alert.id)) {
          unread += 1;
          
          // Toast Alert or Watch severity
          if (alert.severity === 'Alert' || alert.severity === 'Watch') {
            if (!alreadyToasted.current.has(alert.id)) {
              alreadyToasted.current.add(alert.id);
              addToast(alert);
            }
          }
        }
      });
      
      setUnreadCount(unread);
    } catch (error) {
      console.error('Failed to poll recent alerts', error);
    }
  };

  // Start/Stop polling based on Auth state
  useEffect(() => {
    if (user) {
      // First poll immediately
      pollAlerts();
      
      // Setup interval
      intervalId.current = setInterval(() => {
        pollAlerts();
      }, 30000);
    } else {
      // Clean up when user logs out
      if (intervalId.current) {
        clearInterval(intervalId.current);
        intervalId.current = null;
      }
      setNotifications([]);
      setUnreadCount(0);
      setToasts([]);
      alreadyToasted.current.clear();
    }

    return () => {
      if (intervalId.current) {
        clearInterval(intervalId.current);
        intervalId.current = null;
      }
    };
  }, [user]);

  const markAllRead = () => {
    const seenIds = getSeenIds();
    notifications.forEach((n) => {
      if (n.id) seenIds.add(n.id);
    });
    saveSeenIds(seenIds);
    setUnreadCount(0);
  };

  const clearAll = () => {
    setNotifications([]);
    setUnreadCount(0);
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        toasts,
        markAllRead,
        clearAll,
        dismissToast,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => useContext(NotificationContext);
