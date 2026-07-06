import { useState, useEffect, useCallback } from 'react';
import { getAccessLogs, exportAccessLogs } from '../api';
import Spinner from '../components/Spinner';
import SeverityBadge from '../components/SeverityBadge';
import { Download, Search, X } from 'lucide-react';

const AccessLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [searchUser, setSearchUser] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getAccessLogs({ limit: 150 });
      
      let filteredData = data;
      
      if (searchUser) {
        const lowerSearch = searchUser.toLowerCase();
        filteredData = filteredData.filter(log => 
          log.username.toLowerCase().includes(lowerSearch)
        );
      }
      
      if (statusFilter) {
        filteredData = filteredData.filter(log => 
          log.status_code.toString().startsWith(statusFilter)
        );
      }
      
      setLogs(filteredData);
      setError('');
    } catch (err) {
      setError('Failed to load access logs.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [searchUser, statusFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleExport = async () => {
    try {
      const blob = await exportAccessLogs();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `access_logs_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to export logs.');
    }
  };

  const clearFilters = () => {
    setSearchUser('');
    setStatusFilter('');
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6 pb-12 pt-4">
      
      {/* Header & Controls */}
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-slate-900 font-bold uppercase tracking-wide text-lg mb-1 drop-shadow-sm">System Access Logs</h2>
          <p className="text-slate-700 text-sm font-bold">Audit trail of API requests and user activities</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-white/50 border border-white/60 rounded-sm px-3 py-1.5 focus-within:border-[#AC1618] focus-within:ring-1 focus-within:ring-[#AC1618] transition-all shadow-sm">
            <Search size={16} className="text-slate-600" />
            <input 
              type="text" 
              placeholder="Search user..."
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              className="bg-transparent border-none text-sm text-slate-800 font-bold focus:outline-none focus:ring-0 w-32 placeholder-slate-500"
            />
          </div>
          
          <div className="flex items-center gap-2 bg-white/50 border border-white/60 rounded-sm px-3 py-1.5 focus-within:border-[#AC1618] focus-within:ring-1 focus-within:ring-[#AC1618] transition-all shadow-sm">
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-sm text-slate-800 font-bold focus:outline-none focus:ring-0 uppercase tracking-wide"
            >
              <option value="">All Statuses</option>
              <option value="20">2xx (Success)</option>
              <option value="40">4xx (Client Error)</option>
              <option value="50">5xx (Server Error)</option>
            </select>
          </div>

          {(searchUser || statusFilter) && (
            <button 
              onClick={clearFilters}
              className="text-slate-600 hover:text-[#AC1618] p-2 transition-colors"
              title="Clear Filters"
            >
              <X size={18} />
            </button>
          )}
          
          <button 
            onClick={handleExport}
            className="bg-[#1F429C] hover:bg-[#153075] text-white px-5 py-2.5 rounded-sm text-sm font-bold tracking-wide transition-all duration-200 flex items-center gap-2 shadow-sm hover:-translate-y-[1px]"
          >
            <Download size={16} /> Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-500/80 backdrop-blur-md border border-red-300 text-white px-4 py-3 rounded-sm text-sm font-bold shadow-sm">
          {error}
        </div>
      )}

      {/* Table Section */}
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg overflow-hidden flex flex-col flex-1">
        <div className="overflow-x-auto min-h-[400px]">
          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Spinner className="w-12 h-12 border-slate-700 border-b-transparent" />
            </div>
          ) : logs.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/40 text-xs font-extrabold text-slate-900 uppercase tracking-widest border-b border-white/40">
                <tr>
                  <th className="py-3.5 px-6">Timestamp</th>
                  <th className="py-3.5 px-6">User</th>
                  <th className="py-3.5 px-6">Method</th>
                  <th className="py-3.5 px-6">Endpoint</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6">IP Address</th>
                </tr>
              </thead>
              <tbody className="text-sm text-slate-900 font-medium divide-y divide-white/20">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-white/40 transition-colors duration-200 ease-in-out">
                    <td className="py-4 px-6 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-4 px-6 font-extrabold text-[#1F429C]">
                      {log.username}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`text-[10px] uppercase font-bold tracking-widest border rounded-sm px-2 py-0.5 bg-white/60 shadow-sm
                        ${log.method === 'GET' ? 'text-blue-800 border-blue-300' : 
                          log.method === 'POST' ? 'text-emerald-800 border-emerald-300' : 
                          'text-slate-800 border-slate-300'}`}
                      >
                        {log.method}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-mono font-bold text-xs">
                      {log.endpoint}
                    </td>
                    <td className="py-4 px-6">
                      <SeverityBadge severity={log.status_code.toString()} />
                    </td>
                    <td className="py-4 px-6 font-mono font-bold text-xs text-slate-700">
                      {log.ip_address}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-slate-700 gap-3">
              <Search size={32} className="text-slate-600" />
              <p className="font-bold tracking-wide uppercase text-sm drop-shadow-sm">No logs found matching criteria.</p>
            </div>
          )}
        </div>
        
        {/* Pagination placeholder */}
        {!loading && logs.length > 0 && (
          <div className="p-4 border-t border-white/40 bg-white/40 flex justify-between items-center text-xs font-bold text-slate-800 uppercase tracking-widest">
            <span>Showing {logs.length} records</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default AccessLogs;
