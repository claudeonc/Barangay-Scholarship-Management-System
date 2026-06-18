import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import client from '../../api/client';
import { 
  ClockIcon as Clock, 
  CheckCircleIcon as CheckCircle, 
  XCircleIcon as XCircle,
  FileTextIcon as FileText,
  StarIcon as Star, 
  ClipboardTextIcon as ClipboardText,
  BellIcon as Bell,
  EyeIcon as Eye
} from '@phosphor-icons/react';

const ReviewerDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await client.get('/reviews/stats');
        setStats(res.data);
      } catch (err) {
        console.error('Failed to fetch reviewer stats', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  const getRecommendationBadge = (action) => {
    switch (action) {
      case 'APPROVE':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-green-50 text-green-700">Approve</span>;
      case 'REJECT':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-50 text-red-700">Reject</span>;
      case 'WAITLIST':
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-yellow-50 text-yellow-700">Waitlist</span>;
      default:
        return <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">{action}</span>;
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Reviewer Overview</h1>
        <Link 
          to="/reviewer/applications" 
          className="px-4 py-2 bg-accent text-white rounded-xl font-medium hover:bg-accent-hover shadow-sm transition-colors"
        >
          Review Applications
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Pending Review</h3>
            <div className="w-10 h-10 rounded-full text-amber-600 flex items-center justify-center">
              <Clock className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-amber-600">{stats?.pendingReview || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">My Reviews</h3>
            <div className="w-10 h-10 rounded-full text-accent flex items-center justify-center">
              <FileText className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-gray-900">{stats?.reviewedByMe || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Approved</h3>
            <div className="w-10 h-10 rounded-full text-green-600 flex items-center justify-center">
              <CheckCircle className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-green-600">{stats?.approvedApplications || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Rejected</h3>
            <div className="w-10 h-10 rounded-full text-red-600 flex items-center justify-center">
              <XCircle className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-red-600">{stats?.rejectedApplications || 0}</p>
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Link 
              to="/reviewer/applications" 
              className="flex gap-5 w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-accent/50 hover:bg-accent/5 transition-all font-medium text-gray-700 hover:text-accent-hover"
            >
              <ClipboardText size={24}/> Review Pending Applications
            </Link>
            <Link 
              to="/notifications" 
              className="flex gap-5 w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-accent/50 hover:bg-accent/5 transition-all font-medium text-gray-700 hover:text-accent-hover"
            >
              <Bell size={24} /> View Notifications
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 bg-gray-100 flex items-center justify-between">
            <h3 className="font-bold text-gray-900">Recent Activity</h3>
            <Star className="w-5 h-5 text-gray-400" />
          </div>
          {!stats?.recentActivity?.length ? (
            <div className="p-8 text-center text-gray-400">
              <p className="text-sm">No reviews yet. Start reviewing applications!</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {stats.recentActivity.map((review) => {
                const profile = review.application?.applicant?.profile;
                const applicantName = profile 
                  ? `${profile.lastName}, ${profile.firstName}` 
                  : 'Unknown Applicant';
                const scholarship = review.application?.scholarship?.name || 'Unknown';

                return (
                  <li key={review.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 bg-accent/10 rounded-full flex items-center justify-center text-text-primary font-bold text-sm flex-shrink-0">
                        {profile?.firstName?.charAt(0) || '?'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{applicantName}</p>
                        <p className="text-xs text-gray-500 truncate">{scholarship}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 flex-shrink-0">
                      {review.totalScore != null && (
                        <span className="text-sm font-bold text-gray-700">{review.totalScore}</span>
                      )}
                      {review.recommendedAction && getRecommendationBadge(review.recommendedAction)}
                      <span className="text-xs text-gray-400">
                        {new Date(review.reviewedAt).toLocaleDateString()}
                      </span>
                      <Link 
                        to={`/reviewer/applications/${review.applicationId}`} 
                        className="text-gray-400 hover:text-accent transition-colors ml-2"
                        title="View Application"
                      >
                        <Eye className="w-5 h-5" />
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReviewerDashboard;
