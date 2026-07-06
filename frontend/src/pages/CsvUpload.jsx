import { useState, useRef } from 'react';
import { predictCsv, downloadSampleDataset, uploadSampleDataset } from '../api';
import Spinner from '../components/Spinner';
import SeverityBadge from '../components/SeverityBadge';
import { UploadCloud, File as FileIcon, X, CheckCircle, XCircle, Download, Info, Upload } from 'lucide-react';

const EXPECTED_COLUMNS_MIN = 46;
const EXPECTED_COLUMNS_MAX = 47;

const CsvUpload = () => {
  const [file, setFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [columnValidation, setColumnValidation] = useState(null);
  const [downloadingSample, setDownloadingSample] = useState(false);
  const [uploadingSample, setUploadingSample] = useState(false);
  
  const fileInputRef = useRef(null);
  const sampleInputRef = useRef(null);

  const validateFile = (selectedFile) => {
    if (!selectedFile) return;
    
    const isCsv = selectedFile.type === 'text/csv' || selectedFile.name.endsWith('.csv');
    const isExcel = selectedFile.name.endsWith('.xlsx') || selectedFile.name.endsWith('.xls');
    
    if (!isCsv && !isExcel) {
      setError('Please upload a valid CSV or Excel file.');
      return;
    }
    
    setFile(selectedFile);
    setError('');
    setResult(null);

    if (isCsv) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const text = e.target.result;
        const firstLine = text.split('\n')[0];
        const cols = firstLine.split(',').length;
        
        setColumnValidation({
          count: cols,
          isValid: cols >= EXPECTED_COLUMNS_MIN && cols <= EXPECTED_COLUMNS_MAX
        });
      };
      reader.readAsText(selectedFile.slice(0, 4096));
    } else {
      // Excel file: bypass client-side text column check
      setColumnValidation({
        count: 'N/A',
        isValid: true
      });
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      validateFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelect = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      validateFile(e.target.files[0]);
    }
  };

  const clearFile = () => {
    setFile(null);
    setColumnValidation(null);
    setResult(null);
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await predictCsv(file);
      setResult(res);
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadSample = async () => {
    try {
      setDownloadingSample(true);
      await downloadSampleDataset();
    } catch (err) {
      console.error(err);
      alert('Failed to download sample dataset.');
    } finally {
      setDownloadingSample(false);
    }
  };

  const handleSampleUploadSelect = async (e) => {
    if (e.target.files && e.target.files.length > 0) {
      try {
        setUploadingSample(true);
        await uploadSampleDataset(e.target.files[0]);
        alert('Custom sample dataset uploaded successfully! It is now the default download for users.');
      } catch (err) {
        console.error(err);
        alert(err.response?.data?.detail || 'Failed to upload custom sample dataset.');
      } finally {
        setUploadingSample(false);
        if (sampleInputRef.current) sampleInputRef.current.value = '';
      }
    }
  };

  const handleDownloadResults = () => {
    if (!result || !result.predictions) return;
    
    const headers = ['#', 'Label', 'Severity', 'Anomaly Prob', 'Normal Prob', 'Confidence'];
    const rows = result.predictions.map((pred, i) => [
      i + 1,
      pred.label,
      pred.severity,
      pred.anomaly_probability,
      pred.normal_probability,
      pred.confidence
    ]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `predictions_${result.filename || 'results.csv'}`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="max-w-5xl mx-auto flex flex-col gap-8 pb-12 pt-4">
      
      {/* Sample Dataset Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-sm p-4 flex items-start gap-4 shadow-sm">
        <div className="mt-0.5 shrink-0 text-blue-600">
          <Info size={20} />
        </div>
        <div className="flex-1">
          <h4 className="text-sm font-bold text-blue-900">Need a sample file to test with?</h4>
          <p className="text-xs text-blue-700 mt-1">
            100 rows of synthetic plant data structured identically to the expected input format.
          </p>
          <div className="flex items-center gap-3 mt-3">
            <button
              onClick={handleDownloadSample}
              disabled={downloadingSample}
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-sm transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              {downloadingSample ? (
                <Spinner className="w-3.5 h-3.5 border-white border-b-transparent animate-spin" />
              ) : (
                <Download size={14} />
              )}
              <span>Download Sample Dataset</span>
            </button>
            
            <button
              onClick={() => sampleInputRef.current?.click()}
              disabled={uploadingSample}
              className="bg-white border border-blue-300 hover:bg-blue-50 text-blue-700 text-xs font-bold px-4 py-2 rounded-sm transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            >
              {uploadingSample ? (
                <Spinner className="w-3.5 h-3.5 border-blue-700 border-b-transparent animate-spin" />
              ) : (
                <Upload size={14} />
              )}
              <span>Upload Custom Sample</span>
            </button>
            <input 
              type="file" 
              accept=".csv" 
              className="hidden" 
              ref={sampleInputRef} 
              onChange={handleSampleUploadSelect}
            />
          </div>
        </div>
      </div>

      <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-8">
        <h2 className="text-slate-900 font-bold uppercase tracking-wide text-lg mb-6 border-b border-white/30 pb-4 drop-shadow-sm">CSV / Excel Upload</h2>
        
        {error && typeof error === 'string' && (
          <div className="bg-red-500/80 backdrop-blur-md border border-red-300 text-white px-4 py-3 rounded-sm mb-6 text-sm font-bold shadow-sm">
            {error}
          </div>
        )}
        {error && typeof error === 'object' && error.missing && (
          <div className="bg-red-500/80 backdrop-blur-md border border-red-300 text-white px-4 py-3 rounded-sm mb-6 text-sm shadow-sm">
            <p className="font-bold mb-1 uppercase tracking-wide text-xs">Missing required columns:</p>
            <p className="font-mono text-xs break-words">{error.missing.join(', ')}</p>
          </div>
        )}

        <div 
          className={`border-2 border-dashed rounded-sm h-56 flex flex-col items-center justify-center transition-all duration-200 ease-in-out mb-8 ${
            dragOver ? 'border-[#AC1618] bg-white/50' : 'border-slate-400 bg-white/30 hover:bg-white/50'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <UploadCloud className={`w-12 h-12 mb-4 transition-colors ${dragOver ? 'text-[#AC1618]' : 'text-slate-600'}`} />
          <p className="text-slate-800 font-extrabold tracking-wide mb-3 drop-shadow-sm">Drag and drop your CSV or Excel file here</p>
          <div className="flex items-center gap-4 w-64 my-2">
            <div className="h-px bg-slate-300 flex-1"></div>
            <span className="text-slate-600 text-xs font-bold uppercase tracking-widest drop-shadow-sm">or</span>
            <div className="h-px bg-slate-300 flex-1"></div>
          </div>
          <button 
            className="mt-2 border border-slate-300 bg-white/80 hover:bg-white text-slate-800 px-6 py-2 rounded-sm text-sm font-bold tracking-wide transition-colors shadow-sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Browse File
          </button>
          <input 
            type="file" 
            accept=".csv, .xlsx, .xls" 
            className="hidden" 
            ref={fileInputRef} 
            onChange={handleFileSelect}
          />
          <p className="text-xs text-slate-600 mt-5 font-bold uppercase tracking-wider">Accepted: CSV or Excel with 46 or 47 columns</p>
        </div>

        {file && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 border border-white/40 rounded-sm bg-white/50 mb-8 shadow-sm">
            <div className="flex items-center gap-4 overflow-hidden">
              <div className="p-3 bg-white rounded-sm border border-slate-200 shrink-0 shadow-sm">
                <FileIcon className="text-[#1F429C] w-6 h-6" />
              </div>
              <div className="overflow-hidden">
                <p className="text-sm font-bold text-slate-900 truncate tracking-wide">{file.name}</p>
                <div className="flex items-center gap-3 mt-1.5">
                  <span className="text-xs font-mono text-slate-700 font-bold">{formatFileSize(file.size)}</span>
                  <span className="text-slate-400">•</span>
                  {columnValidation ? (
                    columnValidation.isValid ? (
                      <span className="flex items-center gap-1.5 text-xs text-emerald-800 font-extrabold uppercase tracking-wider">
                        <CheckCircle size={14} strokeWidth={2.5} /> {columnValidation.count} columns
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs text-[#AC1618] font-extrabold uppercase tracking-wider">
                        <XCircle size={14} strokeWidth={2.5} /> Expected 46-47 cols, found {columnValidation.count}
                      </span>
                    )
                  ) : (
                    <span className="text-xs text-slate-600 font-bold uppercase tracking-wider">Validating...</span>
                  )}
                </div>
              </div>
            </div>
            
            <button 
              onClick={clearFile}
              className="p-2 text-slate-600 hover:text-[#AC1618] hover:bg-white/80 rounded-sm shrink-0 self-start sm:self-auto transition-colors shadow-sm"
            >
              <X size={20} />
            </button>
          </div>
        )}

        <div className="flex justify-end border-t border-white/30 pt-6">
          <button
            onClick={handleUpload}
            disabled={!file || loading || (columnValidation && !columnValidation.isValid)}
            className="bg-[#AC1618] hover:bg-[#8f1214] text-white px-8 py-3 rounded-sm text-sm font-bold tracking-wide transition-all duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 hover:shadow-[0_4px_12px_-2px_rgba(172,22,24,0.3)] hover:-translate-y-[1px]"
          >
            {loading ? <Spinner className="w-5 h-5 border-white border-b-transparent" /> : <UploadCloud size={18} />}
            <span>Upload & Predict</span>
          </button>
        </div>
      </div>

      {result && (
        <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg overflow-hidden flex flex-col">
          <div className="p-6 border-b border-white/30 flex flex-col sm:flex-row justify-between sm:items-center gap-5 bg-white/40">
            <div>
              <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm mb-4 drop-shadow-sm">Prediction Results: <span className="text-[#1F429C]">{result.filename}</span></h3>
              
              <div className="flex flex-wrap gap-3">
                <span className="border border-white/50 rounded-sm px-4 py-1 text-xs bg-white/60 text-slate-900 font-bold tracking-wider uppercase shadow-sm">
                  Total: {result.total}
                </span>
                <span className="border border-red-300 rounded-sm px-4 py-1 text-xs bg-red-100 text-[#AC1618] font-bold tracking-wider uppercase shadow-sm">
                  Anomalies: {result.anomaly_count}
                </span>
                <span className="border border-red-500 rounded-sm px-4 py-1 text-xs bg-[#AC1618] text-white font-bold tracking-wider uppercase shadow-sm">
                  Alerts: {result.alert_count}
                </span>
                <span className="border border-amber-400 rounded-sm px-4 py-1 text-xs bg-amber-100 text-amber-800 font-bold tracking-wider uppercase shadow-sm">
                  Watch: {result.watch_count}
                </span>
              </div>
            </div>
            
            <button 
              onClick={handleDownloadResults}
              className="bg-[#1F429C] hover:bg-[#153075] text-white px-5 py-2.5 rounded-sm text-sm font-bold tracking-wide transition-all duration-200 flex items-center gap-2 shrink-0 shadow-sm self-start sm:self-auto hover:-translate-y-[1px]"
            >
              <Download size={16} />
              <span>Download CSV</span>
            </button>
          </div>
          
          <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
            <table className="w-full text-left border-collapse relative">
              <thead className="sticky top-0 bg-white/50 backdrop-blur-md text-xs font-extrabold text-slate-900 uppercase tracking-widest border-b border-white/40 z-10 shadow-sm">
                <tr>
                  <th className="py-3.5 px-6">#</th>
                  <th className="py-3.5 px-6">Label</th>
                  <th className="py-3.5 px-6">Severity</th>
                  <th className="py-3.5 px-6">Anomaly Prob</th>
                  <th className="py-3.5 px-6">Normal Prob</th>
                  <th className="py-3.5 px-6">Confidence</th>
                </tr>
              </thead>
              <tbody className="text-sm text-slate-900 font-medium divide-y divide-white/20">
                {result.predictions.map((pred, index) => (
                  <tr key={index} className="hover:bg-white/40 transition-colors duration-200 ease-in-out">
                    <td className="py-4 px-6 text-slate-600 font-mono text-xs font-bold">{index + 1}</td>
                    <td className="py-4 px-6 font-bold">{pred.label}</td>
                    <td className="py-4 px-6">
                      <SeverityBadge severity={pred.severity} />
                    </td>
                    <td className="py-4 px-6 font-mono font-bold">
                      {(pred.anomaly_probability * 100).toFixed(2)}%
                    </td>
                    <td className="py-4 px-6 font-mono text-slate-700 font-bold">
                      {(pred.normal_probability * 100).toFixed(2)}%
                    </td>
                    <td className="py-4 px-6">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-sm text-[10px] font-bold uppercase tracking-wider bg-white border border-slate-300 shadow-sm text-slate-700">
                        {pred.confidence}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default CsvUpload;
