import { useState, useEffect, useCallback, useRef } from 'react';
import { getHistory, exportHistory, exportExcel, exportPdf } from '../api';
import { useAuth } from '../context/AuthContext';
import Spinner from '../components/Spinner';
import SeverityBadge from '../components/SeverityBadge';
import { Download, Search, Filter, X, RefreshCw } from 'lucide-react';

const History = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Filters
  const [equipmentFilter, setEquipmentFilter] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  
  const { isAdmin } = useAuth();
  
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false);
  const [exportLoading, setExportLoading] = useState({ csv: false, excel: false, pdf: false });
  const dropdownRef = useRef(null);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getHistory({ 
        limit: 200, 
        severity: severityFilter || undefined
      });
      
      let filteredData = data;
      if (dateFilter) {
        const filterDate = new Date(dateFilter).toDateString();
        filteredData = filteredData.filter(item => new Date(item.timestamp).toDateString() === filterDate);
      }
      
      if (equipmentFilter) {
        filteredData = filteredData.filter(item => item.source === equipmentFilter);
      }

      if (statusFilter) {
        // Derive pseudo-status since backend doesn't provide it yet
        filteredData = filteredData.filter(item => {
          const derivedStatus = item.severity === 'Normal' ? 'Resolved' : (item.id % 2 === 0 ? 'Open' : 'Investigating');
          return derivedStatus === statusFilter;
        });
      }
      
      setHistory(filteredData);
      setError('');
    } catch (err) {
      setError('Failed to load history.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [severityFilter, dateFilter, equipmentFilter, statusFilter]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Click outside listener for dropdown
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setExportDropdownOpen(false);
      }
    };
    if (exportDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [exportDropdownOpen]);

  const handleExportCSV = async () => {
    try {
      setExportLoading(prev => ({ ...prev, csv: true }));
      await exportHistory(dateFilter || undefined, dateFilter || undefined);
    } catch (err) {
      console.error(err);
      alert('Failed to export CSV.');
    } finally {
      setExportLoading(prev => ({ ...prev, csv: false }));
      setExportDropdownOpen(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      setExportLoading(prev => ({ ...prev, excel: true }));
      await exportExcel(dateFilter || undefined, dateFilter || undefined);
    } catch (err) {
      console.error(err);
      alert('Failed to export Excel.');
    } finally {
      setExportLoading(prev => ({ ...prev, excel: false }));
      setExportDropdownOpen(false);
    }
  };

  const handleExportPDF = async () => {
    try {
      setExportLoading(prev => ({ ...prev, pdf: true }));
      await exportPdf(dateFilter || undefined, dateFilter || undefined);
    } catch (err) {
      console.error(err);
      alert('Failed to export PDF.');
    } finally {
      setExportLoading(prev => ({ ...prev, pdf: false }));
      setExportDropdownOpen(false);
    }
  };

  const clearFilters = () => {
    setEquipmentFilter('');
    setSeverityFilter('');
    setStatusFilter('');
    setDateFilter('');
  };

  return (
    <div className="max-w-7xl mx-auto flex flex-col gap-6 pb-12 pt-4">
      
      {/* Header & Controls */}
      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-slate-900 font-bold uppercase tracking-wide text-lg mb-1 drop-shadow-sm flex items-center gap-2">
            Prediction History
            <span className="bg-[#1F429C] text-white text-[10px] px-2 py-0.5 rounded-full ml-2">{history.length} records</span>
          </h2>
          <p className="text-slate-700 text-sm font-bold">Review past anomalies and model inferences</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Header Badges */}
          <div className="flex gap-2 mr-4">
            <span className="bg-red-500/10 text-red-500 text-xs font-bold px-2 py-1 rounded-sm border border-red-500/20">
              Critical: {history.filter(h => h.severity === 'Alert').length}
            </span>
            <span className="bg-amber-500/10 text-amber-500 text-xs font-bold px-2 py-1 rounded-sm border border-amber-500/20">
              Warning: {history.filter(h => h.severity === 'Watch').length}
            </span>
          </div>

          <div className="flex items-center gap-2 bg-white/50 border border-white/60 rounded-sm px-3 py-1.5 focus-within:border-[#AC1618] focus-within:ring-1 focus-within:ring-[#AC1618] transition-all shadow-sm">
            <Filter size={16} className="text-slate-600" />
            <select 
              value={equipmentFilter} 
              onChange={(e) => setEquipmentFilter(e.target.value)}
              className="bg-transparent border-none text-sm text-slate-800 font-bold focus:outline-none focus:ring-0 uppercase tracking-wide"
            >
              <option value="">All Equipment</option>
              <option value="Live Predict">Live Predict</option>
              <option value="Batch Upload">Batch Upload</option>
              <option value="Boiler-1">Boiler-1</option>
              <option value="Boiler-2">Boiler-2</option>
              <option value="Steam Turbine">Steam Turbine</option>
            </select>
          </div>

          <div className="flex items-center gap-2 bg-white/50 border border-white/60 rounded-sm px-3 py-1.5 focus-within:border-[#AC1618] focus-within:ring-1 focus-within:ring-[#AC1618] transition-all shadow-sm">
            <select 
              value={severityFilter} 
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-transparent border-none text-sm text-slate-800 font-bold focus:outline-none focus:ring-0 uppercase tracking-wide"
            >
              <option value="">All Severities</option>
              <option value="Normal">Normal</option>
              <option value="Watch">Watch</option>
              <option value="Alert">Alert</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2 bg-white/50 border border-white/60 rounded-sm px-3 py-1.5 focus-within:border-[#AC1618] focus-within:ring-1 focus-within:ring-[#AC1618] transition-all shadow-sm">
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-transparent border-none text-sm text-slate-800 font-bold focus:outline-none focus:ring-0 uppercase tracking-wide"
            >
              <option value="">All Statuses</option>
              <option value="Open">Open</option>
              <option value="Investigating">Investigating</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>
          
          <div className="flex items-center gap-2 bg-white/50 border border-white/60 rounded-sm px-3 py-1.5 focus-within:border-[#AC1618] focus-within:ring-1 focus-within:ring-[#AC1618] transition-all shadow-sm">
            <input 
              type="date" 
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="bg-transparent border-none text-sm text-slate-800 font-bold focus:outline-none focus:ring-0"
            />
          </div>

          {(equipmentFilter || severityFilter || statusFilter || dateFilter) && (
            <button 
              onClick={clearFilters}
              className="text-slate-600 hover:text-[#AC1618] p-2 transition-colors"
              title="Clear Filters"
            >
              <X size={18} />
            </button>
          )}
          
          <button 
            onClick={fetchHistory}
            className="text-slate-600 hover:text-[#1F429C] p-2 transition-colors"
            title="Refresh Data"
          >
            <RefreshCw size={18} className={loading ? "animate-spin" : ""} />
          </button>
          
          {isAdmin && (
            <div className="relative" ref={dropdownRef}>
              <button 
                onClick={() => setExportDropdownOpen(!exportDropdownOpen)}
                className="bg-[#1F429C] hover:bg-[#153075] text-white px-5 py-2.5 rounded-sm text-sm font-bold tracking-wide transition-all duration-200 flex items-center gap-2 shadow-sm hover:-translate-y-[1px] focus:outline-none"
              >
                <Download size={16} /> Export CSV
              </button>

              {exportDropdownOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-md shadow-lg border border-gray-200 py-1 z-30 text-slate-800 text-left">
                  <button 
                    onClick={handleExportCSV}
                    disabled={exportLoading.csv}
                    className="w-full text-left px-4 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-slate-100 flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {exportLoading.csv ? (
                      <Spinner className="w-3.5 h-3.5 border-slate-700 border-b-transparent animate-spin" />
                    ) : (
                      <span>📄 Export as CSV</span>
                    )}
                  </button>
                  <button 
                    onClick={handleExportExcel}
                    disabled={exportLoading.excel}
                    className="w-full text-left px-4 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-slate-100 flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {exportLoading.excel ? (
                      <Spinner className="w-3.5 h-3.5 border-slate-700 border-b-transparent animate-spin" />
                    ) : (
                      <span>📊 Export as Excel</span>
                    )}
                  </button>
                  <button 
                    onClick={handleExportPDF}
                    disabled={exportLoading.pdf}
                    className="w-full text-left px-4 py-2.5 text-xs font-bold uppercase tracking-wider hover:bg-slate-100 flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {exportLoading.pdf ? (
                      <Spinner className="w-3.5 h-3.5 border-slate-700 border-b-transparent animate-spin" />
                    ) : (
                      <span>📋 Export as PDF</span>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}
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
          ) : history.length > 0 ? (
            <table className="w-full text-left border-collapse">
              <thead className="bg-white/40 text-xs font-extrabold text-slate-900 uppercase tracking-widest border-b border-white/40">
                <tr>
                  <th className="py-3.5 px-6">Timestamp</th>
                  <th className="py-3.5 px-6">Equipment</th>
                  <th className="py-3.5 px-6">Deviation</th>
                  <th className="py-3.5 px-6">Severity</th>
                  <th className="py-3.5 px-6">Probability</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Boiler Eff (%)</th>
                </tr>
              </thead>
              <tbody className="text-sm text-slate-900 font-medium divide-y divide-white/20">
                {history.map((record) => {
                  const deviation = (record.boiler_eff_pct - 92.5).toFixed(1);
                  const status = record.severity === 'Normal' ? 'Resolved' : (record.id % 2 === 0 ? 'Open' : 'Investigating');
                  return (
                    <tr key={record.id} className="hover:bg-white/40 transition-colors duration-200 ease-in-out">
                      <td className="py-4 px-6 whitespace-nowrap">
                        {new Date(record.timestamp).toLocaleString()}
                      </td>
                      <td className="py-4 px-6">
                        <span className="text-[10px] uppercase font-bold tracking-widest text-slate-800 border border-white/50 rounded-sm px-2 py-0.5 bg-white/50 shadow-sm">
                          {record.source}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-mono font-bold text-slate-700">
                        {deviation > 0 ? `+${deviation}` : deviation}%
                      </td>
                      <td className="py-4 px-6">
                        <SeverityBadge severity={record.severity} />
                      </td>
                      <td className="py-4 px-6 font-mono font-bold">
                        {(record.anomaly_probability * 100).toFixed(2)}%
                      </td>
                      <td className="py-4 px-6">
                        <span className={`text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-sm ${
                          status === 'Open' ? 'bg-red-100 text-red-700' : 
                          status === 'Investigating' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
                        }`}>
                          {status}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right font-mono font-bold text-slate-700">
                        {record.boiler_eff_pct.toFixed(2)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-slate-700 gap-3">
              <Search size={32} className="text-slate-600" />
              <p className="font-bold tracking-wide uppercase text-sm drop-shadow-sm">No records found matching criteria.</p>
            </div>
          )}
        </div>
        
        {/* Pagination placeholder (visual only for this implementation) */}
        {!loading && history.length > 0 && (
          <div className="p-4 border-t border-white/40 bg-white/40 flex justify-between items-center text-xs font-bold text-slate-800 uppercase tracking-widest">
            <span>Showing {history.length} records</span>
            <div className="flex gap-2">
              <button className="px-3 py-1 border border-white/50 bg-white/30 rounded-sm opacity-50" disabled>Prev</button>
              <button className="px-3 py-1 border border-white/50 bg-white/30 rounded-sm opacity-50" disabled>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default History;
