import { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import heroImage from '../../assets/heroimage.png';
import { useAuth } from '../../context/AuthContext';
import { ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react';
import client from '../../api/client';

const AppLayout = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navbarRef = useRef(null);
  const [navbarVisibleHeight, setNavbarVisibleHeight] = useState(64);
  const [announcements, setAnnouncements] = useState([]);
  const [currentAnnouncementIndex, setCurrentAnnouncementIndex] = useState(0);
  const [fade, setFade] = useState(true);
  const [pillWidth, setPillWidth] = useState(0);
  const contentRef = useRef(null);

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const res = await client.get('/announcements');
        const activeAnnouncements = res.data.filter(a => !a.expiresAt || new Date(a.expiresAt) > new Date());
        setAnnouncements(activeAnnouncements);
      } catch (err) {
        console.error("Failed to fetch announcements", err);
      }
    };
    fetchAnnouncements();
  }, [location.pathname]);

  useEffect(() => {
    if (contentRef.current) {
      setPillWidth(contentRef.current.scrollWidth);
    }
  }, [currentAnnouncementIndex, announcements]);

  useEffect(() => {
    if (announcements.length > 1) {
      const interval = setInterval(() => {
        setFade(false); // Fade out content
        setTimeout(() => {
          setCurrentAnnouncementIndex(prev => (prev + 1) % announcements.length); // Change text

          setTimeout(() => {
            setFade(true); // Fade in content
          }, 300); // Small delay to let width start animating
        }, 500); // Wait for fade out
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [announcements]);

  const getAnnouncementText = () => {
    if (announcements.length === 0) return "APPLICATIONS OPEN FOR 2026";
    let text = announcements[currentAnnouncementIndex].message;
    return text.length > 70 ? text.substring(0, 67) + '...' : text;
  };

  useEffect(() => {
    const handleScroll = () => {
      if (navbarRef.current) {
        const rect = navbarRef.current.getBoundingClientRect();
        let visible = rect.bottom;
        if (visible < 0) visible = 0;
        if (visible > 64) visible = 64;
        setNavbarVisibleHeight(visible);
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    handleScroll(); // Initial check

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  // Don't show sidebar on public pages like Home or Login
  const publicRoutes = ['/', '/login', '/register', '/scholarships'];
  const isPublicRoute = publicRoutes.includes(location.pathname);

  // Also hide sidebar if there's no user logged in
  const toggleSidebar = () => setIsSidebarOpen(prev => !prev);

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-gray-900 overflow-x-hidden">
      <Navbar toggleSidebar={toggleSidebar} innerRef={navbarRef} />
      <div className="flex py-8 flex-col max-w-7xl mx-auto relative">
        {/* Hero Container */}
        {location.pathname === '/' &&
          <div
            className="flex flex-col items-center justify-start pt-8 h-[53vh] md:h-[400px] lg:h-[420px] w-[calc(100%-2rem)] xl:w-full max-w-7xl mx-auto rounded-[20px] text-center bg-[#f3f3f3] bg-cover bg-center bg-no-repeat font-sans"
            style={{ backgroundImage: `url(${heroImage})` }}
          >
            {/* Hero Badge */}
            <div
              className="mb-8 inline-flex items-center justify-center overflow-hidden rounded-full border border-border-light bg-panel shadow-sm transition-all duration-500 ease-in-out"
              style={{ width: pillWidth ? `${pillWidth}px` : 'auto', height: '38px' }}
            >
              <div
                ref={contentRef}
                className={`flex items-center gap-2 px-5 w-max transition-opacity duration-300 ${fade ? 'opacity-100' : 'opacity-0'}`}
              >
                <span className="w-2 h-2 rounded-full bg-accent animate-pulse shrink-0"></span>
                <span className="text-sm font-medium text-text-secondary tracking-wide uppercase whitespace-nowrap">
                  {getAnnouncementText()}
                </span>
              </div>
            </div>
          </div>
        }
        <main className="flex-1 p-4 sm:p-6 lg:p-8 w-full transition-all">
          <div className="max-w-6xl mx-auto h-full">

            <Outlet />
          </div>
        </main>
        {user && (
          <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} navbarVisibleHeight={navbarVisibleHeight} />
        )}
      </div>
    </div>
  );
};

export default AppLayout;
