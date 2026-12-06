import { useEffect, useState } from 'react';
import api from './api';
import { User as UserIcon, Plus, Receipt, X, ShieldAlert } from 'lucide-react';

export default function Cashier() {
  const [user, setUser] = useState({ name: '', role: '', staff_id: '', image: '' });
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Expense Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ title: '', amount: '', period: 'daily' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchExpenses = async () => {
    try {
      const res = await api.get('/expenses');
      setExpenses(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setUser({
      name: localStorage.getItem('name'),
      role: localStorage.getItem('role'),
      staff_id: localStorage.getItem('staff_id'),
      image: localStorage.getItem('image_data')
    });
    fetchExpenses();
  }, []);

  const handleAddExpense = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/expenses', {
        title: formData.title,
        amount: Number(formData.amount),
        period: formData.period
      });
      setIsModalOpen(false);
      setFormData({ title: '', amount: '', period: 'daily' });
      fetchExpenses();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to add expense');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#0F172A] tracking-tight">My Dashboard</h1>
          <p className="text-slate-500 mt-2 font-medium">Welcome back, {user.name}. Have a productive shift.</p>
        </div>
        
        {user.role === 'cashier' && (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-[#EF4444] hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-bold transition-colors shadow-sm flex items-center"
          >
            <Plus className="w-4 h-4 mr-2" /> Record Expense
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        
        {/* The Staff ID Card */}
        <div className="flex flex-col items-center">
          <div className="w-full max-w-sm animate-scale-in" style={{ perspective: '1000px' }}>
            
            <div className="bg-white rounded-3xl overflow-hidden flex flex-col relative border border-slate-200 
                            shadow-[0_20px_50px_rgba(0,0,0,0.1)] 
                            transition-all duration-500 ease-out 
                            hover:shadow-[0_30px_60px_rgba(37,99,235,0.25)] 
                            hover:-translate-y-2 hover:rotate-x-2 hover:rotate-y-2">
              
              {/* Header with EXTRA padding at the bottom (pb-20) */}
              <div className="bg-gradient-to-br from-[#0F172A] to-[#1E293B] pt-8 pb-20 text-center relative overflow-hidden">
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl"></div>
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl"></div>
                <h2 className="text-xl font-bold text-white tracking-widest uppercase relative z-10">CBT OTUKPO</h2>
                <p className="text-[10px] text-blue-400 font-bold tracking-widest mt-1 relative z-10">OFFICIAL STAFF ID</p>
              </div>

              {/* Profile Picture & Details */}
              <div className="px-6 pb-6 flex flex-col items-center border-b border-slate-100 relative">
                
                {/* Image pulled up (-mt-16), but now there is space below the text */}
                <div className="w-32 h-32 rounded-full border-[6px] border-white bg-slate-100 shadow-xl -mt-16 mb-4 overflow-hidden relative z-10 flex items-center justify-center">
                  {user.image ? (
                    <img src={user.image} alt={user.name} className="w-full h-full object-contain" />
                  ) : (
                    <UserIcon className="w-16 h-16 text-slate-300" />
                  )}
                </div>
                
                <h3 className="text-2xl font-extrabold text-[#0F172A] tracking-tight text-center">{user.name}</h3>
                
                <p className="text-sm font-bold text-[#2563EB] tracking-widest mt-2 bg-blue-50 px-4 py-1.5 rounded-full border border-blue-100 shadow-sm">
                  {user.staff_id || 'PENDING ID'}
                </p>
                
                <span className={`mt-3 inline-flex items-center px-5 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm ${
                  user.role === 'cashier' ? 'bg-gradient-to-r from-emerald-400 to-emerald-500 text-white' : 'bg-gradient-to-r from-blue-400 to-blue-500 text-white'
                }`}>
                  {user.role}
                </span>
              </div>
              
              {/* Barcode Footer */}
              <div className="bg-[#0F172A] p-5 flex flex-col items-center justify-center relative overflow-hidden">
                 <div className="flex space-x-[2px] mb-2">
                   {[...Array(25)].map((_, i) => (
                     <div key={i} className={`bg-white h-8 ${i % 3 === 0 ? 'w-1' : i % 2 === 0 ? 'w-0.5' : 'w-1.5'}`}></div>
                   ))}
                 </div>
                 <p className="text-[10px] text-slate-400 font-mono tracking-widest">{user.staff_id || '00000000'}</p>
              </div>

            </div>
          </div>
        </div>

        {/* Expenses List */}
        {user.role === 'cashier' && (
          <div className="flex flex-col">
            <h2 className="text-xl font-bold text-[#0F172A] mb-4 flex items-center">
              <Receipt className="w-5 h-5 mr-2 text-[#EF4444]" /> Recent Expenses
            </h2>
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex-1 max-h-[400px] overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-slate-500">Loading...</div>
              ) : expenses.length === 0 ? (
                <div className="p-8 text-center text-slate-500">No expenses recorded yet.</div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-bold text-slate-500 uppercase tracking-wider sticky top-0">
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]">
                    {expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-sm text-slate-500">
                          {new Date(exp.created_at).toLocaleString('en-NG', { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                        <td className="px-4 py-3 font-medium text-[#0F172A]">{exp.title}</td>
                        <td className="px-4 py-3 text-right font-bold text-[#EF4444] money">₦{Number(exp.amount).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Expense Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-[#E2E8F0]">
              <h2 className="text-lg font-bold text-[#0F172A]">Record New Expense</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleAddExpense} className="p-6 space-y-4">
              {error && <div className="bg-[#EF4444]/10 text-[#EF4444] p-3 rounded-md text-sm font-bold flex items-start"><ShieldAlert className="w-4 h-4 mr-2 mt-0.5 shrink-0" /> <span>{error}</span></div>}
              
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Expense Title</label>
                <input type="text" required value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#EF4444]" placeholder="e.g., Generator Fuel" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Amount (₦)</label>
                <input type="number" min="1" required value={formData.amount} onChange={(e) => setFormData({...formData, amount: e.target.value})} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#EF4444]" placeholder="0" />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Against Which Income Period?</label>
                <select value={formData.period} onChange={(e) => setFormData({...formData, period: e.target.value})} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#EF4444] bg-white">
                  <option value="daily">Daily Income (Today)</option>
                  <option value="weekly">Weekly Income (This Week)</option>
                  <option value="monthly">Monthly Income (This Month)</option>
                  <option value="yearly">Yearly Income (This Year)</option>
                </select>
                <p className="text-xs text-slate-500 mt-1">The system will verify if the center has made enough profit in this period to cover the expense.</p>
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F0] rounded-md hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 text-sm font-medium text-white bg-[#EF4444] rounded-md hover:bg-red-700 disabled:opacity-50">{submitting ? 'Recording...' : 'Record Expense'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
