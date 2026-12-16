import { useState } from 'react';
import { Download } from 'lucide-react';
import { DemoNotice, SectionHeading, SummaryTile } from '../shared/AdminModulePrimitives';

const bars = [
  { day: 'Mon', height: '45%', amount: 'NPR 28k' },
  { day: 'Tue', height: '62%', amount: 'NPR 36k' },
  { day: 'Wed', height: '52%', amount: 'NPR 31k' },
  { day: 'Thu', height: '78%', amount: 'NPR 44k' },
  { day: 'Fri', height: '68%', amount: 'NPR 39k' },
  { day: 'Sat', height: '92%', amount: 'NPR 52k' },
  { day: 'Sun', height: '58%', amount: 'NPR 34k' },
];

const ReportsModule = () => {
  const [notice, setNotice] = useState('');
  const exportReport = () => {
    const csv = [
      ['Day', 'Sales (NPR)'],
      ...bars.map((bar) => [bar.day, bar.amount.replace('NPR ', '').replace('k', '000')]),
    ].map((row) => row.join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'koppee-weekly-sales.csv';
    link.click();
    URL.revokeObjectURL(url);
    setNotice('Weekly sales report downloaded as CSV.');
  };

  return (
    <section>
      <SectionHeading
        title="Advanced reporting"
        description="Sample weekly sales summary for the New Delhi outlet."
        action={
          <button
            type="button"
            onClick={exportReport}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 hover:border-orange-300"
          >
            <Download size={16} /> Export CSV
          </button>
        }
      />
      {notice && <DemoNotice message={notice} />}
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryTile label="Gross sales" value="NPR 2,64,000" tone="green" />
        <SummaryTile label="Orders served" value="842" tone="blue" />
        <SummaryTile label="Average bill" value="NPR 314" tone="orange" />
      </div>
      <div className="mt-6 rounded-2xl border border-stone-200 bg-white p-5 sm:p-7">
        <div className="mb-7">
          <h3 className="font-semibold text-stone-900">Sales this week</h3>
          <p className="mt-1 text-xs text-stone-500">Illustrative demo data · NPR</p>
        </div>
        <div className="flex h-56 items-end justify-between gap-2 border-b border-stone-200 pb-2 sm:gap-5">
          {bars.map((bar) => (
            <div key={bar.day} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
              <span className="hidden text-[11px] text-stone-500 sm:block">{bar.amount}</span>
              <div className="w-full max-w-12 rounded-t-lg bg-orange-500/90" style={{ height: bar.height }} />
              <span className="text-xs text-stone-500">{bar.day}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default ReportsModule;
