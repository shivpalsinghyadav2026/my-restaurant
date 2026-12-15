const MetricCard = ({ label, value, note, Icon, tone = 'orange' }) => {
  const toneClasses = tone === 'green'
    ? 'bg-green-50 text-green-700'
    : tone === 'blue'
      ? 'bg-blue-50 text-blue-700'
      : tone === 'amber'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-orange-50 text-orange-700';

  return (
    <article className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-stone-500">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">{value}</p>
        </div>
        {Icon && (
          <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${toneClasses}`}>
            <Icon size={20} />
          </span>
        )}
      </div>
      {note && <p className="mt-4 text-xs leading-5 text-stone-500">{note}</p>}
    </article>
  );
};

export default MetricCard;
