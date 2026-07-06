import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { Search, Bell } from 'lucide-react';
import SeverityBadge from './SeverityBadge';
import { timeAgo } from '../utils/time';

const Header = () => {
  const { user, logout, isAdmin } = useAuth();
  const { notifications, unreadCount, markAllRead } = useNotifications();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const dropdownRef = useRef(null);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const navLinkClass = ({ isActive }) => 
    `text-sm font-semibold transition-colors duration-200 ease-in-out px-1 py-4 ${
      isActive 
        ? 'text-white border-b-2 border-[#FDCF55]' 
        : 'text-gray-300 hover:text-white border-b-2 border-transparent'
    }`;

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [dropdownOpen]);

  return (
    <header className="w-full bg-[#333333]/90 backdrop-blur-md border-b border-white/10 shrink-0 z-30 relative">
      <div className="w-full max-w-[1400px] mx-auto px-6 h-[72px] flex items-center justify-between">
        
        {/* Left: Branding */}
        {/* Left: Branding & Home */}
        <NavLink to="/home" className="flex items-center h-full relative cursor-pointer group hover:opacity-90 transition-opacity">
          <div className="bg-white p-1 rounded-sm w-16 h-16 shadow-md -mb-8 z-40 flex items-center justify-center border border-slate-200">
            <img 
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuARFCZBwWXvzxQ9SZxa7Uqq74s-KGxyIdJ5LLKE7Drchf_b2gvLmsC2OKH2aKD_lQ4lAVMmnuzT1Da4Y1xpNnfeOJoHsGINkpJ8wG8GM05ZiojF97tSs8cLXsr1SgbAAk0TlIVVr7iUw4xHWCNoSpuiVmnjc9PBFN-QeIB1sQkv1cuJxMU1b5LcUMXmsG89Rx7_ZnNpe3LPU-HgskbnZEI6VsHvuC_20kaPSNUe9S28R1xr_L9ckfBihqL1fZsXZpSAhmTUtQ5EOMY" 
              alt="Hindalco Logo" 
              className="w-full h-auto"
            />
          </div>
          <div className="ml-5 hidden md:flex flex-col justify-center text-white">
            <span className="font-bold tracking-wider text-sm uppercase drop-shadow-md">Hindalco Industries Ltd.</span>
            <span className="text-xs text-gray-300 font-medium">Hirakud Smelter & Power Plant, Sambalpur</span>
          </div>
        </NavLink>

        {/* Center: Navigation */}
        <nav className="hidden lg:flex items-center gap-6 h-full">
          <NavLink to="/dashboard" className={navLinkClass}>Dashboard</NavLink>
          <NavLink to="/history" className={navLinkClass}>Anomalies</NavLink>
          <NavLink to="/equipment" className={navLinkClass}>Equipment</NavLink>
          <NavLink to="/maintenance" className={navLinkClass}>Maintenance</NavLink>
          <NavLink to="/alerts" className={navLinkClass}>
            Alerts
            {unreadCount > 0 && (
              <span className="ml-1.5 bg-red-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">{unreadCount}</span>
            )}
          </NavLink>
          <NavLink to="/reports" className={navLinkClass}>Reports</NavLink>
          
          {isAdmin && (
            <>
              <NavLink to="/predict/csv" className={navLinkClass} title="Upload CSV or XLS file to predict data">
                Upload CSV
              </NavLink>
              <NavLink to="/settings" className={navLinkClass}>Settings</NavLink>
              <NavLink to="/access-logs" className={navLinkClass}>Logs</NavLink>
            </>
          )}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-6 text-white h-full relative">



          {/* Bell Icon for Notifications */}
          {user && (
            <div className="relative flex items-center">
              <button 
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="text-gray-300 hover:text-white transition-colors relative p-1.5 rounded-full hover:bg-white/10 focus:outline-none"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-red-600 text-white text-[9px] font-extrabold rounded-full min-w-4 h-4 px-1 flex items-center justify-center border border-[#333]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              {dropdownOpen && (
                <div 
                  ref={dropdownRef}
                  className="absolute right-0 top-10 w-80 bg-white shadow-xl rounded-lg border border-gray-200 z-50 text-slate-800 flex flex-col"
                >
                  <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100 bg-gray-50 rounded-t-lg">
                    <span className="font-bold text-sm text-slate-900">Recent Alerts</span>
                    <button 
                      onClick={() => markAllRead()}
                      className="text-blue-600 hover:text-blue-800 text-xs font-bold transition-colors"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="overflow-y-auto max-h-72 divide-y divide-gray-100">
                    {notifications.length > 0 ? (
                      notifications.map((alert) => {
                        const seenIdsStr = localStorage.getItem('cpp_seen_alert_ids');
                        const isRead = seenIdsStr ? JSON.parse(seenIdsStr).includes(alert.id) : false;
                        const isUnread = !isRead;
                        return (
                          <div 
                            key={alert.id}
                            onClick={() => {
                              navigate('/history');
                              setDropdownOpen(false);
                            }}
                            className={`p-3 text-left transition-colors flex flex-col gap-1.5 cursor-pointer hover:bg-gray-50 ${
                              isUnread ? 'border-l-2 border-blue-400 bg-blue-50/50' : 'bg-white'
                            }`}
                          >
                            <div className="flex justify-between items-center">
                              <SeverityBadge severity={alert.severity} />
                              <span className="text-[10px] text-gray-500 font-semibold">{timeAgo(alert.timestamp)}</span>
                            </div>
                            <div className="text-xs text-slate-700">
                              Boiler Eff: {alert.boiler_eff_pct != null ? `${alert.boiler_eff_pct.toFixed(1)}%` : 'N/A'} | Prob: {alert.anomaly_probability != null ? alert.anomaly_probability.toFixed(4) : 'N/A'}
                            </div>
                            <div className="text-[9px] text-gray-500 uppercase font-semibold">
                              Shift {alert.shift || 'N/A'}
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-8 flex flex-col items-center justify-center gap-2">
                        <Bell size={24} className="text-gray-300" />
                        <span className="text-xs text-gray-400 font-bold uppercase tracking-wider">No recent alerts</span>
                      </div>
                    )}
                  </div>
                  <div className="border-t border-gray-100 p-2.5 text-center bg-gray-50 rounded-b-lg">
                    <NavLink 
                      to="/history" 
                      onClick={() => setDropdownOpen(false)}
                      className="text-xs font-bold text-slate-700 hover:text-[#AC1618] uppercase tracking-wide transition-colors"
                    >
                      View all in History
                    </NavLink>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* User Display Dropdown */}
          {user ? (
            <div className="relative group ml-2">
              <button className="flex items-center gap-2 text-xs font-bold text-gray-200 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-sm transition-colors focus:outline-none drop-shadow-sm tracking-wide">
                <span>{user.full_name || user.username}</span>
                <span className="text-[10px]">▼</span>
              </button>
              <div className="absolute right-0 mt-2 w-36 bg-white shadow-xl rounded-sm border border-gray-200 z-50 text-slate-800 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                <button 
                  onClick={logout}
                  className="w-full text-left px-4 py-2.5 text-xs font-bold text-[#AC1618] hover:bg-red-50 uppercase tracking-wide transition-colors"
                >
                  Logout
                </button>
              </div>
            </div>
          ) : (
            <button 
              onClick={() => navigate('/login')}
              className="bg-[#AC1618] hover:bg-[#8f1214] text-white px-4 py-1.5 rounded-sm text-xs font-bold transition-colors shadow-sm ml-2"
            >
              Login
            </button>
          )}
        </div>
        
      </div>
    </header>
  );
};

export default Header;
