import { useState } from 'react';
import { predictBatch } from '../api';
import Spinner from '../components/Spinner';
import SeverityBadge from '../components/SeverityBadge';

const SAMPLE_JSON = `[
  {
    "net_load_mw": 120.5,
    "steam_temp_c": 535.0,
    "steam_pressure_mpa": 12.7,
    "coal_flow_th": 45.2,
    "flue_gas_temp_c": 148.0,
    "boiler_eff_pct": 88.3,
    "boiler_oxygen_pct": 3.1,
    "hour": 14,
    "day": 15,
    "month": 6,
    "weekday": 2,
    "shift": "B",
    "steam_temp_c_rolling_mean": 534.0,
    "steam_temp_c_rolling_std": 2.1,
    "steam_temp_c_moving_avg": 533.5,
    "steam_temp_c_moving_std": 1.9,
    "steam_pressure_mpa_rolling_mean": 12.6,
    "steam_pressure_mpa_rolling_std": 0.15,
    "steam_pressure_mpa_moving_avg": 12.65,
    "steam_pressure_mpa_moving_std": 0.12,
    "net_load_mw_rolling_mean": 119.8,
    "net_load_mw_rolling_std": 3.2,
    "net_load_mw_moving_avg": 120.0,
    "net_load_mw_moving_std": 2.8,
    "boiler_eff_pct_rolling_mean": 88.1,
    "boiler_eff_pct_rolling_std": 0.4,
    "boiler_eff_pct_moving_avg": 88.0,
    "boiler_eff_pct_moving_std": 0.5,
    "temperature_change": 0.8,
    "pressure_change": 0.05,
    "load_change": 0.3,
    "energy_per_ton_coal": 2.67,
    "boiler_efficiency_ratio": 1.0,
    "pressure_to_temp_ratio": 0.0237,
    "steam_temp_c_zscore": 0.24,
    "steam_temp_c_rolling_zscore": 0.48,
    "steam_temp_c_delta_from_rolling_mean": 1.0,
    "steam_pressure_mpa_zscore": 0.67,
    "steam_pressure_mpa_rolling_zscore": 0.45,
    "steam_pressure_mpa_delta_from_rolling_mean": 0.1,
    "boiler_eff_pct_zscore": 0.5,
    "boiler_eff_pct_rolling_zscore": 0.5,
    "boiler_eff_pct_delta_from_rolling_mean": 0.2,
    "boiler_oxygen_pct_zscore": -0.3,
    "boiler_oxygen_pct_rolling_zscore": -0.1,
    "boiler_oxygen_pct_delta_from_rolling_mean": -0.05
  }
]`;

const BatchPredict = () => {
  const [jsonText, setJsonText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handlePredict = async () => {
    if (!jsonText.trim()) {
      setError('Please enter a JSON array of readings.');
      return;
    }

    let parsedData;
    try {
      parsedData = JSON.parse(jsonText);
      if (!Array.isArray(parsedData)) {
        throw new Error("Input must be a JSON array");
      }
    } catch (err) {
      setError(`Invalid JSON: ${err.message}`);
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await predictBatch(parsedData);
      setResult(res);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Batch prediction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-8 pb-12">
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-8">
        <h2 className="text-slate-900 font-bold uppercase tracking-wide text-lg mb-6 border-b border-white/30 pb-4 drop-shadow-sm">Batch Prediction</h2>
        
        {error && (
          <div className="bg-red-500/80 backdrop-blur-md border border-red-300 text-white px-4 py-3 rounded-sm mb-6 text-sm font-bold shadow-sm">
            {error}
          </div>
        )}

        <div className="mb-6">
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-widest mb-3 drop-shadow-sm">
            Paste JSON Array of Readings
          </label>
          <textarea
            className="w-full h-[300px] bg-slate-900/90 backdrop-blur-sm text-[#FDCF55] font-mono text-[13px] p-5 rounded-sm border border-slate-700 focus:outline-none focus:ring-2 focus:ring-[#AC1618] shadow-inner resize-y transition-shadow"
            value={jsonText}
            onChange={(e) => setJsonText(e.target.value)}
            placeholder={SAMPLE_JSON}
            spellCheck={false}
          ></textarea>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handlePredict}
            disabled={loading}
            className="bg-[#AC1618] hover:bg-[#8f1214] text-white px-8 py-3 rounded-sm text-sm font-bold tracking-wide transition-all duration-200 ease-in-out disabled:opacity-50 flex items-center gap-2 hover:shadow-[0_4px_12px_-2px_rgba(172,22,24,0.3)] hover:-translate-y-[1px]"
          >
            {loading ? <Spinner className="w-5 h-5 border-white border-b-transparent" /> : 'Run Batch Prediction'}
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg overflow-hidden flex flex-col">
          <div className="p-6 border-b border-white/30 bg-white/40">
            <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-5 drop-shadow-sm">Batch Results</h3>
            
            {/* Summary Strip */}
            <div className="flex flex-wrap gap-4">
              <span className="border border-white/50 rounded-sm px-4 py-1.5 text-xs bg-white/60 text-slate-900 font-bold tracking-wider uppercase shadow-sm">
                Total: {result.total}
              </span>
              <span className="border border-red-300 rounded-sm px-4 py-1.5 text-xs bg-red-100 text-[#AC1618] font-bold tracking-wider uppercase shadow-sm">
                Anomalies: {result.anomaly_count}
              </span>
              <span className="border border-red-500 rounded-sm px-4 py-1.5 text-xs bg-[#AC1618] text-white font-bold tracking-wider uppercase shadow-sm">
                Alerts: {result.alert_count}
              </span>
              <span className="border border-amber-400 rounded-sm px-4 py-1.5 text-xs bg-amber-100 text-amber-800 font-bold tracking-wider uppercase shadow-sm">
                Watch: {result.watch_count}
              </span>
            </div>
          </div>
          
          {/* Results Table */}
          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <table className="w-full text-left border-collapse relative">
              <thead className="sticky top-0 bg-white/50 backdrop-blur-md text-xs font-extrabold text-slate-900 uppercase tracking-widest border-b border-white/40 z-10 shadow-sm">
                <tr>
                  <th className="py-3.5 px-6">#</th>
                  <th className="py-3.5 px-6">Label</th>
                  <th className="py-3.5 px-6">Severity</th>
                  <th className="py-3.5 px-6">Anomaly Prob</th>
                  <th className="py-3.5 px-6">Normal Prob</th>
                  <th className="py-3.5 px-6">Confidence</th>
                </tr>
              </thead>
              <tbody className="text-sm text-slate-900 font-medium divide-y divide-white/20">
                {result.predictions.map((pred, index) => (
                  <tr key={index} className="hover:bg-white/40 transition-colors duration-200 ease-in-out">
                    <td className="py-4 px-6 text-slate-600 font-mono text-xs font-bold">{index + 1}</td>
                    <td className="py-4 px-6 font-bold">{pred.label}</td>
                    <td className="py-4 px-6">
                      <SeverityBadge severity={pred.severity} />
                    </td>
                    <td className="py-4 px-6 font-mono font-bold">
                      {(pred.anomaly_probability * 100).toFixed(2)}%
                    </td>
                    <td className="py-4 px-6 font-mono text-slate-700 font-bold">
                      {(pred.normal_probability * 100).toFixed(2)}%
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider bg-white border border-slate-300 shadow-sm text-slate-700">
                        {pred.confidence}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default BatchPredict;
