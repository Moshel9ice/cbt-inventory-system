import { useEffect, useState } from 'react';
import api from './api';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Activity, Wallet, Receipt, TrendingUp } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Director() {
  const [data, setData] = useState(null);
  const [recentTransactions, setRecentTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('monthly');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAllData = async () => {
      setLoading(true);
      try {
        const [summaryRes, transRes] = await Promise.all([
          api.get(`/dashboard/summary?period=${period}`),
          api.get('/transactions')
        ]);
        setData(summaryRes.data);
        setRecentTransactions(transRes.data.slice(0, 5));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchAllData();
  }, [period]);

  if (loading) return <div className="p-12 text-slate-500 font-medium">Loading dashboard data...</div>;
  if (!data) return <div className="p-12 text-[#EF4444] font-medium">Failed to load data.</div>;

  const chartData = data.grouped.map(item => ({
    date: new Date(item.bucket).toLocaleDateString('en-NG', { 
      month: 'short', 
      day: 'numeric',
      year: period === 'yearly' ? 'numeric' : undefined
    }),
    revenue: Number(item.total_revenue)
  }));

  return (
    <div>
      {/* Header & Filter Tabs */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Financial Overview</h1>
          <p className="text-slate-500 mt-1 text-sm">Comprehensive summary of all center activities.</p>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
          {['daily', 'weekly', 'monthly', 'yearly'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 text-sm font-bold capitalize rounded-md transition-all ${
                period === p 
                  ? 'bg-white text-[#2563EB] shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="pro-card p-6 border-l-4 border-l-[#2563EB]">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Total Revenue</p>
            <Wallet className="w-5 h-5 text-[#2563EB]" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-[#0F172A] money">₦{Number(data.overall.total_revenue).toLocaleString()}</h2>
            <p className="text-sm text-slate-500 font-semibold mt-2">For the selected {period} period</p>
          </div>
        </div>

        <div className="pro-card p-6 border-l-4 border-l-[#10B981]">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Center Revenue</p>
            <Activity className="w-5 h-5 text-[#10B981]" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-[#0F172A] money">₦{Number(data.overall.total_center_fee).toLocaleString()}</h2>
            <p className="text-sm text-slate-500 font-semibold mt-2">Excludes JAMB/School fees</p>
          </div>
        </div>

        <div className="pro-card p-6 border-l-4 border-l-[#EF4444]">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold text-slate-500 uppercase tracking-wide">Total Expenses</p>
            <Receipt className="w-5 h-5 text-[#EF4444]" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-[#0F172A] money">₦{Number(data.overall.total_expenses).toLocaleString()}</h2>
            <p className="text-sm text-slate-500 font-semibold mt-2">Operational costs</p>
          </div>
        </div>

        <div className="pro-card p-6 border-l-4 border-l-[#8B5CF6] bg-gradient-to-br from-white to-purple-50">
          <div className="flex justify-between items-start mb-4">
            <p className="text-sm font-semibold text-[#8B5CF6] uppercase tracking-wide">Net Profit</p>
            <TrendingUp className="w-5 h-5 text-[#8B5CF6]" />
          </div>
          <div>
            <h2 className={`text-3xl font-bold money ${data.overall.net_profit >= 0 ? 'text-[#8B5CF6]' : 'text-[#EF4444]'}`}>₦{Number(data.overall.net_profit).toLocaleString()}</h2>
            <p className="text-sm text-slate-500 font-semibold mt-2">Center Revenue - Expenses</p>
          </div>
        </div>
      </div>

      {/* Chart Section */}
      <div className="pro-card p-6 mb-8">
        <div className="flex justify-between items-center mb-6 border-b border-[#E2E8F0] pb-4">
          <h2 className="text-lg font-bold text-[#0F172A] capitalize">{period} Revenue Performance</h2>
        </div>
        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563EB" stopOpacity={0.15}/>
                  <stop offset="95%" stopColor="#2563EB" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12, fontWeight: 500 }} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12, fontWeight: 500 }} tickFormatter={(val) => `₦${val}`} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#FFFFFF', borderRadius: '8px', border: '1px solid #E2E8F0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                itemStyle={{ color: '#0F172A', fontWeight: 'bold' }}
                formatter={(value) => [`₦${value.toLocaleString()}`, 'Revenue']}
              />
              <Area type="monotone" dataKey="revenue" stroke="#2563EB" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Top Performing Services */}
        <div className="pro-card p-6">
          <h2 className="text-lg font-bold text-[#0F172A] mb-4">Top Services ({period})</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-4 py-3">Service Name</th>
                  <th className="px-4 py-3 text-center">Txs</th>
                  <th className="px-4 py-3 text-right">Center Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {data.by_service.length === 0 ? (
                  <tr><td colSpan="3" className="text-center py-6 text-slate-500">No transactions found.</td></tr>
                ) : (
                  data.by_service.map((svc, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-[#0F172A]">{svc.service_name}</td>
                      <td className="px-4 py-3 text-center text-slate-600 font-semibold">{svc.transaction_count}</td>
                      <td className="px-4 py-3 text-right font-bold text-[#10B981] money">₦{Number(svc.total_center_fee).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Live Recent Transactions Feed */}
        <div className="pro-card p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-[#0F172A]">Recent Activity</h2>
            <button onClick={() => navigate('/transactions')} className="text-sm font-bold text-[#2563EB] hover:text-blue-800">
              View All →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {recentTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 text-sm text-slate-600 whitespace-nowrap">
                      {new Date(tx.created_at).toLocaleString('en-NG', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="px-4 py-3 text-sm font-medium text-[#0F172A]">{tx.candidate_name}</td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-slate-700 money">₦{Number(tx.total_amount).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

    </div>
  );
}
