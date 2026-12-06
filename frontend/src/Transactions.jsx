import { useEffect, useState } from 'react';
import api from './api';
import { Plus, X, ShieldAlert, CheckCircle, Clock, Search, User, Phone, Trash } from 'lucide-react';

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState('');
  
  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [candidateData, setCandidateData] = useState({ name: '', phone: '' });
  const [selectedItems, setSelectedItems] = useState([]);
  
  const [currentItem, setCurrentItem] = useState({ 
    service_id: '', custom_service_name: '', custom_official_fee: '', custom_center_fee: '' 
  });
  
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [generatedIds, setGeneratedIds] = useState(null);

  // Staff Verification State
  const [searchId, setSearchId] = useState('');
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyData, setVerifyData] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [completing, setCompleting] = useState(false);

  const fetchData = async () => {
    try {
      const [transRes, servRes] = await Promise.all([ api.get('/transactions'), api.get('/services') ]);
      setTransactions(transRes.data);
      setServices(servRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setRole(localStorage.getItem('role'));
    fetchData();
  }, []);

  const handlePhoneChange = (e) => {
    const val = e.target.value.replace(/\D/g, '');
    if (val.length <= 11) {
      setCandidateData({ ...candidateData, phone: val });
    }
  };

  const handleNameChange = (e) => {
    const val = e.target.value.replace(/[^a-zA-Z\s\-]/g, '');
    setCandidateData({ ...candidateData, name: val });
  };

  const handleAddItem = () => {
    if (!currentItem.service_id) return;
    if (currentItem.service_id === 'custom') {
      if (!currentItem.custom_service_name.trim()) return;
      
      // REVERTED: Allow any amount as long as it's greater than 0
      const total = Number(currentItem.custom_official_fee || 0) + Number(currentItem.custom_center_fee || 0);
      if (total <= 0) {
        alert('Total amount for custom service must be greater than zero.');
        return;
      }
    }
    
    setSelectedItems([...selectedItems, currentItem]);
    setCurrentItem({ service_id: '', custom_service_name: '', custom_official_fee: '', custom_center_fee: '' });
  };

  const removeItem = (index) => {
    setSelectedItems(selectedItems.filter((_, i) => i !== index));
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (candidateData.phone.length !== 11) {
      setError('Phone number must be exactly 11 digits.');
      return;
    }
    if (selectedItems.length === 0) {
      setError('Please add at least one service.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        candidate_name: candidateData.name,
        candidate_phone: candidateData.phone,
        items: selectedItems.map(item => {
          if (item.service_id === 'custom') {
            return {
              custom_service_name: item.custom_service_name,
              custom_official_fee: Number(item.custom_official_fee || 0),
              custom_center_fee: Number(item.custom_center_fee || 0)
            };
          }
          return { service_id: Number(item.service_id) };
        })
      };

      const res = await api.post('/transactions', payload);
      setGeneratedIds(res.data.transactions);
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifySearch = async (e) => {
    e.preventDefault();
    if (!searchId) return;
    setVerifyError('');
    setVerifyData(null);
    try {
      const res = await api.get(`/transactions/${searchId.toUpperCase()}`);
      setVerifyData(res.data);
      setVerifyModalOpen(true);
    } catch (err) {
      setVerifyError(err.response?.data?.error || 'Transaction not found.');
    }
  };

  const handleComplete = async () => {
    if (completing) return; 
    
    setCompleting(true);
    setVerifyError('');
    
    try {
      await api.patch(`/transactions/${verifyData.id}/complete`);
      setVerifyModalOpen(false);
      setSearchId('');
      fetchData();
    } catch (err) {
      if (err.response?.status === 409) {
        setVerifyError('This transaction was just completed by another staff member. Refreshing list...');
        setTimeout(() => {
          setVerifyModalOpen(false);
          setSearchId('');
          fetchData();
        }, 2000);
      } else {
        setVerifyError(err.response?.data?.error || 'Failed to complete. Please try again.');
      }
    } finally {
      setCompleting(false);
    }
  };

  const closeCreateModal = () => {
    setIsModalOpen(false);
    setGeneratedIds(null);
    setCandidateData({ name: '', phone: '' });
    setSelectedItems([]);
    setCurrentItem({ service_id: '', custom_service_name: '', custom_official_fee: '', custom_center_fee: '' });
    setError('');
  };

  const cartTotal = selectedItems.reduce((sum, item) => {
    if (item.service_id === 'custom') {
      return sum + Number(item.custom_official_fee || 0) + Number(item.custom_center_fee || 0);
    }
    const srv = services.find(s => s.id === Number(item.service_id));
    return sum + (srv ? Number(srv.total_fee) : 0);
  }, 0);

  const customTotal = Number(currentItem.custom_official_fee || 0) + Number(currentItem.custom_center_fee || 0);
  const customCenterPct = customTotal > 0 ? Math.round((Number(currentItem.custom_center_fee) / customTotal) * 100) : 0;

  return (
    <div>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            {role === 'staff' ? 'My Attended Candidates' : 'Transactions'}
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            {role === 'staff' ? 'View only candidates you have processed and verified.' : 'Generate candidate IDs and process payments.'}
          </p>
        </div>
        
        {(role === 'cashier' || role === 'manager' || role === 'director') && (
          <button onClick={() => setIsModalOpen(true)} className="bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors shadow-sm flex items-center">
            <Plus className="w-4 h-4 mr-2" /> New Transaction
          </button>
        )}
      </div>

      {(role === 'staff' || role === 'manager' || role === 'director') && (
        <div className="pro-card p-4 mb-6 bg-[#4F46E5]/5 border-[#4F46E5]/20">
          <form onSubmit={handleVerifySearch} className="flex items-center space-x-4">
            <div className="flex-1 relative">
              <Search className="w-5 h-5 text-slate-400 absolute left-3 top-2.5" />
              <input type="text" placeholder="Enter Candidate ID to verify (e.g., CBT-20261022-001)" value={searchId} onChange={(e) => setSearchId(e.target.value)} className="w-full pl-10 pr-4 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#4F46E5]" />
            </div>
            <button type="submit" className="bg-[#4F46E5] hover:bg-indigo-700 text-white px-6 py-2 rounded-md text-sm font-medium transition-colors shadow-sm">Verify ID</button>
          </form>
          {verifyError && <p className="text-[#EF4444] text-sm mt-2 font-medium">{verifyError}</p>}
        </div>
      )}

      <div className="pro-card overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-bold text-slate-500 uppercase tracking-wider">
              <th className="px-6 py-4">Candidate Info</th>
              <th className="px-6 py-4">Candidate ID</th>
              <th className="px-6 py-4">Service</th>
              <th className="px-6 py-4">Amount</th>
              <th className="px-6 py-4">Date & Time</th>
              <th className="px-6 py-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {loading ? (
              <tr><td colSpan="6" className="px-6 py-8 text-center text-slate-500">Loading...</td></tr>
            ) : transactions.length === 0 ? (
              <tr><td colSpan="6" className="px-6 py-8 text-center text-slate-500">
                {role === 'staff' ? 'You have not attended to any candidates yet.' : 'No transactions found.'}
              </td></tr>
            ) : (
              transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-bold text-[#0F172A]">{tx.candidate_name}</p>
                    <p className="text-xs text-slate-500">{tx.candidate_phone}</p>
                  </td>
                  <td className="px-6 py-4 font-mono font-bold text-[#2563EB]">{tx.candidate_id}</td>
                  <td className="px-6 py-4 font-medium text-[#0F172A]">{tx.service_name || tx.custom_service_name}</td>
                  <td className="px-6 py-4 font-semibold text-slate-700 money">₦{Number(tx.total_amount).toLocaleString()}</td>
                  <td className="px-6 py-4 text-slate-500 text-sm">
                    {new Date(tx.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${tx.status === 'COMPLETED' ? 'bg-[#10B981]/10 text-[#10B981]' : tx.status === 'PAID' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' : 'bg-slate-100 text-slate-600'}`}>
                      {tx.status === 'PAID' && <Clock className="w-3 h-3 mr-1" />}
                      {tx.status === 'COMPLETED' && <CheckCircle className="w-3 h-3 mr-1" />}
                      {tx.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-[#E2E8F0]">
              <h2 className="text-lg font-bold text-[#0F172A]">{generatedIds ? 'Transaction Successful' : 'New Transaction'}</h2>
              <button onClick={closeCreateModal} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            
            {generatedIds ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-[#10B981]/10 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle className="w-8 h-8 text-[#10B981]" /></div>
                <h3 className="text-slate-500 font-medium mb-4">Generated Candidate IDs</h3>
                <div className="space-y-3 mb-6">
                  {generatedIds.map((tx, idx) => (
                    <div key={idx} className="bg-slate-50 border border-[#E2E8F0] p-3 rounded-lg flex justify-between items-center">
                      <span className="font-semibold text-slate-700">{tx.service_name}</span>
                      <span className="text-xl font-mono font-bold text-[#0F172A] bg-slate-200 px-3 py-1 rounded tracking-widest">{tx.candidate_id}</span>
                    </div>
                  ))}
                </div>
                <button onClick={closeCreateModal} className="w-full bg-[#2563EB] text-white py-2 rounded-md font-medium">Done</button>
              </div>
            ) : (
              <form onSubmit={handleCreateSubmit} className="p-6">
                {error && <div className="bg-[#EF4444]/10 text-[#EF4444] p-3 rounded-md text-sm font-medium flex items-center mb-4"><ShieldAlert className="w-4 h-4 mr-2" /> {error}</div>}

                <div className="grid grid-cols-2 gap-4 mb-6">
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Candidate Name</label>
                    <div className="relative">
                      <User className="w-5 h-5 text-slate-400 absolute left-3 top-2" />
                      <input type="text" required value={candidateData.name} onChange={handleNameChange} className="w-full pl-10 pr-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]" placeholder="e.g., John Doe" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-slate-700 mb-1">Phone Number (11 Digits)</label>
                    <div className="relative">
                      <Phone className="w-5 h-5 text-slate-400 absolute left-3 top-2" />
                      <input type="tel" required value={candidateData.phone} onChange={handlePhoneChange} className="w-full pl-10 pr-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]" placeholder="08012345678" />
                    </div>
                  </div>
                </div>

                <div className="bg-slate-50 border border-[#E2E8F0] rounded-lg p-4 mb-4">
                  <label className="block text-sm font-bold text-slate-700 mb-2">Add a Service</label>
                  <div className="flex gap-2">
                    <select value={currentItem.service_id} onChange={(e) => setCurrentItem({...currentItem, service_id: e.target.value})} className="flex-1 px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB] bg-white">
                      <option value="">-- Select Service --</option>
                      {services.map(s => <option key={s.id} value={s.id}>{s.name} (₦{Number(s.total_fee).toLocaleString()})</option>)}
                      <option value="custom">Other / Custom</option>
                    </select>
                    <button type="button" onClick={handleAddItem} className="bg-[#10B981] hover:bg-emerald-600 text-white px-4 py-2 rounded-md font-medium">Add</button>
                  </div>

                  {currentItem.service_id === 'custom' && (
                    <div className="bg-white border border-[#E2E8F0] rounded-md p-3 mt-2">
                      <input type="text" placeholder="Service Name (e.g., Photocopy)" value={currentItem.custom_service_name} onChange={(e) => setCurrentItem({...currentItem, custom_service_name: e.target.value})} className="w-full px-3 py-2 border rounded-md text-sm mb-2" required />
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Official Fee (₦)</label>
                          <input type="number" min="0" placeholder="0" value={currentItem.custom_official_fee} onChange={(e) => setCurrentItem({...currentItem, custom_official_fee: e.target.value})} className="w-full px-3 py-2 border rounded-md text-sm" required />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500 uppercase">Center Fee (₦)</label>
                          <input type="number" min="0" placeholder="0" value={currentItem.custom_center_fee} onChange={(e) => setCurrentItem({...currentItem, custom_center_fee: e.target.value})} className="w-full px-3 py-2 border rounded-md text-sm" required />
                        </div>
                      </div>
                      {customTotal > 0 && (
                        <div className={`text-xs mt-2 font-semibold text-[#10B981]`}>
                          Center gets {customCenterPct}% of total.
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="mb-6">
                  <h4 className="text-sm font-bold text-slate-700 mb-2">Selected Services ({selectedItems.length})</h4>
                  {selectedItems.length === 0 ? (
                    <p className="text-sm text-slate-500 italic p-4 text-center border-2 border-dashed rounded-lg">No services added yet. Use the builder above.</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedItems.map((item, idx) => {
                        const srv = services.find(s => s.id === Number(item.service_id));
                        const name = item.service_id === 'custom' ? item.custom_service_name : srv?.name;
                        const price = item.service_id === 'custom' ? Number(item.custom_official_fee||0) + Number(item.custom_center_fee||0) : srv?.total_fee;
                        return (
                          <div key={idx} className="flex justify-between items-center bg-white border border-[#E2E8F0] p-3 rounded-md shadow-sm">
                            <span className="font-medium text-slate-700">{name}</span>
                            <div className="flex items-center gap-4">
                              <span className="font-bold text-[#2563EB]">₦{Number(price).toLocaleString()}</span>
                              <button type="button" onClick={() => removeItem(idx)} className="text-slate-400 hover:text-red-500"><Trash className="w-4 h-4" /></button>
                            </div>
                          </div>
                        );
                      })}
                      <div className="flex justify-between items-center pt-2 border-t border-[#E2E8F0] mt-2">
                        <span className="font-bold text-slate-900">Total to Collect</span>
                        <span className="text-2xl font-bold text-[#2563EB]">₦{cartTotal.toLocaleString()}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-end space-x-3">
                  <button type="button" onClick={closeCreateModal} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F0] rounded-md hover:bg-slate-50">Cancel</button>
                  <button type="submit" disabled={submitting || selectedItems.length === 0} className="px-6 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-blue-700 disabled:opacity-50">
                    {submitting ? 'Processing...' : 'Confirm Payment'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {verifyModalOpen && verifyData && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-[#E2E8F0]">
              <h2 className="text-lg font-bold text-[#0F172A]">Verify Candidate</h2>
              <button onClick={() => setVerifyModalOpen(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            
            <div className="p-6">
              <div className="flex justify-center mb-6">
                {verifyData.status === 'COMPLETED' ? (
                  <div className="w-16 h-16 bg-[#10B981]/10 rounded-full flex items-center justify-center"><CheckCircle className="w-8 h-8 text-[#10B981]" /></div>
                ) : (
                  <div className="w-16 h-16 bg-[#F59E0B]/10 rounded-full flex items-center justify-center"><Clock className="w-8 h-8 text-[#F59E0B]" /></div>
                )}
              </div>

              <div className="text-center mb-6">
                <h3 className="text-2xl font-mono font-bold text-[#0F172A] tracking-widest">{verifyData.candidate_id}</h3>
                <p className="text-lg font-semibold text-[#2563EB] mt-1">{verifyData.candidate_name}</p>
                <p className="text-slate-500 font-medium">{verifyData.service_name || verifyData.custom_service_name}</p>
              </div>

              {verifyError && (
                <div className="bg-[#F59E0B]/10 text-[#F59E0B] p-3 rounded-md text-sm font-bold text-center border border-[#F59E0B]/20 mb-4">
                  {verifyError}
                </div>
              )}

              <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 space-y-3 mb-6 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Phone</span><span className="font-semibold text-[#0F172A]">{verifyData.candidate_phone}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Status</span><span className={`font-bold ${verifyData.status === 'COMPLETED' ? 'text-[#10B981]' : 'text-[#F59E0B]'}`}>{verifyData.status}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Amount</span><span className="font-bold text-[#0F172A] money">₦{Number(verifyData.total_amount).toLocaleString()}</span></div>
                
                {verifyData.status === 'COMPLETED' && verifyData.staff_name && (
                  <div className="flex justify-between border-t border-[#E2E8F0] pt-2 mt-2">
                    <span className="text-slate-500 font-semibold">Attended By</span>
                    <span className="font-bold text-[#2563EB]">
                      {verifyData.staff_name} <span className="text-xs text-slate-500 font-normal">({verifyData.staff_staff_id})</span>
                    </span>
                  </div>
                )}
              </div>

              {verifyData.status === 'PAID' ? (
                <button onClick={handleComplete} disabled={completing} className="w-full bg-[#10B981] hover:bg-emerald-600 text-white py-3 rounded-md font-bold text-sm transition-colors shadow-sm disabled:opacity-50">
                  {completing ? 'Completing...' : 'Mark Service as Completed'}
                </button>
              ) : (
                <div className="text-center text-sm font-medium text-[#10B981] bg-[#10B981]/10 py-3 rounded-md">This service has already been completed.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
