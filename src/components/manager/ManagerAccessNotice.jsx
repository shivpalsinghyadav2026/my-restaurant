import { LockKeyhole } from 'lucide-react';

const ManagerAccessNotice = () => (
  <div className="mb-6 flex gap-3 rounded-2xl border border-blue-100 bg-blue-50 p-4 text-sm leading-6 text-blue-800">
    <LockKeyhole size={19} className="mt-0.5 shrink-0" />
    <p>Your workspace is limited to modules allowed by the Owner. Ask the Owner if you need additional access.</p>
  </div>
);

export default ManagerAccessNotice;
