import { useState, useEffect, useMemo } from 'react';
import { getStats, getHistory } from '../api';
import Spinner from '../components/Spinner';
import StatCard from '../components/StatCard';
import SeverityBadge from '../components/SeverityBadge';
import {
  ComposedChart, Line, Scatter, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell, ReferenceLine, LineChart
} from 'recharts';
import { timeAgo } from '../utils/time';

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [statsData, historyData] = await Promise.all([
          getStats(),
          getHistory({ limit: 100 })
        ]);
        setStats(statsData);
        setHistory(historyData);
      } catch (err) {
        setError('Failed to load dashboard data. Please try again.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const lineChartData = useMemo(() => {
    if (!history.length) return [];
    const hourlyData = {};
    const now = new Date();
    for (let i = 23; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hourStr = `${d.getHours().toString().padStart(2, '0')}:00`;
      hourlyData[hourStr] = { time: hourStr, normal: 0, anomaly: 0 };
    }

    history.forEach(record => {
      const date = new Date(record.timestamp);
      if (now - date <= 24 * 60 * 60 * 1000) {
        const hourStr = `${date.getHours().toString().padStart(2, '0')}:00`;
        if (hourlyData[hourStr]) {
          if (record.prediction === 1) {
            hourlyData[hourStr].anomaly += 1;
          } else {
            hourlyData[hourStr].normal += 1;
          }
        }
      }
    });
    return Object.values(hourlyData);
  }, [history]);

  const pieChartData = useMemo(() => {
    if (!stats) return [];
    return [
      { name: 'Normal', value: stats.normal_all_time, color: '#1F429C' }, // Deep Blue
      { name: 'Watch', value: stats.watch_count_all_time || 0, color: '#FDCF55' }, // Gold
      { name: 'Alert', value: stats.alert_count_all_time, color: '#AC1618' } // Crimson
    ].filter(item => item.value > 0);
  }, [stats]);

  const recentAnomalies = useMemo(() => {
    return history.filter(record => record.prediction === 1).slice(0, 10);
  }, [history]);

  const trendDataInfo = useMemo(() => {
    const subset = history.slice(0, 50).reverse();
    const effValues = subset
      .map(item => item.boiler_eff_pct !== undefined && item.boiler_eff_pct !== null ? item.boiler_eff_pct : item.raw_data?.boiler_eff_pct)
      .filter(v => v !== undefined && v !== null);

    const count = effValues.length;
    const mean = count > 0 ? effValues.reduce((sum, v) => sum + v, 0) / count : 0;
    const variance = count > 1 ? effValues.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / (count - 1) : 0;
    const stdDev = Math.sqrt(variance);

    const formatted = subset.map((item, idx) => {
      const eff = item.boiler_eff_pct !== undefined && item.boiler_eff_pct !== null ? item.boiler_eff_pct : item.raw_data?.boiler_eff_pct;
      const isAnomaly = item.prediction === 1 || item.label === 'Anomaly';
      return {
        index: idx + 1,
        timestamp: new Date(item.timestamp).toLocaleString(),
        boiler_eff_pct: eff,
        anomaly_probability: item.anomaly_probability,
        severity: item.severity,
        anomaly_dot_val: isAnomaly ? eff : null,
      };
    });

    return {
      data: formatted,
      mean,
      upperLimit: mean + stdDev,
      lowerLimit: mean - stdDev
    };
  }, [history]);

  if (loading) {
    return (
      <div className="flex h-[500px] w-full items-center justify-center">
        <Spinner className="w-12 h-12 border-white border-b-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/80 backdrop-blur-md border border-red-300 text-white px-4 py-3 rounded-sm shadow-sm font-bold">
        {error}
      </div>
    );
  }

  if (!stats) return null;

  return (
    <div className="flex flex-col gap-8 max-w-7xl mx-auto">
      {/* Row 1: KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
        <StatCard title="Total Predictions" value={stats.total_all_time.toLocaleString()} color="blue" />
        <StatCard title="Anomaly Rate" value={`${(stats.anomaly_rate_all_time * 100).toFixed(1)}%`} color="amber" />
        <StatCard title="Alert Count" value={stats.alert_count_all_time.toLocaleString()} color="red" />
        <StatCard title="Normal Count" value={stats.normal_all_time.toLocaleString()} color="green" />
        <StatCard title="Combustion Eff." value="94.2%" color="emerald" />
        <StatCard title="CO₂ Deviation" value="+2.4%" color="rose" />
      </div>

      {/* Row 2: Charts & Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Line Chart */}
        <div className="lg:col-span-3 bg-white/60 backdrop-blur-md border border-white/40 rounded-sm p-6 shadow-lg flex flex-col">
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-6 drop-shadow-sm">Energy & Predictions — Last 24 Hours</h3>
          <div className="h-[300px] w-full flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineChartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid stroke="#ffffff" strokeOpacity={0.4} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 700 }} tickMargin={12} axisLine={{ stroke: '#94a3b8' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(4px)', color: 'white', borderRadius: '4px', padding: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  itemStyle={{ color: '#fff', fontSize: '12px' }}
                  labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px', textTransform: 'uppercase' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 700, color: '#1e293b', paddingTop: '20px' }} />
                <Line type="monotone" dataKey="normal" name="Normal" stroke="#1F429C" strokeWidth={3} dot={false} activeDot={{ r: 6, fill: '#1F429C', strokeWidth: 0 }} />
                <Line type="monotone" dataKey="anomaly" name="Anomaly" stroke="#AC1618" strokeWidth={3} dot={{ r: 4, fill: '#AC1618', strokeWidth: 0 }} activeDot={{ r: 7, fill: '#AC1618', strokeWidth: 0 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 flex gap-6 text-sm font-bold text-slate-800 border-t border-white/20 pt-4">
            <div className="flex flex-col">
              <span className="text-xs uppercase text-slate-500">Peak Load</span>
              <span className="text-lg">1,245 MW</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs uppercase text-slate-500">Avg Load</span>
              <span className="text-lg">982 MW</span>
            </div>
            <div className="flex flex-col">
              <span className="text-xs uppercase text-slate-500">Anomalies Detected</span>
              <span className="text-lg text-red-600">{stats.total_24h ? Math.round(stats.total_24h * stats.anomaly_rate_24h) : 0}</span>
            </div>
          </div>
        </div>

        {/* AI Insights Panel */}
        <div className="lg:col-span-1 bg-white/60 backdrop-blur-md border border-white/40 rounded-sm p-6 shadow-lg flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm drop-shadow-sm">AI Insights</h3>
            <span className="bg-indigo-100 text-indigo-700 text-[10px] font-bold px-2 py-0.5 rounded-sm">V2.4</span>
          </div>
          <div className="flex-1 flex flex-col gap-4 overflow-y-auto">
            <div className="border-l-2 border-amber-500 pl-3">
              <p className="text-xs font-semibold text-slate-800">Boiler-2 feed temp dropping steadily over last 4 hours.</p>
              <div className="flex justify-between mt-1 items-center">
                <span className="text-[10px] text-slate-500 font-bold">Risk: Medium</span>
                <span className="text-[10px] text-amber-600 font-bold">87% confidence</span>
              </div>
            </div>
            <div className="border-l-2 border-red-500 pl-3">
              <p className="text-xs font-semibold text-slate-800">Steam Turbine vibration anomaly detected.</p>
              <div className="flex justify-between mt-1 items-center">
                <span className="text-[10px] text-slate-500 font-bold">Risk: High</span>
                <span className="text-[10px] text-red-600 font-bold">92% confidence</span>
              </div>
            </div>
            <div className="border-l-2 border-green-500 pl-3">
              <p className="text-xs font-semibold text-slate-800">Overall combustion efficiency improved by 2%.</p>
              <div className="flex justify-between mt-1 items-center">
                <span className="text-[10px] text-slate-500 font-bold">Status: Nominal</span>
                <span className="text-[10px] text-green-600 font-bold">99% confidence</span>
              </div>
            </div>
            <div className="border-l-2 border-blue-500 pl-3">
              <p className="text-xs font-semibold text-slate-800">Coal Feed rate is optimal for current load.</p>
              <div className="flex justify-between mt-1 items-center">
                <span className="text-[10px] text-slate-500 font-bold">Status: Nominal</span>
                <span className="text-[10px] text-blue-600 font-bold">95% confidence</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Severity Breakdown & Sensor Trend */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Donut Chart */}
        <div className="lg:col-span-1 bg-white/60 backdrop-blur-md border border-white/40 rounded-sm p-6 shadow-lg flex flex-col">
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-6 drop-shadow-sm">Severity</h3>
          <div className="flex-1 min-h-[250px] relative flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieChartData} cx="50%" cy="50%" innerRadius={50} outerRadius={70} paddingAngle={2} dataKey="value" stroke="none">
                  {pieChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(4px)', color: 'white', borderRadius: '4px', padding: '8px 12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  itemStyle={{ color: '#fff', fontSize: '12px', fontWeight: 600 }}
                  formatter={(value) => value.toLocaleString()}
                />
              </PieChart>
            </ResponsiveContainer>
            
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 flex flex-col items-center justify-center pointer-events-none mt-[-10px]">
              <span className="text-2xl font-extrabold text-slate-900 tracking-tight drop-shadow-sm">{stats.total_all_time >= 1000 ? `${(stats.total_all_time/1000).toFixed(1)}k` : stats.total_all_time}</span>
              <span className="text-[9px] uppercase font-bold text-slate-700 tracking-widest">Total</span>
            </div>

            <div className="w-full mt-6 grid grid-cols-1 gap-2 px-2">
              {pieChartData.map((entry, index) => (
                <div key={index} className="flex justify-between items-center border-b border-white/20 pb-1 last:border-0">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-sm" style={{ backgroundColor: entry.color }}></div>
                    <span className="text-[10px] uppercase font-bold text-slate-700 tracking-wider drop-shadow-sm">{entry.name}</span>
                  </div>
                  <span className="text-xs font-extrabold text-slate-900 drop-shadow-sm">
                    {((entry.value / stats.total_all_time) * 100).toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Sensor Trend Chart — Last 50 Predictions */}
        <div className="lg:col-span-3 bg-white/60 backdrop-blur-md border border-white/40 rounded-sm p-6 shadow-lg">
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-6 drop-shadow-sm">Sensor Trend — Last 50 Predictions</h3>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={trendDataInfo.data} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
                <CartesianGrid stroke="#ffffff" strokeOpacity={0.4} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="index" tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 700 }} tickMargin={12} axisLine={{ stroke: '#94a3b8' }} />
                <YAxis yAxisId="left" label={{ value: 'Boiler Eff (%)', angle: -90, position: 'insideLeft', offset: 0, fill: '#1e293b', fontSize: 10, fontWeight: 700 }} tick={{ fontSize: 10, fill: '#1e293b', fontWeight: 700 }} />
                <YAxis yAxisId="right" orientation="right" label={{ value: 'Anomaly Prob', angle: 90, position: 'insideRight', offset: 0, fill: '#1e293b', fontSize: 10, fontWeight: 700 }} tick={{ fontSize: 10, fill: '#1e293b', fontWeight: 700 }} domain={[0, 1]} />
                <RechartsTooltip
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(4px)', color: 'white', borderRadius: '4px', padding: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  itemStyle={{ fontSize: '12px' }}
                  labelFormatter={(label, items) => {
                    if (items && items[0]) {
                      return `Prediction #${label} | ${items[0].payload.timestamp}`;
                    }
                    return `Prediction #${label}`;
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', fontWeight: 700, color: '#1e293b', paddingTop: '15px' }} />
                
                <ReferenceLine yAxisId="left" y={trendDataInfo.mean} stroke="#94a3b8" strokeDasharray="3 3" label={{ value: 'Mean', fill: '#475569', fontSize: 10, position: 'top' }} />
                <ReferenceLine yAxisId="left" y={trendDataInfo.upperLimit} stroke="#cbd5e1" strokeDasharray="3 3" label={{ value: 'Upper Limit', fill: '#475569', fontSize: 10, position: 'top' }} />
                <ReferenceLine yAxisId="left" y={trendDataInfo.lowerLimit} stroke="#cbd5e1" strokeDasharray="3 3" label={{ value: 'Lower Limit', fill: '#475569', fontSize: 10, position: 'top' }} />
                
                <Line yAxisId="left" type="monotone" dataKey="boiler_eff_pct" name="Boiler Eff" stroke="#1A56DB" strokeWidth={2.5} dot={false} activeDot={{ r: 6 }} />
                <Line yAxisId="right" type="monotone" dataKey="anomaly_probability" name="Anomaly Prob" stroke="#AC1618" strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                
                <Scatter yAxisId="left" dataKey="anomaly_dot_val" name="Anomaly Points" fill="#AC1618" shape="circle" legendType="circle" line={false} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <p className="text-xs text-gray-500 italic mt-4">
            Anomaly points shown as red dots. Dashed lines show ±1 standard deviation from mean boiler efficiency.
          </p>
        </div>
      </div>

      {/* Row 4: Data Table */}
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg overflow-hidden flex flex-col">
        <div className="p-6 border-b border-white/30">
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm drop-shadow-sm">Recent Anomalies</h3>
        </div>
        <div className="overflow-x-auto">
          {recentAnomalies.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white/30 backdrop-blur-sm text-xs font-extrabold text-slate-900 uppercase tracking-widest border-b border-white/30">
                  <th className="py-3.5 px-6">Timestamp</th>
                  <th className="py-3.5 px-6">Severity</th>
                  <th className="py-3.5 px-6">Probability</th>
                  <th className="py-3.5 px-6 text-right">Boiler Eff</th>
                  <th className="py-3.5 px-6">Shift</th>
                  <th className="py-3.5 px-6">Source</th>
                </tr>
              </thead>
              <tbody className="text-sm text-slate-900 font-medium divide-y divide-white/20">
                {recentAnomalies.map((record) => (
                  <tr key={record.id} className="hover:bg-white/40 transition-colors duration-200 ease-in-out">
                    <td className="py-4 px-6 whitespace-nowrap">
                      {timeAgo(record.timestamp)}
                    </td>
                    <td className="py-4 px-6">
                      <SeverityBadge severity={record.severity} />
                    </td>
                    <td className="py-4 px-6 font-mono font-bold">
                      {(record.anomaly_probability * 100).toFixed(1)}%
                    </td>
                    <td className="py-4 px-6 text-right font-mono font-bold">
                      {record.boiler_eff_pct !== undefined && record.boiler_eff_pct !== null
                        ? record.boiler_eff_pct.toFixed(1)
                        : (record.raw_data && record.raw_data.boiler_eff_pct 
                          ? record.raw_data.boiler_eff_pct.toFixed(1) 
                          : '--')}%
                    </td>
                    <td className="py-4 px-6 font-bold">
                      {record.shift !== undefined && record.shift !== null && record.shift !== ''
                        ? record.shift
                        : (record.raw_data ? record.raw_data.shift : '--')}
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-xs uppercase font-extrabold tracking-wider text-slate-700 bg-white/50 px-2 py-1 rounded-sm shadow-sm">{record.source}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="p-10 text-center text-slate-700 font-bold drop-shadow-sm">
              No recent anomalies detected.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
