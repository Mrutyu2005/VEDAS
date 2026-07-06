import { useNavigate } from 'react-router-dom';
import { ShieldCheck, ArrowRight, UploadCloud, CheckCircle, Zap, Flame, AlertTriangle, Settings, Brain, Activity, BellRing, FileText, MapPin } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';

const dummyChartBlue = Array.from({ length: 20 }, () => ({ val: 40 + Math.random() * 20 }));
const dummyChartGreen = Array.from({ length: 20 }, () => ({ val: 50 + Math.random() * 10 }));
const dummyChartRed = Array.from({ length: 20 }, () => ({ val: 10 + Math.random() * 30 }));
const dummyChartEmerald = Array.from({ length: 20 }, () => ({ val: 20 + Math.random() * 10 }));

const StatCard = ({ icon: Icon, iconColor, iconBg, title, value, subValue, subLabel, trendColor, chartData, strokeColor, valueColor }) => (
  <div className="bg-[#0f172a]/70 backdrop-blur-md border border-white/10 rounded-xl p-5 shadow-2xl flex flex-col relative overflow-hidden group hover:bg-[#0f172a]/90 transition-all duration-300">
    <div className="flex gap-4 z-10 relative">
      <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
        <Icon className={`${iconColor} w-6 h-6`} />
      </div>
      <div className="flex flex-col">
        <span className="text-gray-400 text-[11px] font-bold tracking-wider uppercase mb-0.5">{title}</span>
        <span className={`${valueColor} text-2xl font-semibold tracking-tight mb-1`}>{value}</span>
        <div className="flex items-center gap-1.5 text-[11px] font-medium">
          {subValue && <span className={trendColor}>{subValue}</span>}
          <span className="text-gray-400">{subLabel}</span>
        </div>
      </div>
    </div>
    <div className="h-10 w-full mt-4 z-0">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={chartData}>
          <Line type="monotone" dataKey="val" stroke={strokeColor} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  </div>
);

const FeatureBlurb = ({ icon: Icon, title, desc }) => (
  <div className="flex flex-col items-center text-center gap-3">
    <div className="text-blue-500 mb-1">
      <Icon className="w-8 h-8" strokeWidth={1.5} />
    </div>
    <span className="text-white font-semibold text-sm">{title}</span>
    <span className="text-gray-400 text-xs leading-relaxed max-w-[200px]">{desc}</span>
  </div>
);

const Home = () => {
  const navigate = useNavigate();

  return (
    <div className="w-full relative min-h-full flex flex-col gap-12 pb-12 pt-10">

      {/* Hero Section - Wrapped in a transparent glass card for text readability */}
      <div className="relative z-10 px-4 md:px-8 max-w-4xl w-full">
        <div className="bg-[#0f172a]/70 backdrop-blur-md border border-white/10 rounded-xl p-8 md:p-10 shadow-2xl flex flex-col items-start w-full relative overflow-hidden">
          
          {/* Subtle glowing accent */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>

          {/* Location Tag */}
          <div className="absolute top-6 right-6 hidden lg:flex items-center gap-3 bg-white/5 backdrop-blur-md border border-white/10 rounded-lg py-2.5 px-3.5 shadow-xl">
            <div className="bg-blue-500/20 p-1.5 rounded-full text-blue-400">
              <MapPin size={16} />
            </div>
            <div className="flex flex-col">
              <span className="text-white text-xs font-semibold">Hirakud Captive Power Plant (CPP)</span>
              <span className="text-gray-300 text-[10px]">Sambalpur, Odisha, India</span>
            </div>
          </div>

          <h2 className="text-blue-400 font-bold tracking-widest text-xs mb-4 uppercase drop-shadow-sm">
            HINDALCO CPP INTELLIGENCE SYSTEM
          </h2>
          
          <h1 className="text-white text-4xl md:text-[3.2rem] font-bold leading-[1.15] mb-6 tracking-tight drop-shadow-lg max-w-2xl">
            Energy Anomaly Detection &<br />Predictive Maintenance
          </h1>
          
          <div className="flex items-center gap-2 text-white text-lg font-medium mb-6 drop-shadow-md">
            <ShieldCheck className="text-blue-400 w-6 h-6" />
            AI-Powered Captive Power Plant Monitoring
          </div>
          
          <p className="text-gray-300 text-base md:text-lg mb-8 max-w-xl leading-relaxed">
            Detect abnormal energy patterns, predict equipment issues, and improve plant efficiency.
          </p>
          
          <div className="flex flex-wrap items-center gap-4 mb-8">
            <button 
              onClick={() => navigate('/dashboard')}
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center gap-2 shadow-lg shadow-blue-900/50"
            >
              <LineChart size={18} /> View Dashboard <ArrowRight size={18} />
            </button>
            <button 
              onClick={() => navigate('/predict/csv')}
              className="bg-transparent backdrop-blur-sm border border-white/40 hover:bg-white/10 text-white px-6 py-3 rounded-lg font-medium transition-all duration-200 flex items-center gap-2"
            >
              <UploadCloud size={18} /> Upload Data
            </button>
          </div>
          
          <div className="flex items-center gap-2 text-blue-400 font-medium text-xs tracking-wide">
            <CheckCircle size={16} /> Secure. Reliable. Intelligent.
          </div>
        </div>
      </div>

      {/* Stats Row - Dark Glass Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 px-4 md:px-8 mt-12">
        <StatCard
          icon={Zap} iconColor="text-blue-400" iconBg="bg-blue-500/20"
          title="Energy Usage" value="467.5 MW" valueColor="text-white"
          subValue="↑ 4.3%" subLabel="vs yesterday" trendColor="text-green-400"
          chartData={dummyChartBlue} strokeColor="#3b82f6"
        />
        <StatCard
          icon={Flame} iconColor="text-green-500" iconBg="bg-green-500/20"
          title="Boiler Health" value="Normal" valueColor="text-green-500"
          subLabel="All systems operational"
          chartData={dummyChartGreen} strokeColor="#22c55e"
        />
        <StatCard
          icon={AlertTriangle} iconColor="text-red-500" iconBg="bg-red-500/20"
          title="AI Alerts" value="12" valueColor="text-red-500"
          subLabel="Detected today"
          chartData={dummyChartRed} strokeColor="#ef4444"
        />
        <StatCard
          icon={Settings} iconColor="text-emerald-400" iconBg="bg-emerald-500/20"
          title="Maintenance Risk" value="Low" valueColor="text-emerald-400"
          subLabel="Risk level"
          chartData={dummyChartEmerald} strokeColor="#34d399"
        />
      </div>

      {/* Features Row - Dark Glass Panel */}
      <div className="px-4 md:px-8 mt-6">
        <div className="bg-[#0f172a]/70 backdrop-blur-md border border-white/10 rounded-xl p-8 shadow-2xl">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
            <div className="pt-6 lg:pt-0 px-2">
              <FeatureBlurb
                icon={Brain} title="AI & ML Analytics"
                desc="Advanced machine learning models to detect anomalies and patterns."
              />
            </div>
            <div className="pt-6 lg:pt-0 px-2">
              <FeatureBlurb
                icon={Activity} title="Real-time Monitoring"
                desc="Continuous monitoring of critical parameters and energy metrics."
              />
            </div>
            <div className="pt-6 lg:pt-0 px-2">
              <FeatureBlurb
                icon={BellRing} title="Smart Alerts"
                desc="Instant notifications for abnormal events and potential failures."
              />
            </div>
            <div className="pt-6 lg:pt-0 px-2">
              <FeatureBlurb
                icon={FileText} title="Reports & Insights"
                desc="Generate detailed reports and gain actionable maintenance insights."
              />
            </div>
          </div>
        </div>
      </div>

    </div>
  );
};

export default Home;
