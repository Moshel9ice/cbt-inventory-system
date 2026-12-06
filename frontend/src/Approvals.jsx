import { useEffect, useState } from 'react';
import api from './api';
import { CheckCircle, XCircle } from 'lucide-react';

export default function Approvals() {
  const [pending, setPending] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(null);

  const fetchPending = async () => {
    try {
      const res = await api.get('/pending-changes');
      setPending(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async (id) => {
    setProcessing(id);
    try {
      await api.post(`/pending-changes/${id}/approve`);
      fetchPending();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to approve');
    } finally {
      setProcessing(null);
    }
  };

  const handleReject = async (id) => {
    setProcessing(id);
    try {
      await api.post(`/pending-changes/${id}/reject`);
      fetchPending();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reject');
    } finally {
      setProcessing(null);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Manager Approvals</h1>
          <p className="text-slate-500 mt-1 text-sm">Review and approve service changes proposed by Managers.</p>
        </div>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading approvals...</div>
      ) : pending.length === 0 ? (
        <div className="pro-card p-12 flex flex-col items-center justify-center text-center">
          <CheckCircle className="w-12 h-12 text-[#10B981] mb-4" />
          <h3 className="text-lg font-bold text-[#0F172A]">All caught up!</h3>
          <p className="text-slate-500">There are no pending changes to approve.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {pending.map((change) => (
            <div key={change.id} className="pro-card p-6 border-l-4 border-l-[#F59E0B] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center mb-2">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wide mr-3
                    ${change.change_type === 'edit' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' : 'bg-[#4F46E5]/10 text-[#4F46E5]'}`}>
                    {change.change_type}
                  </span>
                  <h3 className="text-lg font-bold text-[#0F172A]">
                    {change.service_name || 'New Service Proposal'}
                  </h3>
                </div>
                <p className="text-sm text-slate-500 mb-2">
                  Proposed by <span className="font-semibold">{change.proposed_by_name}</span> on {new Date(change.created_at).toLocaleDateString()}
                </p>
                <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3 text-sm flex flex-wrap gap-6">
                  <div>
                    <span className="text-slate-500 mr-2">Name:</span>
                    <span className="font-semibold text-[#0F172A]">{change.new_data.name || '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 mr-2">Official Fee:</span>
                    <span className="font-semibold text-[#0F172A]">₦{Number(change.new_data.official_fee || 0).toLocaleString()}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 mr-2">Center Fee:</span>
                    <span className="font-semibold text-[#0F172A]">₦{Number(change.new_data.center_fee || 0).toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <div className="flex space-x-3 shrink-0">
                <button 
                  onClick={() => handleReject(change.id)}
                  disabled={processing === change.id}
                  className="flex items-center px-4 py-2 text-sm font-bold text-[#EF4444] bg-[#EF4444]/10 rounded-md hover:bg-[#EF4444]/20 transition-colors disabled:opacity-50"
                >
                  <XCircle className="w-4 h-4 mr-2" /> Reject
                </button>
                <button 
                  onClick={() => handleApprove(change.id)}
                  disabled={processing === change.id}
                  className="flex items-center px-4 py-2 text-sm font-bold text-white bg-[#10B981] rounded-md hover:bg-emerald-600 transition-colors shadow-sm disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  {processing === change.id ? 'Approving...' : 'Approve'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
