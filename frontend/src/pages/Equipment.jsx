import { useState } from 'react';
import { Activity, Thermometer, Wind, Zap } from 'lucide-react';

const Equipment = () => {
  const [fleetHealth] = useState(88); // mock

  const equipments = [
    { name: 'Boiler-1', health: 92, status: 'Normal', icon: Thermometer, color: 'text-green-500', stroke: 'stroke-green-500', anomalies: 2, temp: '542 °C', pressure: '12.4 MPa' },
    { name: 'Boiler-2', health: 74, status: 'Warning', icon: Thermometer, color: 'text-amber-500', stroke: 'stroke-amber-500', anomalies: 8, temp: '518 °C', pressure: '11.8 MPa' },
    { name: 'Steam Turbine', health: 96, status: 'Normal', icon: Wind, color: 'text-green-500', stroke: 'stroke-green-500', anomalies: 0, temp: '320 °C', pressure: '12.1 MPa' },
    { name: 'Generator', health: 89, status: 'Normal', icon: Zap, color: 'text-blue-500', stroke: 'stroke-blue-500', anomalies: 1, temp: '85 °C', pressure: 'N/A' },
  ];

  const CircularGauge = ({ value, strokeColor, label }) => {
    const radius = 36;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (value / 100) * circumference;

    return (
      <div className="relative flex flex-col items-center justify-center">
        <svg width="100" height="100" className="transform -rotate-90">
          <circle cx="50" cy="50" r={radius} stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/10" />
          <circle 
            cx="50" cy="50" r={radius} 
            stroke="currentColor" strokeWidth="8" fill="transparent" 
            className={`${strokeColor} transition-all duration-1000 ease-out`}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute flex flex-col items-center justify-center pointer-events-none">
          <span className="text-xl font-extrabold text-slate-900">{value}%</span>
        </div>
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-2">{label}</span>
      </div>
    );
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6 pb-12 pt-4">
      
      {/* Page Header & Fleet Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Title */}
        <div className="lg:col-span-1 bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex flex-col justify-center">
          <h2 className="text-slate-900 font-bold uppercase tracking-wide text-2xl mb-2 drop-shadow-sm flex items-center gap-2">
            <Activity className="text-[#1F429C]" /> Equipment Health
          </h2>
          <p className="text-slate-700 text-sm font-bold">Monitor real-time operational health and anomaly risks across the fleet.</p>
        </div>

        {/* Fleet Summary */}
        <div className="lg:col-span-2 bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex items-center justify-between gap-8">
          <div className="flex-1">
            <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-4 drop-shadow-sm">Fleet Health Summary</h3>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                  <span>Operational Status</span>
                  <span>95%</span>
                </div>
                <div className="w-full bg-white/50 rounded-full h-2">
                  <div className="bg-green-500 h-2 rounded-full" style={{ width: '95%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                  <span>Maintenance Risk</span>
                  <span>12%</span>
                </div>
                <div className="w-full bg-white/50 rounded-full h-2">
                  <div className="bg-amber-500 h-2 rounded-full" style={{ width: '12%' }}></div>
                </div>
              </div>
            </div>
          </div>
          <div className="flex flex-col items-center justify-center border-l border-white/30 pl-8">
            <span className="text-4xl font-extrabold text-[#1F429C] drop-shadow-sm">{fleetHealth}%</span>
            <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Fleet Average</span>
          </div>
        </div>
      </div>

      {/* Equipment Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {equipments.map((eq, i) => {
          const Icon = eq.icon;
          return (
            <div key={i} className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex flex-col md:flex-row gap-6 relative overflow-hidden group hover:bg-white/70 transition-colors">
              <div className="flex flex-col items-center justify-center">
                <CircularGauge value={eq.health} strokeColor={eq.stroke} label="Health Score" />
              </div>
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="text-lg font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <Icon size={18} className={eq.color} /> {eq.name}
                    </h3>
                    <span className={`text-[10px] uppercase font-extrabold tracking-widest px-2 py-0.5 rounded-sm bg-white/50 border border-white/50 shadow-sm ${eq.color}`}>
                      {eq.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-bold mb-4">Last updated: Just now</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-white/50 rounded-md p-3 border border-white/40 shadow-sm">
                    <span className="block text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Anomalies (24h)</span>
                    <span className={`text-lg font-extrabold ${eq.anomalies > 5 ? 'text-red-600' : 'text-slate-800'}`}>{eq.anomalies}</span>
                  </div>
                  <div className="bg-white/50 rounded-md p-3 border border-white/40 shadow-sm">
                    <span className="block text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Key Metrics</span>
                    <div className="flex flex-col text-xs font-bold text-slate-700">
                      <span>T: {eq.temp}</span>
                      <span>P: {eq.pressure}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};

export default Equipment;
