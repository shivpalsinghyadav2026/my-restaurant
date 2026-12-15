const badgeClass = (status) => {
  if (status === 'Ready' || status === 'In stock' || status === 'Paid') return 'bg-green-50 text-green-700';
  if (status === 'New' || status === 'Low stock' || status === 'Due') return 'bg-amber-50 text-amber-700';
  if (status === 'Preparing' || status === 'Reorder soon') return 'bg-blue-50 text-blue-700';
  return 'bg-stone-100 text-stone-600';
};

export const StatusBadge = ({ status }) => (
  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${badgeClass(status)}`}>{status}</span>
);

export const SectionHeading = ({ title, description, action }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h2 className="text-xl font-semibold text-stone-900">{title}</h2>
      {description && <p className="mt-1 text-sm text-stone-500">{description}</p>}
    </div>
    {action}
  </div>
);

export const SummaryTile = ({ label, value, tone = 'orange' }) => {
  const toneClass = tone === 'green' ? 'text-green-700' : tone === 'blue' ? 'text-blue-700' : tone === 'amber' ? 'text-amber-700' : 'text-orange-700';
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-5">
      <p className="text-sm text-stone-500">{label}</p>
      <p className={`mt-2 text-2xl font-bold ${toneClass}`}>{value}</p>
    </div>
  );
};

export const SimpleTable = ({ columns, rows }) => (
  <div className="overflow-x-auto rounded-2xl border border-stone-200 bg-white">
    <table className="w-full min-w-[620px] text-left text-sm">
      <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
        <tr>{columns.map((column) => <th key={column} className="px-5 py-3 font-medium">{column}</th>)}</tr>
      </thead>
      <tbody className="divide-y divide-stone-100">
        {rows.map((row) => (
          <tr key={row.id}>
            {row.cells.map((cell, index) => <td key={`${row.id}-${index}`} className="px-5 py-4 text-stone-700">{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const DemoNotice = ({ message }) => (
  <p role="status" className="mb-5 rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm leading-6 text-blue-800">{message}</p>
);

export const RequiredMark = () => <span aria-hidden="true" className="ml-1 text-red-600">*</span>;

export const FieldError = ({ message }) => message ? (
  <p role="alert" className="mt-1.5 text-xs font-medium text-red-600">{message}</p>
) : null;
