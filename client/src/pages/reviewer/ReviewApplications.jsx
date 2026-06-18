import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { ArrowLeftIcon as ArrowLeft, MagnifyingGlassIcon as MagnifyingGlass, FunnelIcon as Funnel } from '@phosphor-icons/react';

const ReviewApplications = () => {
  const navigate = useNavigate();
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortFilter, setSortFilter] = useState('ALL');

  useEffect(() => {
    const fetchQueue = async () => {
      try {
        const res = await client.get('/reviews/queue');
        setQueue(res.data);
      } catch (err) {
        console.error('Failed to fetch queue', err);
      } finally {
        setLoading(false);
      }
    };
    fetchQueue();
  }, []);

  // Group applications by scholarship and compute counts
  const scholarshipGroups = useMemo(() => {
    const map = new Map();
    queue.forEach(app => {
      const s = app.scholarship;
      if (!s) return;
      if (!map.has(s.id)) {
        map.set(s.id, {
          ...s,
          totalPending: 0,
          newSubmissions: 0,
          inReview: 0,
        });
      }
      const group = map.get(s.id);
      group.totalPending++;
      if (app.status === 'SUBMITTED') group.newSubmissions++;
      if (app.status === 'UNDER_REVIEW') group.inReview++;
    });
    return Array.from(map.values());
  }, [queue]);

  // Filter scholarships by search query and apply sorting
  const filteredGroups = useMemo(() => {
    let result = [...scholarshipGroups];
    
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(s =>
        s.name.toLowerCase().includes(q) ||
        (s.description && s.description.toLowerCase().includes(q))
      );
    }
    
    // Apply sorting
    if (sortFilter === 'EXPIRING_SOON') {
      result.sort((a, b) => {
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return new Date(a.deadline) - new Date(b.deadline);
      });
    } else if (sortFilter === 'HIGHEST_PENDING') {
      result.sort((a, b) => b.totalPending - a.totalPending);
    } else if (sortFilter === 'HIGHEST_IN_REVIEW') {
      result.sort((a, b) => b.inReview - a.inReview);
    } else if (sortFilter === 'HIGHEST_NEW') {
      result.sort((a, b) => b.newSubmissions - a.newSubmissions);
    } else if (sortFilter === 'OLDEST') {
      result.sort((a, b) => {
        if (!a.createdAt) return 1;
        if (!b.createdAt) return -1;
        return new Date(a.createdAt) - new Date(b.createdAt);
      });
    }
    
    return result;
  }, [scholarshipGroups, searchQuery, sortFilter]);



  return (
    <div className="py-4 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">Review Applications</h1>
          <p className="mt-2 text-gray-500">Select a scholarship to review its pending applications.</p>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search scholarships by name or description..."
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 transition-shadow text-sm"
          />
        </div>
        
        {/* Sort Filter */}
        <div className="relative min-w-[200px]">
          <Funnel className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <select 
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 appearance-none text-sm font-medium text-gray-700 cursor-pointer"
            value={sortFilter}
            onChange={(e) => setSortFilter(e.target.value)}
          >
            <option value="ALL">Sort By: Default</option>
            <option value="EXPIRING_SOON">Expiring Soon</option>
            <option value="HIGHEST_PENDING">Highest Pending</option>
            <option value="HIGHEST_IN_REVIEW">Highest In Review</option>
            <option value="HIGHEST_NEW">Highest New Submissions</option>
            <option value="OLDEST">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex justify-center items-center h-64 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <p className="text-gray-500 font-medium">Getting the Application data...</p>
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            {searchQuery ? 'No Matching Scholarships' : 'All Caught Up!'}
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            {searchQuery
              ? 'Try adjusting your search to find scholarships.'
              : 'There are no pending applications to review right now.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGroups.map((scholarship) => (
            <div key={scholarship.id} className="bg-white rounded-2xl shadow-sm hover:shadow-xl border border-gray-100 overflow-hidden transition-all group flex flex-col">
              <div className="p-6 flex-1">
                <div className="flex justify-between items-start mb-4">
                  <h3 className="text-xl font-bold text-gray-900 group-hover:text-accent transition-colors">
                    {scholarship.name}
                  </h3>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-accent/10 text-accent whitespace-nowrap ml-3">
                    {scholarship.totalPending} Pending
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-1 mb-6 text-xs font-medium">
                  {scholarship.slots !== undefined && (
                    <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded">
                      <span className="text-gray-600">Slots:</span> <span className="text-accent font-bold">{scholarship.slots}</span>
                    </span>
                  )}
                  {scholarship.criteria?.minGwa !== undefined && (
                    <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded">
                      <span className="text-gray-600">Min GWA:</span> <span className="text-accent font-bold">{scholarship.criteria.minGwa}</span>
                    </span>
                  )}
                  {scholarship.allowanceAmount !== undefined && (
                    <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded">
                      <span className="text-gray-600">Allowance:</span> <span className="text-accent font-bold">₱{scholarship.allowanceAmount.toLocaleString()}</span>
                    </span>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-2 h-5 w-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    {scholarship.newSubmissions} New Submission{scholarship.newSubmissions !== 1 ? 's' : ''}
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-2 h-5 w-5 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {scholarship.inReview} In Review
                  </div>
                  <div className="flex items-center text-sm text-gray-500">
                    <svg className="flex-shrink-0 mr-2 h-5 w-5 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                    </svg>
                    {scholarship.slots} Slots Available
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 mt-auto">
                <Link
                  to={`/reviewer/applications/scholarship/${scholarship.id}`}
                  className="w-full flex justify-center py-2 px-4 border border-transparent rounded-xl shadow-sm text-sm font-medium text-white bg-accent hover:bg-accent-hover transition-colors"
                >
                  Review
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewApplications;
