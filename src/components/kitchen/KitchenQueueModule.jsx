
import { useCallback, useEffect, useState } from 'react';
import { Check, Flame, Printer, RefreshCw } from 'lucide-react';
import { SectionHeading, StatusBadge } from '../shared/AdminModulePrimitives';
import { usePos } from '../../store/PosStore';
import { errorMessage } from '../../services/api';
import { confirmAction } from '../../services/confirmation';
import {
  listKitchenTickets,
  reissueKitchenTicket,
  updateKitchenTicketStatus,
  updateKitchenTicketItemStatus,
} from '../../services/orderApi';

const STATUSES = ['Pending', 'Preparing', 'Ready', 'Picked Up', 'Served', 'Cancelled'];

const KitchenQueueModule = ({ user }) => {
  const { now } = usePos();

  const [tickets, setTickets] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canUpdate = ['owner', 'manager', 'kitchen'].includes(user?.role);
  const canReissue = ['owner', 'manager', 'waiter', 'kitchen'].includes(user?.role);

  const loadTickets = useCallback(async (silent = false, requestedPage = page) => {
    if (!silent) {
      setLoading(true);
    }

    try {
      const result = await listKitchenTickets({
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(from ? { from } : {}),
        ...(to ? { to } : {}),
        page: requestedPage,
        limit,
      });

      if (!Array.isArray(result.tickets)) {
        throw new Error('The KOT response did not include a ticket list.');
      }

      setTickets(result.tickets);
      setPage(result.page || requestedPage);
      setTotal(result.total || 0);
      setError('');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [statusFilter, page, limit, from, to]);

  // Initial loading + automatic refresh
  useEffect(() => {
    // IMPORTANT: First request must not be silent.
    // Otherwise loading remains true permanently.
    loadTickets(false);

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadTickets(true);
    }, 30000);
    const onRealtimeUpdate = () => loadTickets(true);
    window.addEventListener('pos:refresh', onRealtimeUpdate);
    const onFocus = () => { if (document.visibilityState === 'visible') loadTickets(true); };
    document.addEventListener('visibilitychange', onFocus);

    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pos:refresh', onRealtimeUpdate);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [loadTickets]);

  const updateStatus = async (ticket, status) => {
    setSavingId(ticket._id);
    setError('');
    setNotice('');

    try {
      await updateKitchenTicketStatus(ticket._id, { status });

      setNotice(`${ticket.ticketNumber} moved to ${status}.`);

      await loadTickets(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSavingId('');
    }
  };

  const updateItemStatus = async (ticket, item, status) => {
    setSavingId(ticket._id);
    setError('');
    try {
      await updateKitchenTicketItemStatus(ticket._id, item._id, { status });
      await loadTickets(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSavingId('');
    }
  };

  const printTicket = (ticket) => {
    const popup = window.open('', '_blank', 'width=380,height=600');

    if (!popup) {
      setError('Allow pop-ups to print the kitchen ticket.');
      return;
    }

    const lines = [
      `KOT ${ticket.ticketNumber}`,
      `Order ${ticket.orderNumber} · Revision ${ticket.revision}`,
      new Date(ticket.createdAt).toLocaleString(),
      '------------------------------',
      ...ticket.items.map(
        (item) =>
          `${item.quantity} x ${item.name}${item.note ? ` — ${item.note}` : ''}`
      ),
    ];

    const safeText = lines.join('\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;');

    popup.document.write(
      `<pre style="font:14px monospace;white-space:pre-wrap">${safeText}</pre>`
    );

    popup.document.close();
    popup.print();
  };

  const reissue = async (ticket) => {
    const confirmed = await confirmAction(`Reissue ${ticket.ticketNumber}?`, {
      title: 'Reissue KOT?',
      confirmLabel: 'Reissue and print',
    });

    if (!confirmed) return;

    setSavingId(ticket._id);
    setError('');
    setNotice('');

    try {
      const result = await reissueKitchenTicket(
        ticket._id,
        'Reissued from the Kitchen queue.'
      );

      setNotice(`${ticket.ticketNumber} reissued. The ticket history was updated.`);

      await loadTickets(true);

      if (result.ticket) {
        printTicket(result.ticket);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSavingId('');
    }
  };

  const ageInMinutes = (ticket) =>
    Math.max(0, Math.floor((now - new Date(ticket.createdAt).getTime()) / 60000));

  return (
    <section>
      <SectionHeading
        title="Kitchen queue"
        description="Confirmed orders only. Ticket status updates are synchronized with the order."
      />

      <div className="mb-5 inline-flex rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-800">
        Live KOTs · refreshes every 30 seconds
      </div>

      {notice && (
        <p
          role="status"
          className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
        >
          {notice}
        </p>
      )}

      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(event) => {
            setLoading(true);
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          className="rounded-lg border bg-white px-3 py-2 text-sm"
        >
          <option value="">All ticket statuses</option>
          {STATUSES.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
        <input type="date" aria-label="History from date" value={from} onChange={(event) => { setFrom(event.target.value); setPage(1); }} className="rounded-lg border px-3 py-2 text-sm" />
        <input type="date" aria-label="History to date" value={to} onChange={(event) => { setTo(event.target.value); setPage(1); }} className="rounded-lg border px-3 py-2 text-sm" />
        <select aria-label="Tickets per page" value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }} className="rounded-lg border bg-white px-3 py-2 text-sm">{[20, 50, 100].map((size) => <option key={size} value={size}>{size} per page</option>)}</select>

        <button
          type="button"
          onClick={() => loadTickets(false)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border bg-white px-3 py-2 text-xs font-semibold disabled:opacity-50"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh queue
        </button>
      </div>

      {loading ? (
        <p
          role="status"
          className="rounded-xl border bg-white p-8 text-center text-sm text-stone-500"
        >
          Loading kitchen tickets...
        </p>
      ) : tickets.length === 0 ? (
        <p className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-stone-500">
          No kitchen tickets match this status.
        </p>
      ) : (
        <div className="grid gap-5 lg:grid-cols-3">
          {(statusFilter || from || to ? ['Pending', 'Preparing', 'Ready', 'Picked Up', 'Served', 'Cancelled'] : ['Pending', 'Preparing', 'Ready']).map((status) => {
            const columnTickets = tickets.filter(
              (ticket) => ticket.status === status
            );

            return (
              <div key={status}>
                <h3 className="mb-3 flex items-center justify-between text-sm font-semibold uppercase text-stone-500">
                  {status === 'Pending'
                    ? 'Pending'
                    : status === 'Preparing'
                      ? 'Cooking'
                      : 'Ready'}

                  <span className="rounded-full bg-stone-200 px-2 py-0.5 text-xs">
                    {columnTickets.length}
                  </span>
                </h3>

                <div className="space-y-3">
                  {columnTickets.map((ticket) => {
                    const minutes = ageInMinutes(ticket);

                    const border =
                      status === 'Ready'
                        ? 'border-green-300'
                        : minutes >= 10
                          ? 'border-red-400 bg-red-50'
                          : minutes >= 5
                            ? 'border-amber-300 bg-amber-50'
                            : 'border-stone-200';

                    return (
                      <article
                        key={ticket._id}
                        className={`rounded-2xl border-2 bg-white p-4 ${border}`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-orange-700">
                              {ticket.ticketNumber} · {ticket.orderNumber}
                            </p>

                            <p className="mt-1 text-xs text-stone-500">
                              {minutes} min · Revision {ticket.revision}
                            </p>
                          </div>

                          <StatusBadge status={ticket.status} />
                        </div>

                        <ul className="mt-3 space-y-2 text-sm">
                          {ticket.items.map((item) => (
                            <li
                              key={item._id || `${item.menuItemId}-${item.name}`}
                              className="border-t border-stone-100 pt-2"
                            >
                              {(() => {
                                const itemStatus = item.status === 'Pending' && ticket.status !== 'Pending' ? ticket.status : (item.status || ticket.status);
                                return <>
                              <span className="font-semibold">
                                {item.quantity} ×{' '}
                              </span>
                              {item.name}
                              <span className="ml-2 rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">{itemStatus}</span>

                              {item.note && (
                                <span className="block pl-5 text-xs text-stone-500">
                                  Note: {item.note}
                                </span>
                              )}
                              {canUpdate && item._id && itemStatus === 'Pending' && (
                                <button type="button" disabled={savingId === ticket._id} onClick={() => updateItemStatus(ticket, item, 'Preparing')} className="ml-5 mt-1 rounded border px-2 py-1 text-[10px] font-semibold">Start item</button>
                              )}
                              {canUpdate && item._id && itemStatus === 'Preparing' && (
                                <button type="button" disabled={savingId === ticket._id} onClick={() => updateItemStatus(ticket, item, 'Ready')} className="ml-5 mt-1 rounded border border-green-200 bg-green-50 px-2 py-1 text-[10px] font-semibold text-green-800">Mark item ready</button>
                              )}
                                </>;
                              })()}
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 flex flex-wrap gap-2">
                          {canUpdate && status === 'Pending' && (
                            <button
                              type="button"
                              disabled={savingId === ticket._id}
                              onClick={() => updateStatus(ticket, 'Preparing')}
                              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-stone-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              <Flame size={14} />
                              Start cooking
                            </button>
                          )}

                          {canUpdate && status === 'Preparing' && (
                            <button
                              type="button"
                              disabled={savingId === ticket._id}
                              onClick={() => updateStatus(ticket, 'Ready')}
                              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              <Check size={14} />
                              Mark ready
                            </button>
                          )}

                          {canReissue && (
                            <button
                              type="button"
                              disabled={savingId === ticket._id}
                              onClick={() => reissue(ticket)}
                              className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50"
                            >
                              <Printer size={13} />
                              Reissue
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!loading && tickets.some((ticket) => ticket.status === 'Cancelled') && (
        <div className="mt-5 rounded-xl border border-stone-200 bg-white p-4">
          <h3 className="mb-3 font-semibold">Cancelled tickets</h3>

          {tickets
            .filter((ticket) => ticket.status === 'Cancelled')
            .map((ticket) => (
              <p
                key={ticket._id}
                className="border-t py-2 text-sm text-stone-600"
              >
                {ticket.ticketNumber} · {ticket.orderNumber} ·{' '}
                {ticket.items
                  .map((item) => `${item.quantity} × ${item.name}`)
                  .join(', ')}
              </p>
            ))}
        </div>
      )}

      {total > limit && (
        <div className="mt-4 flex items-center justify-between">
          <button
            type="button"
            disabled={page <= 1 || loading}
            onClick={() => {
              setLoading(true);
              setPage((current) => current - 1);
            }}
            className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40"
          >
            Previous
          </button>

          <span className="text-xs text-stone-500">
            Page {page} · {total} tickets
          </span>

          <button
            type="button"
            disabled={page * limit >= total || loading}
            onClick={() => {
              setLoading(true);
              setPage((current) => current + 1);
            }}
            className="rounded-lg border px-3 py-2 text-xs disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
};

export default KitchenQueueModule;
