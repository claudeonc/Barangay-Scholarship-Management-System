import { useState, useEffect, useMemo } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { 
  MagnifyingGlassIcon as MagnifyingGlass, 
  CheckIcon as Check,
  ArrowLeftIcon as ArrowLeft
} from '@phosphor-icons/react';

const TABS = [
  { key: 'ALL', label: 'All' },
  { key: 'SUBMITTED', label: 'New Submissions' },
  { key: 'UNDER_REVIEW', label: 'In Review' },
];

const ScholarshipReviewQueue = () => {
  const { scholarshipId } = useParams();
  const navigate = useNavigate();
  const [queue, setQueue] = useState([]);
  const [scholarship, setScholarship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchQueue = async () => {
      try {
        const res = await client.get('/reviews/queue');
        // Filter to only this scholarship
        const filtered = res.data.filter(
          app => app.scholarshipId === parseInt(scholarshipId, 10)
        );
        setQueue(filtered);
        // Get scholarship info from first application
        if (filtered.length > 0) {
          setScholarship(filtered[0].scholarship);
        } else {
          // Try to get scholarship info even if no pending applications
          try {
            const schRes = await client.get(`/scholarships`);
            const found = schRes.data.find(s => s.id === parseInt(scholarshipId, 10));
            if (found) setScholarship(found);
          } catch {
            // ignore
          }
        }
      } catch (err) {
        console.error('Failed to fetch queue', err);
      } finally {
        setLoading(false);
      }
    };
    fetchQueue();
  }, [scholarshipId]);

  // Filtered results
  const filteredApplications = useMemo(() => {
    let result = queue;

    // Tab filter
    if (activeTab !== 'ALL') {
      result = result.filter(app => app.status === activeTab);
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(app => {
        const profile = app.applicant?.profile;
        const fullName = profile ? `${profile.firstName} ${profile.lastName}`.toLowerCase() : '';
        const email = app.applicant?.email?.toLowerCase() || '';
        return fullName.includes(q) || email.includes(q);
      });
    }

    return result;
  }, [queue, activeTab, searchQuery]);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'SUBMITTED':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">New Submission</span>;
      case 'UNDER_REVIEW':
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-50 text-yellow-700">In Review</span>;
      default:
        return <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600">{status}</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate(-1)}
              className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
              title="Go Back"
            >
              <ArrowLeft size={28} weight="bold" />
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {scholarship?.name || 'Scholarship'}
              </h1>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-2 text-sm font-medium">
                {scholarship?.slots !== undefined && (
                  <span className="flex items-center gap-1.5 bg-gray-100 px-2.5 py-1 rounded-md">
                    <span className="text-gray-600">Slots:</span> <span className="text-accent font-bold">{scholarship.slots}</span>
                  </span>
                )}
                {scholarship?.criteria?.minGwa !== undefined && (
                  <span className="flex items-center gap-1.5 bg-gray-100 px-2.5 py-1 rounded-md">
                    <span className="text-gray-600">Min GWA:</span> <span className="text-accent font-bold">{scholarship.criteria.minGwa}</span>
                  </span>
                )}
                {scholarship?.allowanceAmount !== undefined && (
                  <span className="flex items-center gap-1.5 bg-gray-100 px-2.5 py-1 rounded-md">
                    <span className="text-gray-600">Allowance:</span> <span className="text-accent font-bold">₱{scholarship.allowanceAmount.toLocaleString()}</span>
                  </span>
                )}
                {scholarship?.applicationEnd && (
                  <span className="flex items-center gap-1.5 bg-gray-100 px-2.5 py-1 rounded-md">
                    <span className="text-gray-600">Deadline:</span> <span className="text-accent font-bold">{new Date(scholarship.applicationEnd).toLocaleDateString()}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

            <div className="flex flex-col justify-center items-center text-sm text-gray-500 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100">
              Application{filteredApplications.length !== 1 ? 's' : ''}:
              <span className="font-bold text-gray-900">{filteredApplications.length}</span> 
            </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="relative flex-1">
            <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or email..."
              className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 focus:border-accent/50 text-sm"
            />
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mt-4 bg-gray-50 p-1 rounded-xl w-fit">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab.key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="bg-white shadow-sm border border-gray-100 rounded-2xl p-8 text-center text-gray-500">
          Loading applications...
        </div>
      ) : filteredApplications.length === 0 ? (
        <div className="bg-white shadow-sm border border-gray-100 rounded-2xl p-12 text-center">
          <div className="w-16 h-16 bg-gray-50 text-gray-400 rounded-full flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8" weight="bold" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-1">No Applications Found</h3>
          <p className="text-gray-500">
            {searchQuery || activeTab !== 'ALL'
              ? 'Try adjusting your filters to find applications.'
              : 'There are no pending applications for this scholarship.'}
          </p>
        </div>
      ) : (
        <div className="bg-white shadow-sm border border-gray-100 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-100 border-b border-gray-200">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applicant</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Submitted</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                  <th scope="col" className="relative px-6 py-3"><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredApplications.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-10 w-10 bg-accent/10 rounded-full flex items-center justify-center text-text-primary font-bold">
                          {app.applicant.profile?.firstName?.charAt(0) || '?'}
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {app.applicant.profile ? `${app.applicant.profile.lastName}, ${app.applicant.profile.firstName}` : 'Incomplete Profile'}
                          </div>
                          <div className="text-sm text-gray-500">{app.applicant.email}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {app.submittedAt ? new Date(app.submittedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(app.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <Link 
                        to={`/reviewer/applications/${app.id}`} 
                        className="text-accent hover:text-text-primary bg-accent/5 hover:bg-accent/10 px-4 py-2 rounded-lg transition-colors"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default ScholarshipReviewQueue;
