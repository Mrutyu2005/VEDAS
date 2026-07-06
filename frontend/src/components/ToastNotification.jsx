import React, { useEffect, useState } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { AlertTriangle, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const ToastCard = ({ toast, onClose }) => {
  const { alert, id, dismissed } = toast;
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Trigger entrance animation on next render frame
    const timerEntrance = setTimeout(() => {
      setVisible(true);
    }, 50);
    
    // Auto dismiss countdown
    const duration = alert.severity === 'Alert' ? 8000 : 6000;
    const timerDismiss = setTimeout(() => {
      onClose(id);
    }, duration);

    return () => {
      clearTimeout(timerEntrance);
      clearTimeout(timerDismiss);
    };
  }, [alert.severity, id, onClose]);

  const isSlidOut = dismissed || !visible;
  const slideClass = isSlidOut ? 'translate-x-[120%]' : 'translate-x-0';
  
  const bgClass = alert.severity === 'Alert' ? 'bg-red-600' : 'bg-amber-500';
  const titleText = alert.severity === 'Alert' ? 'ALERT — Anomaly Detected' : 'WATCH — Anomaly Warning';

  const probPercent = alert.anomaly_probability 
    ? (alert.anomaly_probability * 100).toFixed(1) 
    : '0.0';
  const boilerEff = alert.boiler_eff_pct 
    ? alert.boiler_eff_pct.toFixed(1) 
    : 'N/A';
  const timestampStr = alert.timestamp 
    ? new Date(alert.timestamp).toLocaleString() 
    : '';

  return (
    <div
      onClick={() => {
        navigate('/history');
        onClose(id);
      }}
      className={`pointer-events-auto cursor-pointer ${bgClass} text-white rounded-lg shadow-lg p-4 w-80 flex items-start gap-3 transition-transform duration-300 ease-out transform ${slideClass} hover:scale-[1.02] active:scale-[0.98]`}
    >
      <div className="mt-0.5 shrink-0">
        <AlertTriangle size={20} className="text-white" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-sm tracking-wide">{titleText}</p>
        <p className="text-xs text-white/90 mt-1">
          Boiler Eff: {boilerEff}% | Prob: {probPercent}%
        </p>
        <p className="text-[10px] text-white/80 mt-1 uppercase tracking-wider">
          Shift {alert.shift || 'N/A'} | {timestampStr}
        </p>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onClose(id);
        }}
        className="text-white/80 hover:text-white shrink-0 p-0.5 hover:bg-white/10 rounded transition-colors"
      >
        <X size={16} />
      </button>
    </div>
  );
};

const ToastNotification = () => {
  const { toasts, dismissToast } = useNotifications();

  return (
    <div className="fixed top-4 right-4 z-[9999] flex flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onClose={dismissToast} />
      ))}
    </div>
  );
};

export default ToastNotification;
