import { useState } from 'react';
import { Cloud, Printer, Save, Store } from 'lucide-react';
import { DemoNotice, FieldError, RequiredMark, SectionHeading } from '../shared/AdminModulePrimitives';

const SettingsModule = () => {
  const [savedSettings] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('koppee-settings')) || {};
    } catch {
      return {};
    }
  });
  const [details, setDetails] = useState(savedSettings.details || {
    name: 'Koppee Restaurant',
    address: 'New Delhi',
    phone: '+91 98765 43210',
    gst: '05',
  });
  const [printer, setPrinter] = useState(savedSettings.printer || 'Thermal 80mm');
  const [cloudSync, setCloudSync] = useState(savedSettings.cloudSync ?? true);
  const [banner, setBanner] = useState(() => localStorage.getItem('koppee-banner') || '');
  const [notice, setNotice] = useState('');

  const uploadBanner = (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > 1024 * 1024) {
      setError('Choose an image smaller than 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        localStorage.setItem('koppee-banner', reader.result);
        setBanner(reader.result);
        setError('');
        setNotice('Banner updated on the home page.');
      } catch {
        setError('Browser storage is full. Use a smaller image.');
      }
    };
    reader.readAsDataURL(file);
  };
  const [error, setError] = useState('');

  const save = () => {
    if (!details.name.trim() || !details.address.trim() || !details.phone.trim() || !details.gst.trim()) {
      setError('Please complete all required restaurant settings.');
      return;
    }
    localStorage.setItem('koppee-settings', JSON.stringify({ details, printer, cloudSync }));
    setError('');
    setNotice('Settings saved in this demo workspace.');
  };

  return (
    <section>
      <SectionHeading title="Settings" description="Restaurant details, tax, printer and cloud sync preferences." />
      {notice && <DemoNotice message={notice} />}
      <div className="mb-5 rounded-2xl border border-stone-200 bg-white p-5">
        <h3 className="font-semibold text-stone-900">Home page banner</h3>
        <input type="file" accept="image/*" onChange={uploadBanner} className="mt-3 block w-full text-sm" />
        {banner && (
          <>
            <img src={banner} alt="Current banner" className="mt-3 max-h-48 w-full rounded-xl object-cover" />
            <button type="button" className="mt-2 text-sm font-semibold text-red-700" onClick={() => { localStorage.removeItem('koppee-banner'); setBanner(''); }}>Remove banner</button>
          </>
        )}
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <h3 className="flex items-center gap-2 font-semibold text-stone-900"><Store size={18} /> Restaurant details</h3>
          <div className="mt-4 space-y-3">
            {[
              ['name', 'Restaurant name', 'text'],
              ['address', 'Address', 'text'],
              ['phone', 'Phone', 'tel'],
              ['gst', 'GST / Tax rate (%)', 'number'],
            ].map(([key, label, type]) => (
              <label key={key} className="block text-xs font-semibold text-stone-500">
                {label}<RequiredMark />
                <input
                  required
                  type={type}
                  value={details[key]}
                  onChange={(event) => setDetails((current) => ({ ...current, [key]: event.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm text-stone-800"
                />
              </label>
            ))}
          </div>
          <FieldError message={error} />
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <h3 className="flex items-center gap-2 font-semibold text-stone-900"><Printer size={18} /> Printer setup</h3>
            <label className="mt-4 block text-xs font-semibold text-stone-500">
              KOT / Bill printer
              <select value={printer} onChange={(event) => setPrinter(event.target.value)} className="mt-1.5 w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm text-stone-800">
                <option>Thermal 80mm</option>
                <option>Thermal 58mm</option>
                <option>System printer</option>
              </select>
            </label>
          </div>
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <h3 className="flex items-center gap-2 font-semibold text-stone-900"><Cloud size={18} /> Cloud sync</h3>
            <label className="mt-4 flex cursor-pointer items-center justify-between gap-4 text-sm text-stone-700">
              Enable automatic cloud sync
              <input type="checkbox" checked={cloudSync} onChange={(event) => setCloudSync(event.target.checked)} className="h-5 w-5 accent-orange-600" />
            </label>
          </div>
        </div>
      </div>
      <button type="button" onClick={save} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-semibold text-white">
        <Save size={16} /> Save settings
      </button>
    </section>
  );
};

export default SettingsModule;
