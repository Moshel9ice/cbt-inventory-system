import { useEffect, useState } from 'react';
import api from './api';
import { Receipt } from 'lucide-react';

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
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
    fetchExpenses();
  }, []);

  return (
    <div>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A] flex items-center gap-2">
            <Receipt className="w-6 h-6 text-[#EF4444]" /> Expense Records
          </h1>
          <p className="text-slate-500 mt-1 text-sm">View all operational expenses recorded by cashiers.</p>
        </div>
      </div>

      <div className="pro-card overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-bold text-slate-500 uppercase tracking-wider">
              <th className="px-6 py-4">Date & Time</th>
              <th className="px-6 py-4">Expense Title</th>
              <th className="px-6 py-4">Recorded By</th>
              <th className="px-6 py-4 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {loading ? (
              <tr><td colSpan="4" className="px-6 py-8 text-center text-slate-500">Loading expenses...</td></tr>
            ) : expenses.length === 0 ? (
              <tr><td colSpan="4" className="px-6 py-8 text-center text-slate-500">No expenses recorded yet.</td></tr>
            ) : (
              expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 text-slate-500 text-sm">
                    {new Date(exp.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
                  </td>
                  <td className="px-6 py-4 font-bold text-[#0F172A]">{exp.title}</td>
                  <td className="px-6 py-4 text-slate-600">{exp.recorded_by_name}</td>
                  <td className="px-6 py-4 text-right font-bold text-[#EF4444] money">₦{Number(exp.amount).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
