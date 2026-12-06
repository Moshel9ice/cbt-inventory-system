import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from './api';
import { Eye, EyeOff } from 'lucide-react';
import WelcomeModal from './WelcomeModal';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const [isResetting, setIsResetting] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetMessage, setResetMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role', res.data.role);
      localStorage.setItem('name', res.data.name);
      localStorage.setItem('staff_id', res.data.staff_id || '');
      localStorage.setItem('image_data', res.data.image_data || '');

      if (res.data.role === 'director' || res.data.role === 'manager') {
        navigate('/director');
      } else {
        navigate('/cashier');
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetRequest = (e) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      setResetMessage('Password reset request received. Please contact the Director or IT Admin.');
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      
      <WelcomeModal />

      <div className="group max-w-md w-full bg-white rounded-2xl p-10 border border-slate-200 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.15)] hover:shadow-[0_30px_80px_-20px_rgba(37,99,235,0.3)] hover:-translate-y-2 hover:border-blue-200 transition-all duration-500 ease-out relative overflow-hidden">
        
        <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-400 via-[#2563EB] to-indigo-600 transform origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-500 ease-out"></div>

        <div className="text-center mb-8">
          <div className="bg-slate-50 p-3 rounded-2xl inline-block mb-4 border border-slate-100 shadow-md group-hover:scale-105 transition-transform duration-500">
            <img src="/logo.png" alt="JAMB CBT Center Logo" className="h-24 w-auto object-contain mix-blend-multiply filter contrast-125" />
          </div>
          <h1 className="text-3xl font-extrabold text-[#0F172A] tracking-tight group-hover:text-[#2563EB] transition-colors duration-300">CBT Center</h1>
          <p className="text-slate-500 mt-1 font-medium">Otukpo Inventory System</p>
        </div>

        {error && (
          <div className="bg-[#EF4444]/10 text-[#EF4444] p-3 rounded-lg mb-4 text-sm font-bold text-center border border-[#EF4444]/20">
            {error}
          </div>
        )}

        {!isResetting ? (
          <form onSubmit={handleLogin} className="space-y-5 relative z-10">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Email</label>
              <input 
                type="email" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-[#2563EB] outline-none transition-all font-medium text-slate-800 group-hover:bg-white" 
                placeholder="director@cbt.com" 
                required 
              />
            </div>
            
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Password</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  className="w-full px-4 py-3 pr-12 bg-slate-50 border border-slate-300 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-[#2563EB] outline-none transition-all font-medium text-slate-800 group-hover:bg-white" 
                  placeholder="••••••••" 
                  required 
                />
                <button 
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-[#2563EB] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button 
                type="button" 
                onClick={() => setIsResetting(true)}
                className="text-sm font-semibold text-[#2563EB] hover:text-blue-800 transition-colors"
              >
                Forgot Password?
              </button>
            </div>

            <button 
              type="submit" 
              disabled={loading} 
              className="w-full bg-[#0F172A] hover:bg-gradient-to-r hover:from-[#2563EB] hover:to-indigo-600 text-white font-bold py-3.5 px-4 rounded-xl transition-all duration-300 disabled:opacity-50 shadow-lg hover:shadow-[0_10px_25px_rgba(37,99,235,0.4)] transform active:scale-95 mt-2"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>
        ) : (
          <div className="relative z-10 animate-fade-up">
            <h2 className="text-xl font-bold text-[#0F172A] mb-2">Reset Password</h2>
            <p className="text-slate-500 text-sm mb-6">Enter your email to request a password reset.</p>
            
            {resetMessage ? (
              <div className="bg-[#10B981]/10 text-[#10B981] p-4 rounded-xl text-sm font-bold text-center border border-[#10B981]/20 mb-6">
                {resetMessage}
              </div>
            ) : (
              <form onSubmit={handleResetRequest} className="space-y-5">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1.5">Email</label>
                  <input 
                    type="email" 
                    value={resetEmail} 
                    onChange={(e) => setResetEmail(e.target.value)} 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-4 focus:ring-blue-500/20 focus:border-[#2563EB] outline-none transition-all font-medium text-slate-800 group-hover:bg-white" 
                    placeholder="Enter your email" 
                    required 
                  />
                </div>
                <button 
                  type="submit" 
                  disabled={loading} 
                  className="w-full bg-[#0F172A] hover:bg-[#2563EB] text-white font-bold py-3.5 px-4 rounded-xl transition-all duration-300 disabled:opacity-50 shadow-lg mt-2"
                >
                  {loading ? 'Sending...' : 'Send Reset Request'}
                </button>
              </form>
            )}

            <button 
              type="button" 
              onClick={() => {
                setIsResetting(false);
                setResetMessage('');
              }}
              className="w-full mt-4 text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors"
            >
              Back to Login
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
