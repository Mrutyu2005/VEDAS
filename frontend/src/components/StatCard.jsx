const StatCard = ({ title, value, color }) => {
  let borderColor = 'border-l-[#1F429C]'; 
  
  if (color === 'red') borderColor = 'border-l-[#AC1618]'; 
  if (color === 'amber' || color === 'yellow') borderColor = 'border-l-[#FDCF55]'; 
  if (color === 'green') borderColor = 'border-l-emerald-600';
  if (color === 'blue') borderColor = 'border-l-[#1F429C]';

  return (
    <div className={`bg-white/60 backdrop-blur-md border-y border-r border-white/40 border-l-4 ${borderColor} rounded-sm p-6 shadow-lg transition-all duration-200 ease-in-out hover:shadow-xl hover:-translate-y-[1px]`}>
      <h3 className="text-slate-700 font-bold uppercase tracking-wide text-xs mb-2">{title}</h3>
      <div className="text-slate-900 font-extrabold text-3xl tracking-tight drop-shadow-sm">
        {value}
      </div>
    </div>
  );
};

export default StatCard;
