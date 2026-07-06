import { useState, useEffect } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle, Check, X, Bell } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { timeAgo } from '../utils/time';

const Alerts = () => {
  const { notifications, markAllRead } = useNotifications();
  const [activeTab, setActiveTab] = useState('All');

  const [ackIds, setAckIds] = useState(new Set());
  const [dismissedIds, setDismissedIds] = useState(new Set());

  useEffect(() => {
    try {
      const storedAck = localStorage.getItem('cpp_ack_ids');
      const storedDismiss = localStorage.getItem('cpp_dismissed_ids');
      if (storedAck) setAckIds(new Set(JSON.parse(storedAck)));
      if (storedDismiss) setDismissedIds(new Set(JSON.parse(storedDismiss)));
    } catch (e) { }
    // Mark as read in context when visiting the page
    markAllRead();
  }, []); // eslint-disable-line

  const acknowledgeAlert = (id) => {
    const newAcks = new Set(ackIds);
    newAcks.add(id);
    setAckIds(newAcks);
    localStorage.setItem('cpp_ack_ids', JSON.stringify([...newAcks]));
  };

  const dismissAlert = (id) => {
    const newDismissed = new Set(dismissedIds);
    newDismissed.add(id);
    setDismissedIds(newDismissed);
    localStorage.setItem('cpp_dismissed_ids', JSON.stringify([...newDismissed]));
  };

  // We only show Alert and Watch severities in this page, and hide dismissed ones
  const activeAlerts = notifications.filter(a => 
    (a.severity === 'Alert' || a.severity === 'Watch') && !dismissedIds.has(a.id)
  );

  const filteredAlerts = activeAlerts.filter(a => {
    const isCritical = a.severity === 'Alert';
    const isWarning = a.severity === 'Watch';

    if (activeTab === 'Unacknowledged') return !ackIds.has(a.id);
    if (activeTab === 'Critical') return isCritical;
    if (activeTab === 'Warning') return isWarning;
    return true;
  });

  const criticalCount = activeAlerts.filter(a => a.severity === 'Alert').length;
  const warningCount = activeAlerts.filter(a => a.severity === 'Watch').length;

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6 pb-12 pt-4">
      
      {/* Header & Tabs */}
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="bg-[#1F429C]/10 p-2 rounded-full">
              <Bell className="text-[#1F429C]" size={24} />
            </div>
            <div>
              <h2 className="text-slate-900 font-bold uppercase tracking-wide text-2xl drop-shadow-sm">Alert Center</h2>
              <p className="text-slate-700 text-sm font-bold mt-1">Manage and respond to system alerts.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex flex-col items-center justify-center bg-red-100 border border-red-200 px-4 py-2 rounded-md shadow-sm">
              <span className="text-xl font-extrabold text-red-600">{criticalCount}</span>
              <span className="text-[9px] uppercase font-bold text-red-700 tracking-widest">Critical</span>
            </div>
            <div className="flex flex-col items-center justify-center bg-amber-100 border border-amber-200 px-4 py-2 rounded-md shadow-sm">
              <span className="text-xl font-extrabold text-amber-600">{warningCount}</span>
              <span className="text-[9px] uppercase font-bold text-amber-700 tracking-widest">Warning</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-slate-200/50 pb-2">
          {['All', 'Unacknowledged', 'Critical', 'Warning'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 text-xs font-bold uppercase tracking-widest rounded-sm transition-all ${
                activeTab === tab 
                  ? 'bg-[#1F429C] text-white shadow-sm' 
                  : 'text-slate-600 hover:bg-slate-200/50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Alerts List */}
      <div className="flex flex-col gap-4">
        {filteredAlerts.length === 0 ? (
          <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-12 flex flex-col items-center justify-center text-slate-500">
            <CheckCircle size={48} className="text-green-500 mb-4 opacity-50" />
            <h3 className="text-lg font-bold text-slate-700 uppercase tracking-wide">All Clear</h3>
            <p className="text-sm font-medium mt-1">No alerts matching the selected criteria.</p>
          </div>
        ) : (
          filteredAlerts.map(alert => {
            const isCritical = alert.severity === 'Alert';
            const displaySeverity = isCritical ? 'Critical' : 'Warning';
            const Icon = isCritical ? AlertCircle : AlertTriangle;
            const color = isCritical ? 'text-red-500' : 'text-amber-500';
            const bg = isCritical ? 'bg-red-50' : 'bg-amber-50';
            const border = isCritical ? 'border-red-200' : 'border-amber-200';
            const isAck = ackIds.has(alert.id);

            return (
              <div 
                key={alert.id} 
                className={`flex flex-col md:flex-row gap-4 justify-between items-start md:items-center bg-white/80 backdrop-blur-md border ${border} rounded-sm shadow-sm p-4 hover:shadow-md transition-all ${isAck ? 'opacity-70 grayscale-[30%]' : ''}`}
              >
                <div className="flex gap-4">
                  <div className={`mt-1 ${color}`}>
                    <Icon size={24} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[10px] uppercase font-extrabold tracking-widest px-2 py-0.5 rounded-sm ${bg} ${color} border ${border}`}>
                        {displaySeverity}
                      </span>
                      <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 bg-slate-100 px-2 py-0.5 rounded-sm">
                        {alert.source || alert.equipment || 'SYSTEM'}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400">{timeAgo(alert.timestamp)}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900">
                      {isCritical ? `Anomaly Detected (Prob: ${(alert.anomaly_probability * 100).toFixed(1)}%)` : `Efficiency Warning (${alert.boiler_eff_pct?.toFixed(2)}%)`}
                    </h3>
                    <p className="text-xs font-semibold text-slate-600 mt-1">
                      {alert.desc || `System predicted an anomaly with ${alert.confidence} confidence.`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 w-full md:w-auto justify-end mt-4 md:mt-0">
                  {isAck ? (
                    <div className="flex items-center gap-1 text-green-600 px-4 py-2 text-xs font-bold uppercase tracking-wider">
                      <Check size={14} /> Acknowledged
                    </div>
                  ) : (
                    <button 
                      onClick={() => acknowledgeAlert(alert.id)}
                      className="bg-[#1F429C] hover:bg-[#153075] text-white px-4 py-2 rounded-sm text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-colors"
                    >
                      <Check size={14} /> Acknowledge
                    </button>
                  )}
                  <button 
                    onClick={() => dismissAlert(alert.id)}
                    className="text-slate-400 hover:text-red-500 hover:bg-red-50 p-2 rounded-sm transition-colors"
                    title="Dismiss"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};

export default Alerts;
