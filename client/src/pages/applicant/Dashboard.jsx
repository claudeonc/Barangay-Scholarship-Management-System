import { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import AnnouncementBanner from '../../components/shared/AnnouncementBanner';
import { FileTextIcon as FileText, CheckCircleIcon as CheckCircle, ClockIcon as Clock, ArrowRightIcon as ArrowRight } from '@phosphor-icons/react';

const Dashboard = () => {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const res = await client.get('/applications/my-applications');
        setApplications(res.data);
      } catch (err) {
        console.error('Failed to fetch applications', err);
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, []);

  const activeCount = applications.filter(a => ['SUBMITTED', 'UNDER_REVIEW', 'NEEDS_REVISION'].includes(a.status)).length;
  const approvedCount = applications.filter(a => a.status === 'APPROVED' || a.status === 'DISBURSED').length;
  const underReviewCount = applications.filter(a => a.status === 'UNDER_REVIEW').length;
  
  const recentApps = applications.slice(0, 3);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Applicant Dashboard</h1>
      </div>

      <div className="bg-gradient-to-r from-accent to-accent-hover rounded-2xl p-8 text-white shadow-lg shadow-accent/20">
        <h2 className="text-3xl font-bold mb-2">Welcome back!</h2>
        <p className="text-white/80 mb-6 max-w-xl">
          Track your active applications, browse new opportunities, and manage your profile all in one place.
        </p>
        <div className="flex gap-4">
          <Link to="/scholarships" className="px-6 py-3 bg-white text-accent rounded-xl font-semibold shadow hover:bg-gray-50 transition-colors">
            Find Scholarships
          </Link>
          <Link to="/applicant/profile" className="px-6 py-3 bg-accent-hover/50 hover:bg-accent-hover/70 text-white rounded-xl font-semibold transition-colors">
            Update Profile
          </Link>
        </div>
      </div>

      <AnnouncementBanner />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full text-accent flex items-center justify-center">
            <FileText className="w-12 h-12" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Active Applications</p>
            <p className="text-2xl font-bold text-gray-900">{loading ? '-' : activeCount}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full text-green-600 flex items-center justify-center">
            <CheckCircle className="w-12 h-12" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Approved</p>
            <p className="text-2xl font-bold text-gray-900">{loading ? '-' : approvedCount}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-full text-yellow-600 flex items-center justify-center">
            <Clock className="w-12 h-12" />
          </div>
          <div>
            <p className="text-sm font-medium text-gray-500">Under Review</p>
            <p className="text-2xl font-bold text-gray-900">{loading ? '-' : underReviewCount}</p>
          </div>
        </div>
      </div>
      
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden mt-8">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-gray-900">Recent Applications</h3>
          <Link to="/applicant/applications" className="text-sm font-semibold text-accent hover:text-accent-hover flex items-center gap-1">
            View All <ArrowRight weight="bold" />
          </Link>
        </div>
        {loading ? (
          <LoadingSpinner text="Loading your applications..." />
        ) : recentApps.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            You haven't applied to any scholarships yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {recentApps.map(app => (
              <div key={app.id} className="p-6 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <div>
                  <h4 className="font-bold text-gray-900">{app.scholarship?.name}</h4>
                  <p className="text-sm text-gray-500 mt-1">Submitted: {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : 'Draft'}</p>
                </div>
                <div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    app.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                    app.status === 'REJECTED' ? 'bg-red-100 text-red-700' :
                    app.status === 'DRAFT' ? 'bg-gray-100 text-gray-700' :
                    app.status === 'DISBURSED' ? 'bg-blue-100 text-blue-700' :
                    'bg-yellow-100 text-yellow-700'
                  }`}>
                    {app.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
