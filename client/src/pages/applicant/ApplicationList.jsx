import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react';
import client from '../../api/client';
import { FileTextIcon as FileText } from '@phosphor-icons/react';

const ApplicationList = () => {
  const navigate = useNavigate();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchApplications = async () => {
      try {
        const res = await client.get('/applications/my-applications');
        const validApps = res.data.filter(app => {
          if (app.status === 'DRAFT' && (!app.documents || app.documents.length === 0)) {
            return false;
          }
          return true;
        });
        setApplications(validApps);
      } catch (err) {
        console.error('Failed to fetch applications', err);
      } finally {
        setLoading(false);
      }
    };
    fetchApplications();
  }, []);

  const getStatusColor = (status) => {
    switch (status) {
      case 'DRAFT': return 'bg-gray-100 text-gray-800';
      case 'SUBMITTED': return 'bg-accent/10 text-text-primary';
      case 'UNDER_REVIEW': return 'bg-yellow-100 text-yellow-800';
      case 'APPROVED': return 'bg-green-100 text-green-800';
      case 'DISBURSED': return 'bg-blue-100 text-blue-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) return <LoadingSpinner text="Loading your applications..." />;

  return (
    <div className="max-w-4xl mx-auto pb-12">
      <div className="flex items-start justify-between mb-8">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate(-1)}
              className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
              title="Go Back"
            >
              <ArrowLeft size={28} weight="bold" />
            </button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">My Applications</h1>
            <p className="mt-2 text-gray-500">Track and manage your scholarship applications.</p>
          </div>
        </div>
        <Link to="/scholarships" className="px-4 py-2 bg-accent text-white rounded-xl text-sm font-medium hover:bg-accent-hover transition-colors">
            Browse More
          </Link>
        </div>

        {applications.length === 0 ? (
        <div className="bg-white p-12 text-center rounded-2xl shadow-sm border border-gray-100">
            <div className="w-16 h-16 bg-accent/5 text-accent rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">No applications yet</h3>
            <p className="text-gray-500 mb-6">You haven't started applying to any scholarships.</p>
            <Link to="/scholarships" className="text-accent font-semibold hover:text-accent-hover">Explore Scholarships &rarr;</Link>
          </div>
        ) : (
        <div className="space-y-6">
              {applications.map(app => (
            <div key={app.id} className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between transition-all hover:shadow-md">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-1">{app.scholarship.name}</h3>
                    <p className="text-sm text-gray-500 mb-3">Applied on: {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : 'Not submitted yet'}</p>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(app.status)}`}>
                      {app.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="flex gap-3 w-full sm:w-auto">
                    {app.status === 'DRAFT' && (
                  <Link to={`/applicant/applications/${app.id}/edit`} className="flex-1 sm:flex-none text-center px-6 py-2 bg-accent/5 text-text-primary rounded-xl font-medium hover:bg-accent/10 transition-colors">
                        Continue Draft
                      </Link>
                    )}
                <Link to={`/applicant/applications/${app.id}/status`} className="flex-1 sm:flex-none text-center px-6 py-2 border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors">
                      View Details
                    </Link>
                  </div>
                </div>
              ))}
          </div>
        )}
    </div>
  );
};

export default ApplicationList;
