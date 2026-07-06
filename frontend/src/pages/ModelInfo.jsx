import { useState, useEffect } from 'react';
import { getModelInfo } from '../api';
import Spinner from '../components/Spinner';
import { CheckCircle, XCircle, Database, GitBranch, Cpu, Activity, BarChart3 } from 'lucide-react';

const ModelInfo = () => {
    const [modelInfo, setModelInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchInfo = async () => {
            try {
                setLoading(true);
                const data = await getModelInfo();
                setModelInfo(data);
                setError('');
            } catch (err) {
                setError('Failed to load model information.');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchInfo();
    }, []);

    if (loading) {
        return (
            <div className="flex h-[500px] w-full items-center justify-center">
                <Spinner className="w-12 h-12 border-slate-700 border-b-transparent" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-red-500/80 backdrop-blur-md border border-red-300 text-white px-4 py-3 rounded-sm font-bold shadow-sm">
                {error}
            </div>
        );
    }

    if (!modelInfo) {
        return <div className="p-8 text-center text-slate-500 font-bold uppercase tracking-widest">No model information available.</div>;
    }

    const FeatureBadge = ({ name }) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-sm text-xs font-extrabold uppercase tracking-wider bg-white/70 text-slate-900 border border-white/60 shadow-sm">
            {name}
        </span>
    );

    return (
        <div className="max-w-5xl mx-auto flex flex-col gap-8 pb-12 pt-4">

            {/* Overview Card */}
            <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-full bg-white/30 border-l border-white/40 hidden md:flex items-center justify-center">
                    <Database className="w-32 h-32 text-white/50 drop-shadow-sm" />
                </div>

                <div className="relative z-10 md:w-3/4">
                    <div className="flex items-center gap-3 mb-6">
                        <h2 className="text-slate-900 font-extrabold tracking-tight text-3xl drop-shadow-sm">{modelInfo.model_name || 'Unknown Model'}</h2>
                        {modelInfo.model_name ? (
                            <span className="flex items-center gap-1 text-emerald-800 bg-emerald-100/80 border border-emerald-300 px-3 py-1 rounded-none text-xs font-bold uppercase tracking-widest shadow-sm">
                                <CheckCircle size={14} strokeWidth={2.5} /> Active
                            </span>
                        ) : (
                            <span className="flex items-center gap-1 text-white bg-[#AC1618]/90 border border-red-500 px-3 py-1 rounded-none text-xs font-bold uppercase tracking-widest shadow-sm">
                                <XCircle size={14} strokeWidth={2.5} /> Inactive
                            </span>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-x-12 gap-y-6 mb-8">
                        <div>
                            <p className="text-slate-700 text-[10px] font-extrabold uppercase tracking-widest mb-1 drop-shadow-sm">Dataset</p>
                            <p className="text-slate-900 font-extrabold text-sm drop-shadow-sm">{modelInfo.trained_on || 'N/A'}</p>
                        </div>
                        <div>
                            <p className="text-slate-700 text-[10px] font-extrabold uppercase tracking-widest mb-1 drop-shadow-sm">Architecture</p>
                            <p className="text-slate-900 font-extrabold uppercase tracking-wide flex items-center gap-2 drop-shadow-sm">
                                <GitBranch size={16} className="text-[#1F429C]" strokeWidth={3} /> {modelInfo.model_type || 'Unknown'}
                            </p>
                        </div>
                        <div>
                            <p className="text-slate-700 text-[10px] font-extrabold uppercase tracking-widest mb-1 drop-shadow-sm">Loaded At</p>
                            <p className="text-slate-900 font-bold text-sm drop-shadow-sm">
                                {modelInfo.loaded_at ? new Date(modelInfo.loaded_at).toLocaleString() : 'Never'}
                            </p>
                        </div>
                        <div>
                            <p className="text-slate-700 text-[10px] font-extrabold uppercase tracking-widest mb-1 drop-shadow-sm">Total Features</p>
                            <p className="text-[#AC1618] font-extrabold text-2xl leading-none drop-shadow-sm">
                                {modelInfo.n_features || 0}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                {/* Input Schema */}
                <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/30">
                        <div className="p-2 bg-[#AC1618] text-white rounded-sm shadow-sm">
                            <Activity size={20} />
                        </div>
                        <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm drop-shadow-sm">Feature Schema</h3>
                    </div>

                    <div className="flex flex-wrap gap-2 max-h-[400px] overflow-y-auto pr-2 pb-2">
                        {modelInfo.feature_names && modelInfo.feature_names.length > 0 ? (
                            modelInfo.feature_names.map((feature, idx) => (
                                <FeatureBadge key={idx} name={feature} />
                            ))
                        ) : (
                            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">No features listed.</p>
                        )}
                    </div>
                </div>

                {/* Performance Metrics */}
                <div className="bg-white/60 backdrop-blur-md border border-white/40 rounded-sm shadow-lg p-6">
                    <div className="flex items-center gap-3 mb-6 pb-4 border-b border-white/30">
                        <div className="p-2 bg-[#1F429C] text-white rounded-sm shadow-sm">
                            <BarChart3 size={20} />
                        </div>
                        <h3 className="text-slate-900 font-bold uppercase tracking-wide text-sm drop-shadow-sm">Model Metrics</h3>
                    </div>

                    <div className="space-y-6">
                        <div>
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-[#1F429C] font-extrabold uppercase tracking-wider text-xs drop-shadow-sm">Test F1 Score</span>
                                <span className="font-mono text-slate-900 font-extrabold text-lg drop-shadow-sm">
                                    {modelInfo.test_f1 ? modelInfo.test_f1.toFixed(4) : 'N/A'}
                                </span>
                            </div>
                            <div className="w-full bg-white/40 rounded-full h-2 mt-1">
                                <div className="bg-[#1F429C] h-2 rounded-full" style={{ width: `${(modelInfo.test_f1 || 0) * 100}%` }}></div>
                            </div>
                            <p className="text-xs text-slate-800 font-medium mt-2">
                                Harmonic mean of precision and recall. Higher is better for unbalanced anomaly detection.
                            </p>
                        </div>

                        <div className="pt-4 border-t border-white/30">
                            <div className="flex justify-between items-center mb-2">
                                <span className="text-[#1F429C] font-extrabold uppercase tracking-wider text-xs drop-shadow-sm">Test ROC AUC</span>
                                <span className="font-mono text-slate-900 font-extrabold text-lg drop-shadow-sm">
                                    {modelInfo.test_roc_auc ? modelInfo.test_roc_auc.toFixed(4) : 'N/A'}
                                </span>
                            </div>
                            <div className="w-full bg-white/40 rounded-full h-2 mt-1">
                                <div className="bg-[#1F429C] h-2 rounded-full" style={{ width: `${(modelInfo.test_roc_auc || 0) * 100}%` }}></div>
                            </div>
                            <p className="text-xs text-slate-800 font-medium mt-2">
                                Area under the Receiver Operating Characteristic curve. Measures distinguishability.
                            </p>
                        </div>
                        
                        <div className="pt-4 border-t border-white/30">
                            <h4 className="text-[10px] font-extrabold uppercase tracking-widest text-slate-700 mb-2">Class Output Mapping</h4>
                            <div className="flex gap-4">
                                {Object.entries(modelInfo.class_labels || {}).map(([key, value]) => (
                                    <div key={key} className="flex flex-col bg-white/40 px-3 py-1.5 rounded-sm border border-white/50 shadow-sm">
                                        <span className="font-mono text-xs font-bold text-slate-500">Output {key}</span>
                                        <span className="text-sm font-extrabold text-slate-900 uppercase">{value}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
};

export default ModelInfo;