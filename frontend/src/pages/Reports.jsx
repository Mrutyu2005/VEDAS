import { FileText, Download, Calendar, Activity, Zap, RefreshCw, File } from 'lucide-react';

const Reports = () => {
  const reports = [
    { name: 'Weekly Performance Report', type: 'System Auto-Generated', desc: 'Summary of efficiency, availability, and anomalies over the past 7 days.', size: '4.2 MB', pages: 12, date: 'Generated: Today, 08:00 AM', status: 'Ready', icon: Activity },
    { name: 'Monthly Energy Audit', type: 'Compliance', desc: 'Detailed breakdown of active power, grid frequency stability, and CO2 deviations.', size: '15.8 MB', pages: 45, date: 'Generated: Jul 1, 2026', status: 'Ready', icon: Zap },
    { name: 'Maintenance Forecast (Q3)', type: 'Predictive', desc: 'AI-driven maintenance timeline, estimated costs, and risk assessments for Q3.', size: '8.4 MB', pages: 28, date: 'Generated: Jun 28, 2026', status: 'Requires Update', icon: Calendar },
  ];

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6 pb-12 pt-4">
      
      {/* Page Header & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Title */}
        <div className="lg:col-span-1 bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex flex-col justify-center">
          <h2 className="text-slate-900 font-bold uppercase tracking-wide text-2xl mb-2 drop-shadow-sm flex items-center gap-2">
            <FileText className="text-[#1F429C]" /> Report Center
          </h2>
          <p className="text-slate-700 text-sm font-bold">Access automated reports and generate fresh insights on-demand.</p>
        </div>

        {/* Stats */}
        <div className="lg:col-span-2 bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex items-center justify-between gap-8">
          <div className="grid grid-cols-3 gap-6 w-full">
            <div className="flex flex-col border-l-4 border-[#1F429C] pl-4">
              <span className="text-3xl font-extrabold text-slate-800 drop-shadow-sm">124</span>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mt-1">Total Reports</span>
            </div>
            <div className="flex flex-col border-l-4 border-green-500 pl-4">
              <span className="text-3xl font-extrabold text-slate-800 drop-shadow-sm">48</span>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mt-1">Auto-Generated</span>
            </div>
            <div className="flex flex-col border-l-4 border-amber-500 pl-4">
              <span className="text-sm font-extrabold text-slate-800 drop-shadow-sm mt-2">Today, 08:00 AM</span>
              <span className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mt-2">Last Updated</span>
            </div>
          </div>
        </div>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {reports.map((report, i) => {
          const Icon = report.icon;
          const isReady = report.status === 'Ready';
          
          return (
            <div key={i} className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex flex-col hover:bg-white/80 transition-colors">
              
              <div className="flex justify-between items-start mb-4">
                <div className="bg-[#1F429C]/10 p-3 rounded-full text-[#1F429C]">
                  <Icon size={24} />
                </div>
                <span className={`text-[10px] uppercase font-extrabold tracking-widest px-2 py-0.5 rounded-sm border ${
                  isReady ? 'bg-green-100 text-green-700 border-green-200' : 'bg-amber-100 text-amber-700 border-amber-200'
                }`}>
                  {report.status}
                </span>
              </div>

              <div className="mb-4 flex-1">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block mb-1">{report.type}</span>
                <h3 className="text-lg font-bold text-slate-900 leading-tight mb-2">{report.name}</h3>
                <p className="text-xs font-semibold text-slate-600">{report.desc}</p>
              </div>

              <div className="flex items-center gap-4 text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-6 bg-white/40 px-3 py-2 rounded-sm border border-white/50">
                <div className="flex items-center gap-1.5"><File size={12} /> {report.size}</div>
                <div className="flex items-center gap-1.5"><FileText size={12} /> {report.pages} Pages</div>
              </div>
              
              <p className="text-xs text-slate-500 font-bold mb-4">{report.date}</p>

              <div className="grid grid-cols-2 gap-3 mt-auto">
                <button 
                  className={`flex items-center justify-center gap-2 py-2 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors shadow-sm ${
                    isReady 
                      ? 'bg-[#1F429C] hover:bg-[#153075] text-white' 
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                  disabled={!isReady}
                >
                  <Download size={14} /> Download
                </button>
                <button 
                  className="flex items-center justify-center gap-2 py-2 rounded-sm text-xs font-bold uppercase tracking-wider bg-white/50 border border-slate-300 hover:bg-slate-100 text-slate-700 transition-colors shadow-sm"
                >
                  <RefreshCw size={14} /> Generate Fresh
                </button>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};

export default Reports;
