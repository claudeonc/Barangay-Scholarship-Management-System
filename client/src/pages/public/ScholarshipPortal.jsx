import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const ScholarshipPortal = () => {
  const { user } = useAuth();
  const [scholarships, setScholarships] = useState([]);
  const [myApplications, setMyApplications] = useState({});
  const [loading, setLoading] = useState(true);

  const getButtonProps = (scholarshipId) => {
    if (!user) return { text: 'Login to Apply', to: '/login' };
    if (user.role === 'APPLICANT') return { text: 'Apply', to: `/applicant/apply/${scholarshipId}` };
    if (user.role === 'REVIEWER') return { text: 'View Applicants', to: `/reviewer/applications/scholarship/${scholarshipId}` };
    if (user.role === 'ADMIN') return { text: 'Edit Scholarship', to: `/admin/scholarships?edit=${scholarshipId}` };
    
    const rolePath = user.role.toLowerCase().replace('_', '');
    return { text: 'Return to Dashboard', to: `/${rolePath}/dashboard` };
  };

  const renderActionContent = (scholarship) => {
    const app = myApplications[scholarship.id];

    if (!app) {
      const props = getButtonProps(scholarship.id);
      return (
        <Link
          to={props.to}
          className="w-full flex justify-center py-2 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-accent hover:bg-accent-hover transition-colors"
        >
          {props.text}
        </Link>
      );
    }

    if (app.status === 'DRAFT') {
      const hasDocs = app.documents && app.documents.length > 0;
      if (!hasDocs) {
        const props = getButtonProps(scholarship.id);
        return (
          <Link
            to={props.to}
            className="w-full flex justify-center py-2 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-accent hover:bg-accent-hover transition-colors"
          >
            {props.text}
          </Link>
        );
      } else {
        return (
          <Link
            to={`/applicant/apply/${scholarship.id}`}
            className="w-full flex justify-center py-2 px-4 border border-accent rounded-xl shadow-sm text-sm font-medium text-accent bg-white hover:bg-gray-50 transition-colors"
          >
            Continue Draft
          </Link>
        );
      }
    }

    return (
      <div className="text-center">
        <span className={`inline-flex items-center px-4 py-2 rounded-xl text-sm font-bold w-full justify-center border transition-all ${
          app.status === 'APPROVED' || app.status === 'DISBURSED' ? 'bg-green-50 text-green-700 border-green-200' :
          app.status === 'REJECTED' ? 'bg-red-50 text-red-700 border-red-200' :
          app.status === 'NEEDS_REVISION' ? 'bg-orange-50 text-orange-700 border-orange-200' :
          app.status === 'SHORTLISTED' ? 'bg-yellow-50 text-yellow-700 border-yellow-200' :
          'bg-blue-50 text-blue-700 border-blue-200'
        }`}>
          {app.status === 'APPROVED' || app.status === 'DISBURSED' ? 'Approved' :
           app.status === 'REJECTED' ? 'Rejected' :
           app.status === 'NEEDS_REVISION' ? 'Needs Revision' :
           app.status === 'WAITLISTED' ? 'Waitlisted' :
           app.status === 'SHORTLISTED' ? 'Shortlisted' :
           'Applied (In review)'}
        </span>
      </div>
    );
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [scholarshipsRes, applicationsRes] = await Promise.all([
          client.get('/scholarships?isActive=true'),
          user?.role === 'APPLICANT' ? client.get('/applications/my-applications').catch(() => ({ data: [] })) : Promise.resolve({ data: [] })
        ]);
        
        setScholarships(scholarshipsRes.data);
        
        const appMap = {};
        if (applicationsRes.data && Array.isArray(applicationsRes.data)) {
          applicationsRes.data.forEach(app => {
            appMap[app.scholarshipId] = app;
          });
        }
        setMyApplications(appMap);
      } catch (err) {
        console.error('Failed to fetch data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <p className="text-gray-500 font-medium">Getting Scholarship data...</p>
      </div>
    );
  }

  return (
    <div className="py-8">
      <div className="mb-10 text-center">
        <h1 className="text-3xl font-extrabold text-gray-900 sm:text-4xl">Available Scholarships</h1>
        <p className="mt-4 text-xl text-gray-500">Discover programs you might be eligible for and start applying.</p>
      </div>

      {scholarships.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">No active scholarships</h3>
          <p className="mt-1 text-sm text-gray-500">Check back later for new opportunities.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {scholarships.map((scholarship) => (
            <div key={scholarship.id} className="bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all group flex flex-col">
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-gray-900 group-hover:text-accent transition-colors">
                    {scholarship.name}
                  </h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Active
                  </span>
                </div>
                <p className="text-gray-500 text-sm mb-6 line-clamp-3">
                  {scholarship.description}
                </p>

                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-2 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Deadline: {new Date(scholarship.applicationEnd).toLocaleDateString()}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-2 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    {scholarship.slots} Slots Available
                  </div>
                  <div className="flex items-center text-sm font-semibold text-gray-700">
                    <svg className="flex-shrink-0 mr-2 h-5 w-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    ₱{scholarship.allowanceAmount.toLocaleString()} Allowance
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 mt-auto">
                {renderActionContent(scholarship)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ScholarshipPortal;
