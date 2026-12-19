import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

const ConfirmationDialog = () => {
  const [request, setRequest] = useState(null);
  const [value, setValue] = useState('');

  useEffect(() => {
    const handleConfirm = (event) => {
      setRequest(event.detail);
      setValue(event.detail.defaultValue || '');
    };

    window.addEventListener('resto-pos-confirm', handleConfirm);
    return () => window.removeEventListener('resto-pos-confirm', handleConfirm);
  }, []);

  if (!request) return null;

  const close = (result) => {
    request.resolve(result);
    setRequest(null);
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-stone-950/60 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close(request.input ? null : false);
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl shadow-black/30"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
            <AlertTriangle size= {24} />
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => close(request.input ? null : false)}
            className="rounded-full p-2 text-stone-500 hover:bg-stone-100"
          >
            <X size={20} />
          </button>
        </div>

        <h2 id="confirmation-title" className="mt-5 text-xl font-semibold text-stone-900">
          {request.title || 'Please confirm'}
        </h2>
        <p className="mt-2 text-sm leading-6 text-stone-600">{request.message}</p>

        {request.input && (
          <label className="mt-5 block text-sm font-semibold text-stone-700">
            {request.inputLabel || 'Reason'}
            <input
              autoFocus
              value={value}
              placeholder={request.placeholder || ''}
              onChange={(event) => setValue(event.target.value)}
              className="mt-2 w-full rounded-xl border border-stone-300 px-4 py-3 font-normal outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
            />
          </label>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => close(request.input ? null : false)}
            className="rounded-xl border border-stone-300 px-5 py-2.5 text-sm font-semibold text-stone-700 hover:bg-stone-50"
          >
            {request.cancelLabel || 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => close(request.input ? value.trim() : true)}
            className="rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-700"
          >
            {request.confirmLabel || (request.input ? 'Submit' : 'Confirm')}
          </button>
        </div>
      </section>
    </div>
  );
};

export default ConfirmationDialog;
