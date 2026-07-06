import { Wrench, AlertTriangle, ShieldCheck, Cpu } from 'lucide-react';

const Maintenance = () => {
  const risks = [
    { name: 'Cyclone Erosion', equipment: 'Boiler-2', level: 'High Risk', progress: 85, timeline: '2-4 Days', cost: '$4,200', confidence: '94%', action: 'Schedule immediately to prevent shutdown', icon: AlertTriangle, color: 'text-red-500', bg: 'bg-red-500', border: 'border-red-500/30' },
    { name: 'Refractory Wear', equipment: 'Boiler-1', level: 'Medium Risk', progress: 62, timeline: '2 Weeks', cost: '$12,500', confidence: '88%', action: 'Monitor temperature gradient closely', icon: ShieldCheck, color: 'text-amber-500', bg: 'bg-amber-500', border: 'border-amber-500/30' },
    { name: 'Bearing Wear', equipment: 'Steam Turbine', level: 'Low Risk', progress: 24, timeline: '3 Months', cost: '$1,800', confidence: '91%', action: 'Routine lubrication check next cycle', icon: Wrench, color: 'text-green-500', bg: 'bg-green-500', border: 'border-green-500/30' },
    { name: 'Belt Tension', equipment: 'Coal Feed', level: 'Medium Risk', progress: 55, timeline: '1 Week', cost: '$800', confidence: '85%', action: 'Adjust tensioning during next off-peak', icon: Wrench, color: 'text-amber-500', bg: 'bg-amber-500', border: 'border-amber-500/30' },
  ];

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6 pb-12 pt-4">
      
      {/* Banner */}
      <div className="bg-[#1F429C]/90 backdrop-blur-md border border-[#1F429C] rounded-sm shadow-lg p-6 flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="flex items-center gap-4 text-white">
          <div className="bg-white/20 p-3 rounded-full">
            <Cpu size={32} />
          </div>
          <div>
            <h2 className="font-bold uppercase tracking-wide text-2xl drop-shadow-sm">Predictive Maintenance</h2>
            <p className="text-white/80 text-sm font-medium mt-1">AI-driven wear forecasting based on 94.7% accuracy model</p>
          </div>
        </div>
        
        <div className="flex gap-4">
          <div className="bg-white/10 border border-white/20 rounded-md px-4 py-2 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold text-red-400 drop-shadow-sm">1</span>
            <span className="text-[10px] font-bold text-white/70 uppercase tracking-widest">High Risk</span>
          </div>
          <div className="bg-white/10 border border-white/20 rounded-md px-4 py-2 flex flex-col items-center justify-center">
            <span className="text-3xl font-extrabold text-amber-400 drop-shadow-sm">2</span>
            <span className="text-[10px] font-bold text-white/70 uppercase tracking-widest">Medium Risk</span>
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
        {risks.map((risk, i) => {
          const Icon = risk.icon;
          return (
            <div key={i} className={`bg-white/60 backdrop-blur-md border ${risk.border} rounded-sm shadow-lg p-6 flex flex-col justify-between hover:bg-white/80 transition-all`}>
              
              <div className="flex justify-between items-start mb-6">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest block mb-1">{risk.equipment}</span>
                  <h3 className="text-xl font-bold text-slate-900 drop-shadow-sm">{risk.name}</h3>
                </div>
                <div className={`flex items-center gap-2 px-3 py-1 bg-white/50 border border-white/50 rounded-full shadow-sm ${risk.color}`}>
                  <Icon size={14} />
                  <span className="text-[10px] font-extrabold uppercase tracking-widest">{risk.level}</span>
                </div>
              </div>

              <div className="mb-6">
                <div className="flex justify-between text-xs font-bold text-slate-700 mb-2">
                  <span>Wear Progression</span>
                  <span>{risk.progress}%</span>
                </div>
                <div className="w-full bg-slate-200/50 rounded-full h-2.5 overflow-hidden border border-slate-300/30">
                  <div className={`${risk.bg} h-full`} style={{ width: `${risk.progress}%` }}></div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-white/30 pt-6">
                <div className="flex flex-col">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-1">Time to Fail</span>
                  <span className="text-sm font-extrabold text-slate-900">{risk.timeline}</span>
                </div>
                <div className="flex flex-col border-l border-white/40 pl-4">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-1">Est. Cost</span>
                  <span className="text-sm font-extrabold text-slate-900">{risk.cost}</span>
                </div>
                <div className="flex flex-col border-l border-white/40 pl-4">
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 mb-1">AI Confidence</span>
                  <span className="text-sm font-extrabold text-[#1F429C]">{risk.confidence}</span>
                </div>
              </div>
              
              <div className="mt-6 bg-white/50 border border-slate-200/50 rounded-md p-3 flex items-start gap-3 shadow-sm">
                <div className={`mt-0.5 ${risk.color}`}>
                  <Icon size={16} />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold tracking-widest text-slate-500 block mb-0.5">Recommended Action</span>
                  <span className="text-xs font-bold text-slate-800">{risk.action}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};

export default Maintenance;
