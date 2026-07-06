import { useState, useEffect } from 'react';
import { getSettings, updateSettings } from '../api';
import Spinner from '../components/Spinner';

const Settings = () => {
  const [alertThreshold, setAlertThreshold] = useState(0.85);
  const [watchThreshold, setWatchThreshold] = useState(0.60);
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [slackEnabled, setSlackEnabled] = useState(true);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [successToast, setSuccessToast] = useState('');
  const [errorToast, setErrorToast] = useState('');

  useEffect(() => {
    const fetchCurrentSettings = async () => {
      try {
        setLoading(true);
        const data = await getSettings();
        if (data) {
          setAlertThreshold(parseFloat(data.alert_threshold ?? '0.85'));
          setWatchThreshold(parseFloat(data.watch_threshold ?? '0.60'));
          setEmailEnabled(data.email_alerts_enabled === 'true');
          setSlackEnabled(data.slack_alerts_enabled === 'true');
        }
      } catch (err) {
        console.error('Failed to load settings', err);
        showErrorToast('Failed to load settings from server.');
      } finally {
        setLoading(false);
      }
    };
    fetchCurrentSettings();
  }, []);

  const showSuccessToast = (msg) => {
    setSuccessToast(msg);
    setTimeout(() => setSuccessToast(''), 3000);
  };

  const showErrorToast = (msg) => {
    setErrorToast(msg);
    setTimeout(() => setErrorToast(''), 3000);
  };

  const handleSave = async () => {
    if (watchThreshold >= alertThreshold) {
      showErrorToast('Validation Error: Watch threshold must be lower than Alert threshold.');
      return;
    }
    
    try {
      setSaving(true);
      await updateSettings({
        alert_threshold: alertThreshold.toString(),
        watch_threshold: watchThreshold.toString(),
        email_alerts_enabled: emailEnabled.toString(),
        slack_alerts_enabled: slackEnabled.toString()
      });
      showSuccessToast('Settings saved successfully!');
    } catch (err) {
      console.error(err);
      showErrorToast('Failed to save settings. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const hasValidationError = watchThreshold >= alertThreshold;

  if (loading) {
    return (
      <div className="flex h-[400px] w-full items-center justify-center">
        <Spinner className="w-12 h-12 border-slate-800 border-b-transparent" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8 pb-12 pt-4 relative">
      
      {/* Page Header */}
      <div>
        <h2 className="text-slate-900 font-bold uppercase tracking-wide text-lg mb-1 drop-shadow-sm">System Settings</h2>
        <p className="text-slate-700 text-sm font-bold">Configure plant thresholds and alert channels</p>
      </div>

      {/* Card 1: Alert Thresholds */}
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex flex-col gap-6">
        <div>
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-1">Alert Thresholds</h3>
          <p className="text-slate-500 text-xs font-semibold">Configure when anomalies trigger Watch and Alert severity</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          
          {/* Alert Slider */}
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wide">Alert Threshold</label>
              <span className="text-sm font-mono font-extrabold text-[#AC1618]">{(alertThreshold * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-center gap-4">
              <input 
                type="range" 
                min="0.50" 
                max="0.99" 
                step="0.01"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-[#AC1618]"
              />
              <input 
                type="number"
                min="0.50" 
                max="0.99" 
                step="0.01"
                value={alertThreshold}
                onChange={(e) => setAlertThreshold(parseFloat(e.target.value) || 0)}
                className="w-16 border border-slate-300 rounded px-1.5 py-1 text-xs font-mono font-bold text-center text-slate-800 focus:outline-none focus:border-[#AC1618]"
              />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Anomaly probability above this value triggers an Alert and sends email/Slack notifications.
            </span>
          </div>

          {/* Watch Slider */}
          <div className="flex flex-col gap-3">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wide">Watch Threshold</label>
              <span className="text-sm font-mono font-extrabold text-amber-600">{(watchThreshold * 100).toFixed(0)}%</span>
            </div>
            <div className="flex items-center gap-4">
              <input 
                type="range" 
                min="0.30" 
                max="0.84" 
                step="0.01"
                value={watchThreshold}
                onChange={(e) => setWatchThreshold(parseFloat(e.target.value))}
                className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
              <input 
                type="number"
                min="0.30" 
                max="0.84" 
                step="0.01"
                value={watchThreshold}
                onChange={(e) => setWatchThreshold(parseFloat(e.target.value) || 0)}
                className="w-16 border border-slate-300 rounded px-1.5 py-1 text-xs font-mono font-bold text-center text-slate-800 focus:outline-none focus:border-[#AC1618]"
              />
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Anomaly probability above this value triggers a Watch warning.
            </span>
          </div>

        </div>

        {hasValidationError && (
          <div className="text-red-600 font-bold text-xs bg-red-50 border border-red-200 p-3 rounded-sm">
            Watch threshold must always be lower than the Alert threshold.
          </div>
        )}
      </div>

      {/* Card 2: Notification Channels */}
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex flex-col gap-6">
        <div>
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-1">Notification Channels</h3>
          <p className="text-slate-500 text-xs font-semibold">Enable or disable integrations for anomaly notifications</p>
        </div>

        <div className="flex flex-col gap-5">
          
          {/* Email Switch */}
          <div className="flex items-center justify-between p-3 bg-white/40 border border-white/40 rounded-sm">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">Email Alerts</span>
              <span className="text-[11px] text-slate-500 font-medium mt-0.5">Send formatted HTML alert logs to plant manager mailing lists.</span>
            </div>
            <input 
              type="checkbox"
              className="appearance-none w-11 h-6 bg-gray-200 checked:bg-blue-600 rounded-full cursor-pointer relative transition-colors duration-200 outline-none
                         before:content-[''] before:absolute before:left-0.5 before:top-0.5 before:w-5 before:h-5 before:bg-white before:rounded-full before:transition-transform before:duration-200 checked:before:translate-x-5 shadow-inner"
              checked={emailEnabled}
              onChange={(e) => setEmailEnabled(e.target.checked)}
            />
          </div>

          {/* Slack Switch */}
          <div className="flex items-center justify-between p-3 bg-white/40 border border-white/40 rounded-sm">
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">Slack Channel Integration</span>
              <span className="text-[11px] text-slate-500 font-medium mt-0.5">Post real-time JSON webhooks to Hindalco Operations channel.</span>
            </div>
            <input 
              type="checkbox"
              className="appearance-none w-11 h-6 bg-gray-200 checked:bg-blue-600 rounded-full cursor-pointer relative transition-colors duration-200 outline-none
                         before:content-[''] before:absolute before:left-0.5 before:top-0.5 before:w-5 before:h-5 before:bg-white before:rounded-full before:transition-transform before:duration-200 checked:before:translate-x-5 shadow-inner"
              checked={slackEnabled}
              onChange={(e) => setSlackEnabled(e.target.checked)}
            />
          </div>

        </div>
      </div>

      {/* Save Settings Trigger */}
      <div className="flex justify-end mt-4">
        <button
          onClick={handleSave}
          disabled={saving || hasValidationError}
          className="bg-[#1F429C] hover:bg-[#153075] text-white px-8 py-3 rounded-sm text-sm font-bold tracking-wide transition-all duration-200 disabled:opacity-50 flex items-center gap-2 shadow-sm"
        >
          {saving ? <Spinner className="w-5 h-5 border-white border-b-transparent" /> : 'Save Settings'}
        </button>
      </div>

      {/* Toast Alert popups (local component state) */}
      {successToast && (
        <div className="fixed bottom-4 right-4 bg-emerald-600 text-white px-5 py-3.5 rounded shadow-lg z-50 flex items-center gap-2 font-bold uppercase tracking-wider text-xs border border-emerald-500 animate-slide-in">
          <span>{successToast}</span>
        </div>
      )}
      {errorToast && (
        <div className="fixed bottom-4 right-4 bg-red-600 text-white px-5 py-3.5 rounded shadow-lg z-50 flex items-center gap-2 font-bold uppercase tracking-wider text-xs border border-red-500 animate-slide-in">
          <span>{errorToast}</span>
        </div>
      )}

    </div>
  );
};

export default Settings;
