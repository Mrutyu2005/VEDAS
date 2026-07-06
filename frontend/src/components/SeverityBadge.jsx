const SeverityBadge = ({ severity }) => {
  let styleClass = '';
  let displaySeverity = severity || 'Normal';

  // Map numbers to strings if needed
  if (displaySeverity === 0) displaySeverity = 'Normal';
  if (displaySeverity === 1) displaySeverity = 'Watch';
  if (displaySeverity === 2) displaySeverity = 'Alert';

  // If passed HTTP status codes (for Access Logs)
  if (typeof displaySeverity === 'string' && displaySeverity.startsWith('20')) {
    displaySeverity = 'Normal';
  } else if (typeof displaySeverity === 'string' && (displaySeverity.startsWith('40') || displaySeverity.startsWith('50'))) {
    displaySeverity = 'Alert';
  }

  // Handle strings (case insensitive)
  const normalized = String(displaySeverity).toLowerCase();

  if (normalized === 'normal') {
    styleClass = 'bg-emerald-50 text-emerald-800 border border-emerald-200/60 rounded-none text-xs font-semibold px-2.5 py-0.5 uppercase tracking-wide';
  } else if (normalized === 'watch') {
    styleClass = 'bg-amber-50 text-amber-800 border border-amber-200/60 rounded-none text-xs font-semibold px-2.5 py-0.5 uppercase tracking-wide';
  } else if (normalized === 'alert') {
    styleClass = 'bg-red-50 text-[#AC1618] border border-red-200/60 rounded-none text-xs font-semibold px-2.5 py-0.5 uppercase tracking-wide';
  } else {
    styleClass = 'bg-slate-100 text-slate-800 border border-slate-200/60 rounded-none text-xs font-semibold px-2.5 py-0.5 uppercase tracking-wide';
  }

  return (
    <span className={styleClass}>
      {displaySeverity}
    </span>
  );
};

export default SeverityBadge;
