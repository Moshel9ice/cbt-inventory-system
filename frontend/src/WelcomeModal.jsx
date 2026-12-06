import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

export default function WelcomeModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const hasSeenModal = localStorage.getItem('hasSeenWelcomeModal');
    if (!hasSeenModal) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, []);

  const closeModal = () => {
    setIsOpen(false);
    localStorage.setItem('hasSeenWelcomeModal', 'true');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-fade-in">
      {/* Modal Container */}
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-[0_20px_70px_-10px_rgba(0,0,0,0.3)] relative overflow-hidden animate-scale-in">
        
        {/* Decorative Top Bar */}
        <div className="h-2 w-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500"></div>

        {/* Close Button */}
        <button 
          onClick={closeModal}
          className="absolute top-6 right-6 text-slate-400 hover:text-slate-700 transition-colors bg-slate-100 hover:bg-slate-200 p-2 rounded-full z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-10">
          {/* Logo & Header */}
          <div className="text-center mb-8">
            <div className="bg-slate-50 p-3 rounded-2xl inline-block mb-4 border border-slate-100 shadow-sm">
              <img 
                src="/logo.png" 
                alt="JAMB CBT Center Logo" 
                className="h-20 w-auto object-contain mix-blend-multiply filter contrast-125" 
              />
            </div>
            <h2 className="text-3xl font-extrabold text-[#0F172A] mb-2 tracking-tight">Welcome to CBT Center</h2>
            <p className="text-slate-500 font-medium text-sm">
              The official inventory and financial management system for JAMB CBT Center, Otukpo.
            </p>
          </div>

          {/* Features Grid with Real Images and Hover Effects */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            
            {/* Feature 1 */}
            <div className="bg-slate-50 rounded-xl border border-slate-100 overflow-hidden text-center flex flex-col items-center pb-4 transition-all duration-300 hover:-translate-y-2 hover:shadow-lg group cursor-pointer">
              <img 
                src="https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=400&auto=format&fit=crop" 
                alt="Fast Processing" 
                className="w-full h-24 object-cover mb-3 group-hover:scale-110 transition-transform duration-300"
              />
              <h3 className="font-bold text-[#0F172A] text-sm">Fast Processing</h3>
              <p className="text-xs text-slate-500 mt-1 px-2">Generate Candidate IDs instantly.</p>
            </div>
            
            {/* Feature 2 */}
            <div className="bg-slate-50 rounded-xl border border-slate-100 overflow-hidden text-center flex flex-col items-center pb-4 transition-all duration-300 hover:-translate-y-2 hover:shadow-lg group cursor-pointer">
              <img 
                src="https://images.unsplash.com/photo-1563013544-824ae1b704d3?q=80&w=400&auto=format&fit=crop" 
                alt="Secure & Trackable" 
                className="w-full h-24 object-cover mb-3 group-hover:scale-110 transition-transform duration-300"
              />
              <h3 className="font-bold text-[#0F172A] text-sm">Secure & Trackable</h3>
              <p className="text-xs text-slate-500 mt-1 px-2">Every transaction is logged safely.</p>
            </div>

            {/* Feature 3 */}
            <div className="bg-slate-50 rounded-xl border border-slate-100 overflow-hidden text-center flex flex-col items-center pb-4 transition-all duration-300 hover:-translate-y-2 hover:shadow-lg group cursor-pointer">
              <img 
                src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=400&auto=format&fit=crop" 
                alt="Director Overview" 
                className="w-full h-24 object-cover mb-3 group-hover:scale-110 transition-transform duration-300"
              />
              <h3 className="font-bold text-[#0F172A] text-sm">Director Overview</h3>
              <p className="text-xs text-slate-500 mt-1 px-2">Real-time financial dashboards.</p>
            </div>

          </div>

          {/* Action Button */}
          <button 
            onClick={closeModal}
            className="w-full bg-[#0F172A] hover:bg-[#2563EB] text-white font-bold py-3.5 rounded-xl transition-all duration-300 shadow-md hover:shadow-lg transform active:scale-95"
          >
            Proceed to Login
          </button>
        </div>
      </div>
    </div>
  );
}
