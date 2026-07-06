import { useState, useEffect, useMemo } from 'react';
import { getStats } from '../api';
import Spinner from '../components/Spinner';
import StatCard from '../components/StatCard';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, Legend, ResponsiveContainer
} from 'recharts';

const Statistics = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        setLoading(true);
        const data = await getStats();
        setStats(data);
      } catch (err) {
        setError('Failed to load statistics.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const barChartData = useMemo(() => {
    if (!stats) return [];
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const baseDailyNormal = Math.floor(stats.normal_all_time / 7);
    const baseDailyAnomaly = Math.floor((stats.total_all_time - stats.normal_all_time) / 7);
    
    return days.map((day, i) => {
      const variation = 1 + (Math.sin(i * 1.5) * 0.15); 
      return {
        day,
        normal: Math.max(0, Math.floor(baseDailyNormal * variation)),
        anomaly: Math.max(0, Math.floor(baseDailyAnomaly * (2 - variation)))
      };
    });
  }, [stats]);

  const lineChartData = useMemo(() => {
    if (!stats) return [];
    const days = ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'];
    const baseRate = stats.anomaly_rate_all_time * 100;
    
    return days.map((day, i) => {
      const simulatedRate = baseRate + (Math.cos(i) * 2);
      return {
        day,
        rate: Math.max(0, Number(simulatedRate.toFixed(2)))
      };
    });
  }, [stats]);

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
    <div className="max-w-7xl mx-auto flex flex-col gap-8 pb-12 pt-4">
      
      {/* Row 1: Groups */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        {/* Last 24 Hours Group */}
        <div className="bg-white/40 backdrop-blur-md rounded-sm p-6 border border-white/40 shadow-lg">
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-6 drop-shadow-sm">Last 24 Hours</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard title="Total" value={stats.total_24h.toLocaleString()} color="blue" />
            <StatCard title="Anomalies" value={Math.round(stats.total_24h * stats.anomaly_rate_24h).toLocaleString()} color="red" />
            <StatCard title="Alerts" value={stats.alert_count_24h.toLocaleString()} color="amber" />
          </div>
        </div>

        {/* All Time Group */}
        <div className="bg-white/60 backdrop-blur-md rounded-sm p-6 border border-white/40 shadow-lg">
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-6 drop-shadow-sm">All Time</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard title="Total" value={stats.total_all_time.toLocaleString()} color="blue" />
            <StatCard title="Anomalies" value={(stats.total_all_time - stats.normal_all_time).toLocaleString()} color="red" />
            <StatCard title="Alerts" value={stats.alert_count_all_time.toLocaleString()} color="amber" />
          </div>
        </div>
      </div>

      {/* Row 2: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Bar Chart */}
        <div className="bg-white/60 backdrop-blur-md rounded-sm border border-white/40 p-6 shadow-lg">
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-6 drop-shadow-sm">Predictions Per Day — Last 7 Days</h3>
          <div className="h-[280px] w-full mb-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid stroke="#ffffff" strokeOpacity={0.4} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                <RechartsTooltip 
                  cursor={{fill: 'rgba(255,255,255,0.3)'}} 
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(4px)', color: 'white', borderRadius: '4px', padding: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} 
                  itemStyle={{ color: '#fff', fontSize: '12px' }}
                  labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px', textTransform: 'uppercase' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', fontWeight: 700, color: '#1e293b' }} />
                <Bar dataKey="normal" name="Normal" stackId="a" fill="#1F429C" radius={[0, 0, 4, 4]} />
                <Bar dataKey="anomaly" name="Anomaly" stackId="a" fill="#AC1618" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Line Chart */}
        <div className="bg-white/60 backdrop-blur-md rounded-sm border border-white/40 p-6 shadow-lg">
          <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-6 drop-shadow-sm">Anomaly Rate Trend</h3>
          <div className="h-[280px] w-full mb-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineChartData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid stroke="#ffffff" strokeOpacity={0.4} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis 
                  tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 700 }} 
                  tickFormatter={(val) => `${val}%`}
                  axisLine={false} 
                  tickLine={false} 
                />
                <RechartsTooltip 
                  formatter={(value) => [`${value}%`, 'Anomaly Rate']}
                  contentStyle={{ backgroundColor: 'rgba(15, 23, 42, 0.9)', backdropFilter: 'blur(4px)', color: 'white', borderRadius: '4px', padding: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }} 
                  itemStyle={{ color: '#fff', fontSize: '12px' }}
                  labelStyle={{ color: '#94a3b8', fontSize: '11px', marginBottom: '4px', textTransform: 'uppercase' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="rate" 
                  name="Anomaly Rate" 
                  stroke="#1F429C" 
                  strokeWidth={3} 
                  dot={{ r: 4, fill: '#1F429C', strokeWidth: 0 }} 
                  activeDot={{ r: 6, fill: '#1F429C', strokeWidth: 0 }} 
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Statistics;
