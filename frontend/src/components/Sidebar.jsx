import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Home, LayoutDashboard, LineChart, FileText, Bell, Database, Info, History, Settings } from 'lucide-react';

const Sidebar = () => {
  const { isAdmin } = useAuth();

  const navLinkClass = ({ isActive }) => 
    `flex items-center gap-3 px-4 py-3 text-sm font-medium transition-all duration-200 ease-in-out ${
      isActive 
        ? 'border-l-4 border-[#FDCF55] bg-black/10 text-white' 
        : 'border-l-4 border-transparent text-amber-100/80 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <aside className="w-64 bg-[#AC1618] text-white flex flex-col h-full shadow-xl z-20 shrink-0">
      {/* Branding */}
      <div className="h-20 flex items-center justify-center border-b border-black/10 px-6">
        <div className="bg-white p-1.5 rounded-sm w-12 h-12 flex items-center justify-center shadow-sm">
          <img 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuARFCZBwWXvzxQ9SZxa7Uqq74s-KGxyIdJ5LLKE7Drchf_b2gvLmsC2OKH2aKD_lQ4lAVMmnuzT1Da4Y1xpNnfeOJoHsGINkpJ8wG8GM05ZiojF97tSs8cLXsr1SgbAAk0TlIVVr7iUw4xHWCNoSpuiVmnjc9PBFN-QeIB1sQkv1cuJxMU1b5LcUMXmsG89Rx7_ZnNpe3LPU-HgskbnZEI6VsHvuC_20kaPSNUe9S28R1xr_L9ckfBihqL1fZsXZpSAhmTUtQ5EOMY" 
            alt="Hindalco Logo" 
            className="w-full h-auto"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-6">
        <nav className="flex flex-col space-y-1">
          <div className="px-4 text-xs font-bold tracking-widest text-[#FDCF55]/80 uppercase mb-2 mt-4">General</div>
          <NavLink to="/home" className={navLinkClass}>
            <Home size={18} /> Home
          </NavLink>
          <NavLink to="/dashboard" className={navLinkClass}>
            <LayoutDashboard size={18} /> Dashboard
          </NavLink>
          
          <div className="px-4 text-xs font-bold tracking-widest text-[#FDCF55]/80 uppercase mb-2 mt-6">Operations</div>
          <NavLink to="/predict" className={navLinkClass}>
            <Activity size={18} /> Live Predict
          </NavLink>
          <NavLink to="/predict/batch" className={navLinkClass}>
            <Database size={18} /> Batch Predict
          </NavLink>
          
          <div className="px-4 text-xs font-bold tracking-widest text-[#FDCF55]/80 uppercase mb-2 mt-6">Analytics</div>
          <NavLink to="/history" className={navLinkClass}>
            <History size={18} /> History
          </NavLink>
          <NavLink to="/stats" className={navLinkClass}>
            <LineChart size={18} /> Statistics
          </NavLink>

          {isAdmin && (
            <>
              <div className="px-4 text-xs font-bold tracking-widest text-[#FDCF55]/80 uppercase mb-2 mt-6">Administration</div>
              <NavLink to="/predict/csv" className={navLinkClass}>
                <FileText size={18} /> CSV Upload
              </NavLink>
              <NavLink to="/model" className={navLinkClass}>
                <Info size={18} /> Model Info
              </NavLink>
              <NavLink to="/access-logs" className={navLinkClass}>
                <Bell size={18} /> Access Logs
              </NavLink>
              <NavLink to="/settings" className={navLinkClass}>
                <Settings size={18} /> Settings
                <span className="ml-auto text-[9px] bg-white/20 text-white font-extrabold px-1.5 py-0.5 rounded tracking-wider uppercase shrink-0">Admin</span>
              </NavLink>
            </>
          )}
        </nav>
      </div>
      
      {/* Footer minimal info */}
      <div className="p-4 border-t border-black/10 text-xs text-amber-100/60 font-medium">
        Hindalco CPP v2.0
      </div>
    </aside>
  );
};

// Simple Activity icon replacement if not available in lucide-react destructuring above
import { Activity } from 'lucide-react';

export default Sidebar;
