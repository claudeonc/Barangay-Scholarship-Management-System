import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { SquaresFourIcon as SquaresFour, UserIcon as User, FileTextIcon as FileText, UploadSimpleIcon as UploadSimple, GraduationCapIcon as GraduationCap, MoneyIcon as Money, WarningIcon as Warning, MegaphoneIcon as Megaphone, ExportIcon as Export, SignOutIcon as SignOut, CircleNotchIcon as CircleNotch, WalletIcon as Wallet, ClockIcon as Clock } from '@phosphor-icons/react';

const Sidebar = ({ isOpen, toggleSidebar, navbarVisibleHeight = 64 }) => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    // Add a 1 second delay for better UX
    await new Promise(resolve => setTimeout(resolve, 1000));
    logout();
  };

  const getLinks = () => {
    switch (user?.role) {
      case 'APPLICANT':
        return [
          { name: 'Dashboard', path: '/applicant/dashboard', icon: SquaresFour },
          { name: 'My Profile', path: '/applicant/profile', icon: User },
          { name: 'My Applications', path: '/applicant/applications', icon: FileText },
          { name: 'Submit Grades', path: '/applicant/grades', icon: UploadSimple },
          { name: 'My Disbursements', path: '/applicant/disbursements', icon: Wallet },
        ];
      case 'REVIEWER':
        return [
          { name: 'Dashboard', path: '/reviewer/dashboard', icon: SquaresFour },
          { name: 'Review Applications', path: '/reviewer/applications', icon: FileText },
          { name: 'Log Activity', path: '/reviewer/activity', icon: Clock },
        ];
      case 'ADMIN':
        return [
          { name: 'Dashboard', path: '/admin/dashboard', icon: SquaresFour },
          { name: 'Scholarships', path: '/admin/scholarships', icon: GraduationCap },
          { name: 'Disbursements', path: '/admin/disbursements', icon: Money },
          { name: 'At-Risk Scholars', path: '/admin/grades/at-risk', icon: Warning },
          { name: 'Announcements', path: '/admin/announcements', icon: Megaphone },
          { name: 'Export Data', path: '/admin/export', icon: Export },
          { name: 'Log Activity', path: '/admin/activity', icon: Clock },
        ];
      case 'SUPER_ADMIN':
        return [
          { name: 'Dashboard', path: '/superadmin/dashboard', icon: SquaresFour },
          { name: 'Manage Accounts', path: '/superadmin/accounts', icon: User },
          { name: 'Announcements', path: '/superadmin/announcements', icon: Megaphone },
          { name: 'Log Activity', path: '/superadmin/activity', icon: Clock },
        ];
      default:
        return [];
    }
  };

  const links = getLinks();

  return (
    <>
      {isLoggingOut && (
        <div className="fixed inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center">
          <CircleNotch className="w-12 h-12 text-accent animate-spin mb-4" />
          <p className="text-gray-700 font-medium text-lg">Signing out...</p>
        </div>
      )}
      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-gray-900/20 backdrop-blur-sm z-40 transition-all"
          onClick={toggleSidebar}
        />
      )}

      {/* Sidebar Drawer */}
      <aside
        className={`fixed top-0 right-0 h-screen w-72 bg-white border-l border-gray-100 z-40 transform transition-transform duration-300 ease-in-out flex flex-col ${isOpen ? 'translate-x-0 shadow-2xl' : 'translate-x-full'}`}
        style={{ paddingTop: `${navbarVisibleHeight}px` }}
      >
        <div className="p-6 flex-1 flex flex-col overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Menu
            </h3>
          </div>

          <nav className="space-y-2 flex-1">
            {links.map((link) => {
              const isActive = location.pathname.startsWith(link.path);
              const Icon = link.icon;
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={toggleSidebar}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                      ? 'bg-accent/5 text-text-primary shadow-sm shadow-accent/10 font-medium'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                    }`}
                >
                  <Icon className={`w-7 h-7 ${isActive ? 'text-accent' : 'text-gray-400'}`} />
                  {link.name}
                </Link>
              );
            })}
          </nav>

          <div className="pt-6 border-t border-gray-300 mt-auto">
            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-red-600 hover:bg-red-50 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoggingOut ? (
                <CircleNotch className="w-5 h-5 animate-spin" />
              ) : (
                <SignOut className="w-5 h-5" />
              )}
              {isLoggingOut ? 'Logging out...' : 'Logout'}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
