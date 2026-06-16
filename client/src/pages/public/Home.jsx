import { Link } from 'react-router-dom';
import AnnouncementBanner from '../../components/shared/AnnouncementBanner';
import { useAuth } from '../../context/AuthContext';
import { MagnifyingGlassIcon as MagnifyingGlass, FileTextIcon as FileText, CheckCircleIcon as CheckCircle } from '@phosphor-icons/react';

const Home = () => {
  const { user } = useAuth();

  return (
    <>


      <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] text-center bg-primary-bg font-sans selection:bg-accent/20">

        <h1 className="text-5xl md:text-7xl font-semibold text-text-primary tracking-tight mb-6 max-w-4xl leading-tight">
          Your Educational Future Begins at{' '}
          <span className="inline-flex items-center gap-3 text-[#B07D54] whitespace-nowrap">
            
            628 Village
          </span>
        </h1>

        <p className="text-lg md:text-xl text-text-secondary max-w-2xl mb-12 leading-relaxed font-light">
          A refined, transparent, and fair application portal. Discover exclusive opportunities, securely submit your requirements, and track your application status with ease.
        </p>

        <div className="flex flex-col sm:flex-row gap-5">
          <Link
            to="/scholarships"
            className="w-full sm:w-auto min-w-[220px] text-center px-8 py-3.5 rounded-full text-base font-medium text-white bg-accent hover:bg-accent-hover shadow-sm hover:shadow-md transition-all active:scale-95"
          >
            Browse Scholarships
          </Link>
          {user ? (
            <Link
              to={user.role === 'SUPER_ADMIN' ? '/superadmin/dashboard' : user.role === 'ADMIN' ? '/admin/dashboard' : user.role === 'REVIEWER' ? '/reviewer/dashboard' : '/applicant/dashboard'}
              className="w-full sm:w-auto min-w-[220px] text-center px-8 py-3.5 rounded-full text-base font-medium text-text-primary bg-panel border border-border-light hover:border-accent/50 hover:bg-primary-bg transition-all active:scale-95"
            >
              Go to Dashboard
            </Link>
          ) : (
            <Link
              to="/register"
              className="w-full sm:w-auto min-w-[220px] text-center px-8 py-3.5 rounded-full text-base font-medium text-text-primary bg-panel border border-border-light hover:border-accent/50 hover:bg-primary-bg transition-all active:scale-95"
            >
              Create Account
            </Link>
          )}
        </div>

        <div className="mt-24 w-full max-w-3xl px-4 mx-auto text-left">
          <AnnouncementBanner />
        </div>

        {/* Minimalist Feature Cards */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-5xl px-4 pb-20">

          <div className="bg-panel p-8 rounded-2xl border border-border-light text-left group hover:border-accent/30 transition-colors">
            <div className="w-10 h-10 border border-border-light rounded-full flex items-center justify-center mb-6 group-hover:bg-accent/5 transition-colors">
              <MagnifyingGlass className="w-5 h-5 text-accent" weight='bold'/>
            </div>
            <h3 className="text-lg font-medium text-text-primary mb-3">Discover</h3>
            <p className="text-text-secondary leading-relaxed font-light">Find scholarships that match your academic and financial profile instantly.</p>
          </div>

          <div className="bg-panel p-8 rounded-2xl border border-border-light text-left group hover:border-accent/30 transition-colors">
            <div className="w-10 h-10 border border-border-light rounded-full flex items-center justify-center mb-6 group-hover:bg-accent/5 transition-colors">
              <FileText className="w-5 h-5 text-accent" weight='bold'/>
            </div>
            <h3 className="text-lg font-medium text-text-primary mb-3">Apply Easily</h3>
            <p className="text-text-secondary leading-relaxed font-light">Upload your documents once, and apply to multiple programs seamlessly.</p>
          </div>

          <div className="bg-panel p-8 rounded-2xl border border-border-light text-left group hover:border-accent/30 transition-colors">
            <div className="w-10 h-10 border border-border-light rounded-full flex items-center justify-center mb-6 group-hover:bg-accent/5 transition-colors">
              <CheckCircle className="w-5 h-5 text-accent" weight='bold'/>
            </div>
            <h3 className="text-lg font-medium text-text-primary mb-3">Track Status</h3>
            <p className="text-text-secondary leading-relaxed font-light">Get real-time updates and notifications on your application's progress.</p>
          </div>

        </div>
      </div>
    </>
    
  );
};

export default Home;
