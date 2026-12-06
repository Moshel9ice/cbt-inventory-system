import { useEffect, useState } from 'react';
import api from './api';
import { resizeImage } from './imageResizer';
import { UserPlus, User as UserIcon, X, ShieldAlert, Trash2, Upload, Eye, TrendingUp } from 'lucide-react';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [staffPerformance, setStaffPerformance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentRole, setCurrentRole] = useState('');
  const [currentUserId, setCurrentUserId] = useState(null);
  const [period, setPeriod] = useState('monthly');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [viewUser, setViewUser] = useState(null); 
  
  const [formData, setFormData] = useState({ name: '', email: '', password: '', role: 'cashier', phone: '', address: '', image_data: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchData = async () => {
    try {
      const [usersRes, perfRes] = await Promise.all([
        api.get('/users'),
        api.get(`/dashboard/staff-performance?period=${period}`)
      ]);
      setUsers(usersRes.data);
      setStaffPerformance(perfRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentRole(localStorage.getItem('role'));
    const token = localStorage.getItem('token');
    if (token) {
      const payload = JSON.parse(atob(token.split('.')[1]));
      setCurrentUserId(payload.id);
    }
    fetchData();
    // Refresh users every 30 seconds to update online status
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [period]);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (file) {
      try {
        // Resize the image before saving it to state
        const resizedBase64 = await resizeImage(file, 300, 300);
        setFormData({ ...formData, image_data: resizedBase64 });
      } catch (error) {
        alert('Failed to process image. Please try a different file.');
      }
    }
  };

  const handlePhoneChange = (e) => {
    const val = e.target.value.replace(/\D/g, '');
    if (val.length <= 11) {
      setFormData({ ...formData, phone: val });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/users', formData);
      setIsModalOpen(false);
      setFormData({ name: '', email: '', password: '', role: 'cashier', phone: '', address: '', image_data: '' });
      fetchData();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create user.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Are you sure you want to delete ${name}?`)) return;
    try {
      await api.delete(`/users/${id}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to delete user.');
    }
  };

  return (
    <div>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Staff & Access</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage system administrators, managers, and cashiers.</p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors shadow-sm flex items-center">
          <UserPlus className="w-4 h-4 mr-2" /> Add Staff Member
        </button>
      </div>

      <div className="pro-card overflow-hidden mb-10">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-bold text-slate-500 uppercase tracking-wider">
              <th className="px-6 py-4">Staff Info</th>
              <th className="px-6 py-4">Role</th>
              <th className="px-6 py-4">Phone</th>
              <th className="px-6 py-4">Date Joined</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {loading ? (
              <tr><td colSpan="5" className="px-6 py-8 text-center text-slate-500">Loading staff data...</td></tr>
            ) : users
                .filter(user => !(currentRole === 'manager' && user.role === 'director'))
                .map((user) => (
              <tr key={user.id} className="hover:bg-slate-50 transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <div className="relative">
                      {user.image_data ? (
                        <img src={user.image_data} alt={user.name} className="w-10 h-10 rounded-full object-cover border border-[#E2E8F0]" />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center border border-[#E2E8F0]">
                          <UserIcon className="w-5 h-5 text-slate-400" />
                        </div>
                      )}
                      <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-white ${user.is_online ? 'bg-[#10B981]' : 'bg-slate-300'}`}></div>
                    </div>
                    <div className="ml-3">
                      <p className="font-bold text-[#0F172A] flex items-center gap-2">
                        {user.name}
                        {user.is_online && (
                          <span className="bg-[#10B981]/10 text-[#10B981] text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                            Online
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{user.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${user.role === 'director' ? 'bg-[#4F46E5]/10 text-[#4F46E5]' : user.role === 'manager' ? 'bg-[#F59E0B]/10 text-[#F59E0B]' : 'bg-[#10B981]/10 text-[#10B981]'}`}>
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-slate-600 text-sm">{user.phone || 'N/A'}</td>
                <td className="px-6 py-4 text-slate-500 text-sm">{new Date(user.created_at).toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' })}</td>
                <td className="px-6 py-4 text-right space-x-2">
                  <button onClick={() => setViewUser(user)} className="text-slate-400 hover:text-[#2563EB] transition-colors p-2" title="View Profile">
                    <Eye className="w-5 h-5" />
                  </button>
                  {user.id !== currentUserId && !(currentRole === 'manager' && user.role === 'director') && (
                    <button onClick={() => handleDelete(user.id, user.name)} className="text-slate-400 hover:text-[#EF4444] transition-colors p-2" title="Delete">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* STAFF PERFORMANCE TABLE */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-4 gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#0F172A] flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-[#2563EB]" /> Staff Performance
          </h2>
          <p className="text-slate-500 text-sm mt-1">Revenue generated by staff (Center Profit only).</p>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg border border-slate-200">
          {['daily', 'weekly', 'monthly', 'yearly'].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-bold capitalize rounded-md transition-all ${
                period === p ? 'bg-white text-[#2563EB] shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>
      
      <div className="pro-card overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-[#E2E8F0] text-xs font-bold text-slate-500 uppercase tracking-wider">
              <th className="px-6 py-4">Staff Name</th>
              <th className="px-6 py-4">Staff ID</th>
              <th className="px-6 py-4 text-center">Transactions Handled</th>
              <th className="px-6 py-4 text-right">Revenue Generated</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0]">
            {staffPerformance.length === 0 ? (
              <tr><td colSpan="4" className="text-center py-6 text-slate-500">No completed transactions by staff for this period.</td></tr>
            ) : (
              staffPerformance.map((staff, idx) => (
                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-[#0F172A]">{staff.staff_name}</td>
                  <td className="px-6 py-4 font-mono text-sm text-[#2563EB]">{staff.staff_id}</td>
                  <td className="px-6 py-4 text-center font-semibold text-slate-600">{staff.transaction_count}</td>
                  <td className="px-6 py-4 text-right font-bold text-[#10B981] money">₦{Number(staff.total_center_revenue).toLocaleString()}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-lg overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center p-6 border-b border-[#E2E8F0] sticky top-0 bg-white">
              <h2 className="text-lg font-bold text-[#0F172A]">Add New Staff</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700"><X className="w-5 h-5" /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && <div className="bg-[#EF4444]/10 text-[#EF4444] p-3 rounded-md text-sm font-medium flex items-center"><ShieldAlert className="w-4 h-4 mr-2" /> {error}</div>}
              
              <div className="flex items-center space-x-4 mb-4">
                <div className="w-16 h-16 rounded-full bg-slate-100 border border-[#E2E8F0] flex items-center justify-center overflow-hidden shrink-0">
                  {formData.image_data ? (
                    <img src={formData.image_data} alt="Preview" className="w-full h-full object-cover" />
                  ) : (
                    <UserIcon className="w-6 h-6 text-slate-400" />
                  )}
                </div>
                <div>
                  <label className="bg-white border border-[#E2E8F0] text-slate-700 px-3 py-1.5 rounded-md text-sm font-medium cursor-pointer hover:bg-slate-50 flex items-center w-max">
                    <Upload className="w-4 h-4 mr-2" /> Upload Photo
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Full Name</label>
                  <input type="text" required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value.replace(/[^a-zA-Z\s\-]/g, '')})} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Email</label>
                  <input type="email" required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Phone (11 Digits)</label>
                  <input type="tel" required value={formData.phone} onChange={handlePhoneChange} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]" placeholder="08012345678" />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-semibold text-slate-700 mb-1">House Address</label>
                  <input type="text" required value={formData.address} onChange={(e) => setFormData({...formData, address: e.target.value})} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Password</label>
                  <input type="password" required value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Role</label>
                  <select value={formData.role} onChange={(e) => setFormData({...formData, role: e.target.value})} className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB] bg-white">
                    <option value="cashier">Cashier</option>
                    <option value="staff">Staff (Processor)</option>
                    {currentRole === 'director' && <option value="manager">Manager</option>}
                  </select>
                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F0] rounded-md hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={submitting} className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-blue-700 disabled:opacity-50">{submitting ? 'Creating...' : 'Create User'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Profile Modal - ID Card Design */}
      {viewUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center z-50 p-4">
          <div className="relative w-full max-w-sm animate-scale-in">
            <button onClick={() => setViewUser(null)} className="absolute -top-12 right-0 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 p-2 rounded-full backdrop-blur-sm transition-all">
              <X className="w-6 h-6" />
            </button>
            
            <div className="bg-white rounded-3xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.3)] flex flex-col relative">
              <div className="bg-gradient-to-br from-[#0F172A] to-[#1E293B] p-6 text-center relative overflow-hidden">
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-blue-500/20 rounded-full blur-3xl"></div>
                <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-indigo-500/20 rounded-full blur-3xl"></div>
                <h2 className="text-xl font-bold text-white tracking-widest uppercase relative z-10">CBT OTUKPO</h2>
                <p className="text-[10px] text-blue-400 font-bold tracking-widest mt-1 relative z-10">OFFICIAL STAFF ID</p>
              </div>

              <div className="px-6 pb-6 flex flex-col items-center border-b border-slate-100 relative">
                <div className="w-32 h-32 rounded-full border-[6px] border-white bg-slate-100 shadow-xl -mt-16 mb-4 overflow-hidden relative z-10 flex items-center justify-center">
                  {viewUser.image_data ? (
                    <img src={viewUser.image_data} alt={viewUser.name} className="w-full h-full object-contain" />
                  ) : (
                    <UserIcon className="w-16 h-16 text-slate-300" />
                  )}
                </div>
                
                <h3 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">{viewUser.name}</h3>
                <p className="text-sm font-bold text-[#2563EB] tracking-widest mt-1 bg-blue-50 px-3 py-1 rounded-full">
                  {viewUser.staff_id || 'PENDING ID'}
                </p>
                
                <span className={`mt-3 inline-flex items-center px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider shadow-sm
                  ${viewUser.role === 'director' ? 'bg-gradient-to-r from-indigo-500 to-indigo-600 text-white' : 
                    viewUser.role === 'manager' ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-white' : 
                    'bg-gradient-to-r from-emerald-400 to-emerald-500 text-white'}`}>
                  {viewUser.role}
                </span>
              </div>

              <div className="p-6 bg-slate-50/50 space-y-4">
                <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone</span>
                  <span className="text-sm font-semibold text-[#0F172A]">{viewUser.phone || 'N/A'}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email</span>
                  <span className="text-sm font-semibold text-[#0F172A] truncate ml-4">{viewUser.email}</span>
                </div>
                <div className="flex justify-between items-center border-b border-slate-200/60 pb-3">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Joined</span>
                  <span className="text-sm font-semibold text-[#0F172A]">
                    {new Date(viewUser.created_at).toLocaleDateString('en-NG', { year: 'numeric', month: 'short', day: 'numeric' })}
                  </span>
                </div>
                <div className="flex flex-col pt-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Address</span>
                  <span className="text-sm font-medium text-[#0F172A] leading-tight">{viewUser.address || 'No address on file'}</span>
                </div>
              </div>
              
              <div className="bg-[#0F172A] p-5 flex flex-col items-center justify-center relative overflow-hidden">
                 <div className="flex space-x-[2px] mb-2">
                   {[...Array(25)].map((_, i) => (
                     <div key={i} className={`bg-white h-8 ${i % 3 === 0 ? 'w-1' : i % 2 === 0 ? 'w-0.5' : 'w-1.5'}`}></div>
                   ))}
                 </div>
                 <p className="text-[10px] text-slate-400 font-mono tracking-widest">{viewUser.staff_id || '00000000'}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
