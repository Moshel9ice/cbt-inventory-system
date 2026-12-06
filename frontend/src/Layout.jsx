import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { LayoutDashboard, Users, LogOut, FileText, Monitor, Clock } from 'lucide-react';

export default function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const name = localStorage.getItem('name');
  const role = localStorage.getItem('role');
  const image = localStorage.getItem('image_data');

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  const navItems = [
    { name: 'Overview', path: '/director', icon: LayoutDashboard, roles: ['director', 'manager'] },
    { name: 'Transactions', path: '/transactions', icon: FileText, roles: ['director', 'manager', 'cashier', 'staff'] },
    { name: 'Services', path: '/services', icon: Monitor, roles: ['director', 'manager'] },
    { name: 'Approvals', path: '/approvals', icon: Clock, roles: ['director'] }, // ONLY DIRECTOR SEES THIS
    { name: 'Staff & Access', path: '/users', icon: Users, roles: ['director', 'manager'] },
  ];

  return (
    <div className="flex h-screen bg-[#F8FAFC]">
      <aside className="w-64 bg-[#0F172A] flex flex-col z-20 shadow-xl">
        <div className="h-24 flex items-center px-4 border-b border-slate-700 bg-white">
          <img src="/logo.png" alt="CBT Center Logo" className="h-16 w-auto object-contain" />
        </div>

        <nav className="flex-1 p-4 space-y-1 mt-2">
          <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Core System</p>
          {navItems.map((item) => {
            if (!item.roles.includes(role)) return null;
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <button
                key={item.name}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center px-3 py-2.5 rounded-md transition-colors text-sm font-medium ${
                  isActive 
                    ? 'bg-[#2563EB] text-white' 
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className={`w-4 h-4 mr-3 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                {item.name}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-700 bg-[#0B1120]">
          <div className="flex items-center justify-between group cursor-pointer" onClick={handleLogout}>
            <div className="flex items-center">
              {image ? (
                <img src={image} alt={name} className="w-9 h-9 rounded-full object-cover border border-slate-600" />
              ) : (
                <div className="w-9 h-9 rounded bg-slate-700 flex items-center justify-center text-white font-bold text-sm">
                  {name?.charAt(0)}
                </div>
              )}
              <div className="ml-3">
                <p className="text-sm font-semibold text-white">{name}</p>
                <p className="text-xs text-slate-400 capitalize">{role}</p>
              </div>
            </div>
            <LogOut className="w-4 h-4 text-slate-500 group-hover:text-[#EF4444] transition-colors" />
          </div>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="p-8 max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
