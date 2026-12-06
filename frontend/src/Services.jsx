import { useEffect, useState } from 'react';
import api from './api';
import { Plus, Tag, Building2, Landmark, X, ShieldAlert, Edit } from 'lucide-react';

export default function Services() {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);
  
  const [formData, setFormData] = useState({ name: '', official_fee: '', center_fee: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchServices = async () => {
    try {
      const res = await api.get('/services');
      setServices(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setRole(localStorage.getItem('role'));
    fetchServices();
  }, []);

  const openAddModal = () => {
    setIsEditing(false);
    setEditId(null);
    setFormData({ name: '', official_fee: '', center_fee: '' });
    setError('');
    setIsModalOpen(true);
  };

  const openEditModal = (service) => {
    setIsEditing(true);
    setEditId(service.id);
    setFormData({ 
      name: service.name, 
      official_fee: service.official_fee, 
      center_fee: service.center_fee 
    });
    setError('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (Number(formData.official_fee) < 0 || Number(formData.center_fee) < 0) {
      setError('Fees cannot be negative numbers.');
      return;
    }

    setSubmitting(true);
    const isDirector = role === 'director';

    try {
      if (isDirector) {
        // Director can edit directly (Backend only supports adding directly right now, so we use pending-change for edits)
        // For simplicity, we will route ALL edits through the approval system, even for Director
        await api.post('/pending-changes', {
          service_id: editId,
          change_type: 'edit',
          new_data: {
            name: formData.name,
            official_fee: Number(formData.official_fee),
            center_fee: Number(formData.center_fee)
          }
        });
        
        // If Director, auto-approve it immediately (optional, but good for UX)
        // Note: This requires fetching the pending change ID, but to keep it simple, we just tell them it's pending.
        alert('Edit submitted! Go to Approvals to approve it.');
      } else {
        // Manager sends to the approval queue
        await api.post('/pending-changes', {
          service_id: editId,
          change_type: 'edit',
          new_data: {
            name: formData.name,
            official_fee: Number(formData.official_fee),
            center_fee: Number(formData.center_fee)
          }
        });
        alert('Edit submitted for Director approval!');
      }
      
      setIsModalOpen(false);
      fetchServices(); 
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save service.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[#0F172A]">Services & Pricing</h1>
          <p className="text-slate-500 mt-1 text-sm">Manage JAMB services, official fees, and center charges.</p>
        </div>
        <button 
          onClick={openAddModal}
          className="bg-[#2563EB] hover:bg-blue-700 text-white px-4 py-2 rounded-md text-sm font-medium transition-colors shadow-sm flex items-center"
        >
          <Plus className="w-4 h-4 mr-2" />
          Add New Service
        </button>
      </div>

      {loading ? (
        <div className="text-slate-500">Loading services...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {services.map((service) => (
            <div key={service.id} className="pro-card p-6 flex flex-col justify-between hover:shadow-md transition-shadow relative group">
              
              {/* Edit Button (Only shows on hover) */}
              <button 
                onClick={() => openEditModal(service)}
                className="absolute top-4 right-4 bg-white border border-[#E2E8F0] p-2 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity hover:text-[#2563EB] hover:border-[#2563EB]"
                title="Edit Service"
              >
                <Edit className="w-4 h-4" />
              </button>

              <div className="flex justify-between items-start mb-4">
                <div className="w-10 h-10 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] flex items-center justify-center">
                  <Tag className="w-5 h-5 text-[#2563EB]" />
                </div>
              </div>
              
              <div className="mb-6 pr-8">
                <h3 className="text-lg font-bold text-[#0F172A] leading-tight mb-1">{service.name}</h3>
              </div>

              <div className="bg-[#F8FAFC] rounded-lg p-4 space-y-3 border border-[#E2E8F0]">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 flex items-center font-medium">
                    <Landmark className="w-4 h-4 mr-2 text-slate-400" />
                    Official Fee
                  </span>
                  <span className="font-semibold text-slate-700 money">₦{Number(service.official_fee).toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 flex items-center font-medium">
                    <Building2 className="w-4 h-4 mr-2 text-slate-400" />
                    Center Fee
                  </span>
                  <span className="font-semibold text-slate-700 money">₦{Number(service.center_fee).toLocaleString()}</span>
                </div>
                <div className="pt-3 border-t border-[#E2E8F0] flex justify-between items-center">
                  <span className="text-[#0F172A] font-bold">Total Price</span>
                  <span className="font-bold text-[#2563EB] text-lg money">₦{Number(service.total_fee).toLocaleString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex justify-between items-center p-6 border-b border-[#E2E8F0]">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {isEditing ? 'Edit Service (Requires Approval)' : 'Add New Service'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div className="bg-[#EF4444]/10 text-[#EF4444] p-3 rounded-md text-sm font-medium flex items-center">
                  <ShieldAlert className="w-4 h-4 mr-2" /> {error}
                </div>
              )}
              
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-1">Service Name</label>
                <input 
                  type="text" 
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                  placeholder="e.g., NYSC Registration"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Official Fee (₦)</label>
                  <input 
                    type="number" 
                    min="0"
                    required
                    value={formData.official_fee}
                    onChange={(e) => setFormData({...formData, official_fee: e.target.value})}
                    className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    placeholder="0"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1">Center Fee (₦)</label>
                  <input 
                    type="number" 
                    min="0"
                    required
                    value={formData.center_fee}
                    onChange={(e) => setFormData({...formData, center_fee: e.target.value})}
                    className="w-full px-3 py-2 border border-[#E2E8F0] rounded-md focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end space-x-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#E2E8F0] rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#2563EB] rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit for Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
