import { useState } from 'react';
import { predictSingle } from '../api';
import Spinner from '../components/Spinner';
import SeverityBadge from '../components/SeverityBadge';
import { ChevronDown, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react';

const INITIAL_FORM_DATA = {
  net_load_mw: 0, steam_temp_c: 0, steam_pressure_mpa: 0, coal_flow_th: 0, 
  flue_gas_temp_c: 0, boiler_eff_pct: 0, boiler_oxygen_pct: 0,
  hour: 0, day: 1, month: 1, weekday: 0, shift: 'A',
  steam_temp_c_rolling_mean: 0, steam_temp_c_rolling_std: 0, steam_temp_c_moving_avg: 0, steam_temp_c_moving_std: 0,
  steam_pressure_mpa_rolling_mean: 0, steam_pressure_mpa_rolling_std: 0, steam_pressure_mpa_moving_avg: 0, steam_pressure_mpa_moving_std: 0,
  net_load_mw_rolling_mean: 0, net_load_mw_rolling_std: 0, net_load_mw_moving_avg: 0, net_load_mw_moving_std: 0,
  boiler_eff_pct_rolling_mean: 0, boiler_eff_pct_rolling_std: 0, boiler_eff_pct_moving_avg: 0, boiler_eff_pct_moving_std: 0,
  temperature_change: 0, pressure_change: 0, load_change: 0, energy_per_ton_coal: 0, boiler_efficiency_ratio: 0, pressure_to_temp_ratio: 0,
  steam_temp_c_zscore: 0, steam_temp_c_rolling_zscore: 0, steam_temp_c_delta_from_rolling_mean: 0,
  steam_pressure_mpa_zscore: 0, steam_pressure_mpa_rolling_zscore: 0, steam_pressure_mpa_delta_from_rolling_mean: 0,
  boiler_eff_pct_zscore: 0, boiler_eff_pct_rolling_zscore: 0, boiler_eff_pct_delta_from_rolling_mean: 0,
  boiler_oxygen_pct_zscore: 0, boiler_oxygen_pct_rolling_zscore: 0, boiler_oxygen_pct_delta_from_rolling_mean: 0
};

const ENGINEEERED_FIELDS = [
  'steam_temp_c_rolling_mean', 'steam_temp_c_rolling_std', 'steam_temp_c_moving_avg', 'steam_temp_c_moving_std',
  'steam_pressure_mpa_rolling_mean', 'steam_pressure_mpa_rolling_std', 'steam_pressure_mpa_moving_avg', 'steam_pressure_mpa_moving_std',
  'net_load_mw_rolling_mean', 'net_load_mw_rolling_std', 'net_load_mw_moving_avg', 'net_load_mw_moving_std',
  'boiler_eff_pct_rolling_mean', 'boiler_eff_pct_rolling_std', 'boiler_eff_pct_moving_avg', 'boiler_eff_pct_moving_std',
  'temperature_change', 'pressure_change', 'load_change', 'energy_per_ton_coal', 'boiler_efficiency_ratio', 'pressure_to_temp_ratio',
  'steam_temp_c_zscore', 'steam_temp_c_rolling_zscore', 'steam_temp_c_delta_from_rolling_mean',
  'steam_pressure_mpa_zscore', 'steam_pressure_mpa_rolling_zscore', 'steam_pressure_mpa_delta_from_rolling_mean',
  'boiler_eff_pct_zscore', 'boiler_eff_pct_rolling_zscore', 'boiler_eff_pct_delta_from_rolling_mean',
  'boiler_oxygen_pct_zscore', 'boiler_oxygen_pct_rolling_zscore', 'boiler_oxygen_pct_delta_from_rolling_mean'
];

const inputClass = "block w-full border border-slate-300 rounded-sm px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#AC1618] focus:ring-1 focus:ring-[#AC1618] transition-all bg-white/80";

const LivePredict = () => {
  const [formData, setFormData] = useState(INITIAL_FORM_DATA);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState(false);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'number' ? Number(value) : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await predictSingle(formData);
      setResult(res);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Prediction failed');
    } finally {
      setLoading(false);
    }
  };

  const formatLabel = (key) => {
    return key.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-8 pb-12">
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-8">
        <h2 className="text-slate-900 font-bold uppercase tracking-wide text-lg mb-8 border-b border-white/30 pb-4 drop-shadow-sm">Enter Sensor Reading</h2>
        
        {error && (
          <div className="bg-red-500/80 backdrop-blur-md border border-red-300 text-white px-4 py-3 rounded-sm mb-6 text-sm font-bold shadow-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Raw Sensor Data */}
          <div className="mb-8">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest mb-4 drop-shadow-sm">Raw Sensor Data</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { name: 'net_load_mw', label: 'Net Load (MW)' },
                { name: 'steam_temp_c', label: 'Steam Temp (°C)' },
                { name: 'steam_pressure_mpa', label: 'Steam Pressure (MPa)' },
                { name: 'coal_flow_th', label: 'Coal Flow (t/h)' },
                { name: 'flue_gas_temp_c', label: 'Flue Gas Temp (°C)' },
                { name: 'boiler_eff_pct', label: 'Boiler Efficiency (%)' },
                { name: 'boiler_oxygen_pct', label: 'Boiler Oxygen (%)' }
              ].map(field => (
                <div key={field.name}>
                  <label className="block text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wide drop-shadow-sm" htmlFor={field.name}>{field.label}</label>
                  <input
                    type="number"
                    step="any"
                    id={field.name}
                    name={field.name}
                    value={formData[field.name]}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Time Features */}
          <div className="mb-8">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest mb-4 drop-shadow-sm">Time Features</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wide drop-shadow-sm" htmlFor="hour">Hour (0-23)</label>
                <input type="number" min="0" max="23" id="hour" name="hour" value={formData.hour} onChange={handleChange} className={inputClass} required />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wide drop-shadow-sm" htmlFor="day">Day (1-31)</label>
                <input type="number" min="1" max="31" id="day" name="day" value={formData.day} onChange={handleChange} className={inputClass} required />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wide drop-shadow-sm" htmlFor="month">Month (1-12)</label>
                <input type="number" min="1" max="12" id="month" name="month" value={formData.month} onChange={handleChange} className={inputClass} required />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wide drop-shadow-sm" htmlFor="weekday">Weekday (0-6)</label>
                <input type="number" min="0" max="6" id="weekday" name="weekday" value={formData.weekday} onChange={handleChange} className={inputClass} required />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1.5 uppercase tracking-wide drop-shadow-sm" htmlFor="shift">Shift</label>
                <select id="shift" name="shift" value={formData.shift} onChange={handleChange} className={inputClass} required>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="C">C</option>
                </select>
              </div>
            </div>
          </div>

          {/* Engineered Features Accordion */}
          <div className="mb-10 border border-slate-300 rounded-sm overflow-hidden bg-white/40 backdrop-blur-sm">
            <button
              type="button"
              className="w-full px-5 py-4 flex items-center justify-between text-sm text-slate-900 font-bold hover:bg-white/30 transition-colors"
              onClick={() => setExpanded(!expanded)}
            >
              <span className="uppercase tracking-wide drop-shadow-sm">Auto-computed — expand to override (34 features)</span>
              <ChevronDown size={18} className={`transform transition-transform ${expanded ? 'rotate-180' : ''}`} />
            </button>
            
            {expanded && (
              <div className="p-6 border-t border-slate-300 bg-white/50 backdrop-blur-sm">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {ENGINEEERED_FIELDS.map(field => (
                    <div key={field}>
                      <label className="block text-[10px] font-bold text-slate-800 mb-1.5 uppercase tracking-wider truncate drop-shadow-sm" title={formatLabel(field)} htmlFor={field}>
                        {formatLabel(field)}
                      </label>
                      <input
                        type="number"
                        step="any"
                        id={field}
                        name={field}
                        value={formData[field]}
                        onChange={handleChange}
                        className={inputClass}
                        required
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end border-t border-white/30 pt-6">
            <button
              type="submit"
              disabled={loading}
              className="bg-[#AC1618] hover:bg-[#8f1214] text-white px-8 py-3 rounded-sm text-sm font-bold tracking-wide transition-all duration-200 ease-in-out disabled:opacity-50 flex items-center gap-2 hover:shadow-[0_4px_12px_-2px_rgba(172,22,24,0.3)] hover:-translate-y-[1px]"
            >
              {loading ? <Spinner className="w-5 h-5 border-white border-b-transparent" /> : (
                <>Run Prediction <ArrowRight size={16} /></>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Result Card */}
      {result && (
        <div className={`bg-white/80 backdrop-blur-md border-l-4 ${result.prediction === 1 ? 'border-[#AC1618]' : 'border-emerald-600'} border-y border-r border-white/40 rounded-sm shadow-lg p-8 relative overflow-hidden transition-all duration-300`}>
          <div className="flex items-start gap-6">
            <div className={`mt-1 p-3 rounded-sm shadow-sm ${result.prediction === 1 ? 'bg-[#AC1618] text-white' : 'bg-emerald-600 text-white'}`}>
              {result.prediction === 1 ? <AlertTriangle size={32} strokeWidth={2} /> : <CheckCircle size={32} strokeWidth={2} />}
            </div>
            
            <div className="flex-1">
              <h2 className={`text-2xl font-extrabold tracking-tight mb-3 ${result.prediction === 1 ? 'text-[#AC1618]' : 'text-emerald-700'}`}>
                {result.prediction === 1 ? 'ANOMALY DETECTED' : 'NORMAL OPERATING'}
              </h2>
              
              <div className="flex items-center gap-4 mb-8">
                <SeverityBadge severity={result.severity} />
                <span className="inline-flex items-center px-3 py-1 rounded-sm text-xs font-bold uppercase tracking-wider bg-white border border-slate-300 text-slate-700 shadow-sm">
                  Confidence: {result.confidence}
                </span>
                <span className="text-sm text-slate-700 font-bold uppercase tracking-wider">Label: {result.label}</span>
              </div>

              <div className="space-y-6 max-w-2xl">
                <div>
                  <div className="flex justify-between text-xs font-bold uppercase tracking-wider mb-2">
                    <span className="text-slate-600">Anomaly Probability</span>
                    <span className="text-slate-900">{(result.anomaly_probability * 100).toFixed(2)}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-none h-2.5 overflow-hidden shadow-inner">
                    <div 
                      className="bg-[#AC1618] h-full" 
                      style={{ width: `${result.anomaly_probability * 100}%` }}
                    ></div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold uppercase tracking-wider mb-2">
                    <span className="text-slate-600">Normal Probability</span>
                    <span className="text-slate-900">{(result.normal_probability * 100).toFixed(2)}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-none h-2.5 overflow-hidden shadow-inner">
                    <div 
                      className="bg-emerald-600 h-full" 
                      style={{ width: `${result.normal_probability * 100}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              
              <div className="mt-8 pt-4 border-t border-slate-300 text-xs text-slate-500 font-medium">
                Processed at {new Date(result.timestamp).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LivePredict;
