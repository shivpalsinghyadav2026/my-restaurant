import { SectionHeading, SimpleTable, StatusBadge, SummaryTile } from '../shared/AdminModulePrimitives';
import { currency, usePos } from '../../store/PosStore';

const LedgerModule = () => {
  const { bills, credit, settleCredit } = usePos();
  const all = bills.filter((b) => b.mode === 'Credit');
  const overdue = (b) => b.dueDate && new Date(b.dueDate) < new Date();
  return (
    <section>
      <SectionHeading title="Due / credit ledger" description="Customer udhaar khata with settlement record." />
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <SummaryTile label="Total outstanding" value={currency(credit.reduce((a, b) => a + b.total, 0))} tone="amber" />
        <SummaryTile label="Customers with dues" value={new Set(credit.map((b) => b.customer)).size} tone="blue" />
      </div>
      <SimpleTable columns={['Customer', 'Bill', 'Amount', 'Due date', 'Status', 'Action']}
        rows={all.map((b) => ({ id: b.id, cells: [<b key="c">{b.customer}</b>, b.id, currency(b.total), b.dueDate || '—',
          <StatusBadge key="s" status={b.paid ? 'Paid' : 'Due'} />,
          b.paid ? <span key="a" className="text-xs text-stone-500">Settled via {b.settledMode}</span>
            : <span key="a" className="flex gap-2 text-xs font-semibold">
              {overdue(b) && <b className="text-red-600">Reminder: overdue</b>}
              {['Cash', 'UPI', 'Card'].map((m) => <button key={m} type="button" onClick={() => settleCredit(b.id, m)} className="rounded-lg border px-2 py-1">Receive {m}</button>)}
            </span>] }))} />
    </section>
  );
};
export default LedgerModule;
