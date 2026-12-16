import React from 'react';
import {
  LayoutDashboard,
  Users,
  Stethoscope,
  CalendarClock,
  FileHeart,
  Receipt,
  Shield,
  FolderCode,
  LogOut,
  X,
} from 'lucide-react';
import type {NavTab, PublicUser} from '../types/hospital';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  user: PublicUser;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  user,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) => {
  const navItems: {id: NavTab; label: string; icon: React.ReactNode; roles?: string[]}[] = [
    {id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" />},
    {id: 'patients', label: 'Patients', icon: <Users className="w-4 h-4" />},
    {id: 'doctors', label: 'Doctors & Depts', icon: <Stethoscope className="w-4 h-4" />},
    {id: 'appointments', label: 'Appointments', icon: <CalendarClock className="w-4 h-4" />},
    {
      id: 'medical-records',
      label: 'Medical Records',
      icon: <FileHeart className="w-4 h-4" />,
      roles: ['ADMIN', 'DOCTOR'],
    },
    {id: 'billing', label: 'Billing & Invoices', icon: <Receipt className="w-4 h-4" />},
    {
      id: 'staff',
      label: 'Staff & Access',
      icon: <Shield className="w-4 h-4" />,
      roles: ['ADMIN'],
    },
    {
      id: 'springboot',
      label: 'Spring Boot Code',
      icon: <FolderCode className="w-4 h-4" />,
    },
  ];

  const visibleItems = navItems.filter((item) => !item.roles || item.roles.includes(user.role));

  const roleLabel =
    user.role === 'ADMIN'
      ? 'Administrator'
      : user.role === 'DOCTOR'
      ? 'Physician'
      : 'Receptionist';

  const content = (
    <div className="h-full flex flex-col bg-white border-r border-slate-200 w-64">
      <div className="px-5 py-5 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-700 text-white flex items-center justify-center">
            <Stethoscope className="w-4 h-4" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900">MediCare</span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visibleItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className={isActive ? 'text-blue-700' : 'text-slate-400'}>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-200">
        <div className="mb-3">
          <p className="text-sm font-semibold text-slate-900 truncate">{user.fullName}</p>
          <p className="text-xs text-slate-500 truncate">
            {roleLabel} · {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 no-print">{content}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-50 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
