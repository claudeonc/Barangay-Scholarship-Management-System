import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import client from '../../api/client';
import HouseLogo from '../../assets/houselogo.png';
import { BellIcon as Bell, ListIcon as List } from '@phosphor-icons/react';

const Navbar = ({ toggleSidebar, innerRef }) => {
  const { user } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState(() => location.pathname === '/login' ? 'login' : 'register');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (location.pathname === '/login') setActiveTab('login');
    else if (location.pathname === '/register') setActiveTab('register');
  }, [location.pathname]);

  const isLogin = activeTab === 'login';

  useEffect(() => {
    if (!user) return;

    const fetchUnread = async () => {
      try {
        const res = await client.get('/notifications/me');
        const unread = res.data.filter(n => !n.isRead).length;
        setUnreadCount(unread);
      } catch (err) {
        // ignore
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 15000); // 15s polling
    return () => clearInterval(interval);
  }, [user]);

  return (
    <nav 
      ref={innerRef}
      className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-50"
    >
      <div className="w-full px-2 sm:px-4 lg:px-6">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center ml-4 sm:ml-8 lg:ml-12">
            <Link to="/" className="flex items-center gap-2 group">
              <img src={HouseLogo} alt="Logo" className="w-8 h-8 object-cover rounded-full shadow-sm group-hover:opacity-80 transition-opacity" />
              <span className="text-xl font-bold text-[#B07D54] tracking-tight group-hover:opacity-80 transition-opacity">
                628 Village
              </span>
            </Link>
          </div>

          <div className="flex items-center space-x-4">
            {user ? (
              <>
                <div className="flex items-center gap-4">
                  <Link to="/scholarships" className="text-gray-600 hover:text-accent font-medium transition-colors">
                    Browse
                  </Link>
                  <Link to="/notifications" className="relative p-2 text-gray-500 hover:text-accent transition-colors">
                    <Bell size={24}/>
                    {unreadCount > 0 && (
                      <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white ring-2 ring-white">
                        {unreadCount}
                      </span>
                    )}
                  </Link>
                  <div className="relative group hidden sm:flex items-center justify-center">
                    <span 
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-gray-500-2 bg-accent/10 text-accent font-bold text-sm uppercase cursor-default transition-colors group-hover:bg-accent/20"
                    >
                      {user.email ? user.email.charAt(0) : '?'}
                    </span>
                    <div className="absolute top-full mt-2 right-1/2 translate-x-1/2 sm:translate-x-0 sm:right-0 w-max opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                      <div className="bg-gray-800 text-white text-xs font-medium py-1.5 px-3 rounded-md shadow-lg">
                        {user.email}
                        <div className="absolute -top-1 right-1/2 translate-x-1/2 sm:translate-x-0 sm:right-4 w-2 h-2 bg-gray-800 rotate-45"></div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="border-l pl-4 border-gray-200 flex items-center">
                  <button
                    onClick={toggleSidebar}
                    className="p-2 text-gray-500 hover:text-accent hover:bg-accent/5 rounded-lg transition-colors"
                  >
                    <List size={32} />
                  </button>
                </div>
              </>
            ) : (
              <>
                <Link to="/scholarships" className="text-gray-600 hover:text-accent font-medium transition-colors">
                  Browse
                </Link>
                <div className="flex items-center border-l pl-4 border-gray-200">
                  <div className="relative flex items-center bg-gray-100 rounded-full p-1 shadow-inner">
                    {/* Sliding Background */}
                    <div
                      className={`absolute top-1 bottom-1 bg-accent rounded-full shadow-md transition-all duration-300 ease-out`}
                      style={{
                        width: isLogin ? '76px' : '108px',
                        left: isLogin ? '4px' : '80px',
                      }}
                    />

                    <Link
                      to="/login"
                      className={`relative z-10 flex items-center justify-center h-9 w-[76px] rounded-full text-sm font-medium transition-colors duration-300 ${
                        isLogin ? 'text-white drop-shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Sign In
                    </Link>

                    <Link
                      to="/register"
                      className={`relative z-10 flex items-center justify-center h-9 w-[108px] rounded-full text-sm font-medium transition-colors duration-300 ${
                        !isLogin ? 'text-white drop-shadow-sm' : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      Get Started
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
