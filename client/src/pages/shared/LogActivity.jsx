import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import client from '../../api/client';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { 
  ClockIcon as Clock, 
  MagnifyingGlassIcon as MagnifyingGlass,
  FunnelIcon as Funnel,
  EyeIcon as Eye,
  StarIcon as Star,
  UsersIcon as Users,
  ArrowLeftIcon as ArrowLeft,
  CalendarBlankIcon as CalendarBlank,
  ShieldStarIcon as ShieldStar
} from '@phosphor-icons/react';

const LogActivity = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL'); // ALL, EVALUATION, DECISION
  const [dateFilter, setDateFilter] = useState('ALL'); // ALL, TODAY, WEEK, MONTH, YEAR
  const [ownershipFilter, setOwnershipFilter] = useState(user?.role === 'SUPER_ADMIN' ? 'MINE' : 'BOTH'); // BOTH, MINE, OTHERS, SUPER_ADMIN
  const [systemActivities, setSystemActivities] = useState([]);

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const res = await client.get('/reviews/activities');
        setActivities(res.data);
      } catch (err) {
        console.error('Failed to fetch reviewer activities', err);
      } finally {
        setLoading(false);
      }
    };
    fetchActivities();
  }, []);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      const fetchSystemActivities = async () => {
        try {
          const res = await client.get('/system/activities');
          setSystemActivities(res.data);
        } catch (err) {
          console.error('Failed to fetch system activities', err);
        }
      };
      fetchSystemActivities();
    }
  }, [user?.role]);

  const getBadge = (activity) => {
    if (activity.type === 'EVALUATION') {
      return <span className="font-bold text-gray-700">{activity.score}</span>;
    } else if (activity.type === 'ACCOUNT_UPDATE') {
      return (
        <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700 max-w-[150px] truncate block">
          {activity.decision}
        </span>
      );
    } else {
      let colorClass = 'bg-gray-100 text-gray-600';
      if (activity.decision === 'APPROVED') colorClass = 'bg-green-50 text-green-700';
      else if (activity.decision === 'REJECTED') colorClass = 'bg-red-50 text-red-700';
      else if (activity.decision === 'WAITLISTED') colorClass = 'bg-yellow-50 text-yellow-700';
      
      return (
        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${colorClass}`}>
          {activity.decision}
        </span>
      );
    }
  };

  const filteredActivities = useMemo(() => {
    return activities.filter(activity => {
      // Type Filter
      if (typeFilter !== 'ALL' && activity.type !== typeFilter) return false;

      // Date Filter
      if (dateFilter !== 'ALL') {
        const activityDate = new Date(activity.timestamp);
        const now = new Date();
        
        if (dateFilter === 'TODAY') {
          if (activityDate.toDateString() !== now.toDateString()) return false;
        } else if (dateFilter === 'WEEK') {
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay()); // Sunday
          startOfWeek.setHours(0,0,0,0);
          if (activityDate < startOfWeek) return false;
        } else if (dateFilter === 'MONTH') {
          if (activityDate.getMonth() !== now.getMonth() || activityDate.getFullYear() !== now.getFullYear()) return false;
        } else if (dateFilter === 'YEAR') {
          if (activityDate.getFullYear() !== now.getFullYear()) return false;
        }
      }

      // Search Filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const searchMatch = 
          activity.reviewerName.toLowerCase().includes(query) ||
          activity.applicantName.toLowerCase().includes(query) ||
          activity.scholarshipName.toLowerCase().includes(query);
        if (!searchMatch) return false;
      }

      return true;
    });
  }, [activities, searchQuery, typeFilter, dateFilter]);

  // Split into my activities and others
  const myActivities = filteredActivities.filter(a => a.reviewerId === user.id);
  const otherActivities = filteredActivities.filter(a => {
    if (a.reviewerId === user.id) return false;
    return true; // Reviewers see other reviewers' activities
  });

  const filteredSystemActivities = useMemo(() => {
    if (!systemActivities) return [];
    return systemActivities.filter(activity => {
      // Date Filter
      if (dateFilter !== 'ALL') {
        const activityDate = new Date(activity.createdAt);
        const now = new Date();
        if (dateFilter === 'TODAY' && activityDate.toDateString() !== now.toDateString()) return false;
        if (dateFilter === 'WEEK') {
          const startOfWeek = new Date(now);
          startOfWeek.setDate(now.getDate() - now.getDay());
          startOfWeek.setHours(0,0,0,0);
          if (activityDate < startOfWeek) return false;
        }
        if (dateFilter === 'MONTH' && (activityDate.getMonth() !== now.getMonth() || activityDate.getFullYear() !== now.getFullYear())) return false;
        if (dateFilter === 'YEAR' && activityDate.getFullYear() !== now.getFullYear()) return false;
      }
      // Search Filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const searchMatch = 
          activity.details?.toLowerCase().includes(query) ||
          activity.action?.toLowerCase().includes(query) ||
          activity.targetUser?.email?.toLowerCase().includes(query) ||
          (activity.targetUser?.profile && `${activity.targetUser.profile.firstName} ${activity.targetUser.profile.lastName}`.toLowerCase().includes(query));
        if (!searchMatch) return false;
      }
      return true;
    });
  }, [systemActivities, searchQuery, dateFilter]);

  const ActivityList = ({ title, icon: Icon, items, emptyMessage }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <h3 className="font-bold text-gray-900 flex items-center gap-2">
          <Icon className="text-accent" weight="fill" /> {title}
        </h3>
        <span className="text-xs font-medium bg-white px-2.5 py-1 rounded-full text-gray-500 border border-gray-200">
          {items.length} {items.length === 1 ? 'activity' : 'activities'}
        </span>
      </div>
      
      <div className="flex-1 overflow-y-auto max-h-[70vh]">
        {items.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <p className="text-sm">{emptyMessage}</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((activity) => {
              // Initial of applicant (or reviewer if it's "Others")
              const initial = activity.applicantName?.charAt(0) || '?';
              return (
                <li key={activity.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4 min-w-0">
                     <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center text-accent font-bold text-sm flex-shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">{activity.applicantName}</p>
                      <p className="text-xs text-gray-500 truncate mb-0.5">{activity.scholarshipName}</p>
                      <p className="text-xs font-medium text-accent/80 truncate">
                        {user?.role === 'ADMIN' ? 'Administered by' : 'Reviewed by'}: {activity.reviewerName}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="flex flex-col items-end">
                      <div className="mb-0.5" title={activity.type === 'ACCOUNT_UPDATE' ? activity.decision : ''}>{getBadge(activity)}</div>
                      <span className="text-[10px] text-gray-400 font-medium">
                        {new Date(activity.timestamp).toLocaleDateString()}
                      </span>
                    </div>
                    {activity.applicationId ? (
                      <Link 
                        to={`/reviewer/applications/${activity.applicationId}`} 
                        className="text-gray-400 hover:text-accent transition-colors bg-white border border-gray-200 p-2 rounded-lg hover:border-accent hover:shadow-sm"
                        title="View Application"
                      >
                        <Eye className="w-5 h-5" />
                      </Link>
                    ) : (
                      <div className="w-[38px]"></div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  const SystemActivityList = ({ title, icon: Icon, items, emptyMessage }) => (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden flex flex-col h-full">
      <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
        <h3 className="font-bold text-gray-900 flex items-center gap-2">
          <Icon className="text-accent" weight="fill" /> {title}
        </h3>
        <span className="text-xs font-medium bg-white px-2.5 py-1 rounded-full text-gray-500 border border-gray-200">
          {items.length} {items.length === 1 ? 'activity' : 'activities'}
        </span>
      </div>
      
      <div className="flex-1 overflow-y-auto max-h-[70vh]">
        {items.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <p className="text-sm">{emptyMessage}</p>
          </div>
        ) : (
          <ul className="divide-y divide-gray-100">
            {items.map((activity) => {
              const targetName = activity.targetUser?.profile ? `${activity.targetUser.profile.firstName} ${activity.targetUser.profile.lastName}` : (activity.targetUser?.email || 'System');
              const initial = targetName.charAt(0) || '?';
              return (
                <li key={activity.id} className="px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                  <div className="flex items-center gap-4 min-w-0">
                     <div className="w-10 h-10 bg-accent/10 rounded-full flex items-center justify-center text-accent font-bold text-sm flex-shrink-0">
                      {initial}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">{activity.action.replace(/_/g, ' ')}</p>
                      <p className="text-xs text-gray-500 truncate mb-0.5">{activity.details}</p>
                      <p className="text-xs font-medium text-accent/80 truncate">
                        Target: {targetName}
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 flex-shrink-0">
                    <div className="flex flex-col items-end">
                      <span className="text-[10px] text-gray-400 font-medium">
                        {new Date(activity.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
            title="Go Back"
          >
            <ArrowLeft size={28} weight="bold" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Activity Log</h1>
            <p className="text-gray-500 mt-1">Track evaluations and final decisions across all reviewers.</p>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="relative flex-1">
          <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input 
            type="text" 
            placeholder="Search by applicant, reviewer, or scholarship..." 
            className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 transition-shadow text-sm"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        {/* Type Filter */}
        <div className="relative min-w-[200px]">
          <Funnel className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <select 
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 appearance-none text-sm font-medium text-gray-700 cursor-pointer"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
          >
            <option value="ALL">All Activities</option>
            <option value="EVALUATION">Evaluations Only</option>
            <option value="DECISION">Final Decisions Only</option>
            <option value="ACCOUNT_UPDATE">Account Updates</option>
          </select>
        </div>

        {/* Date Filter */}
        <div className="relative min-w-[150px]">
          <CalendarBlank className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <select 
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 appearance-none text-sm font-medium text-gray-700 cursor-pointer"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          >
            <option value="ALL">All Time</option>
            <option value="TODAY">Today</option>
            <option value="WEEK">This Week</option>
            <option value="MONTH">This Month</option>
            <option value="YEAR">This Year</option>
          </select>
        </div>

        {/* Ownership Filter - Hidden for Super Admin */}
        {user?.role !== 'SUPER_ADMIN' && (
          <div className="relative min-w-[200px]">
            <Users className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
            <select 
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent/50 appearance-none text-sm font-medium text-gray-700 cursor-pointer"
              value={ownershipFilter}
              onChange={(e) => setOwnershipFilter(e.target.value)}
            >
              <option value="BOTH">Show All</option>
              <option value="MINE">My Activity</option>
              {user?.role === 'REVIEWER' && <option value="OTHERS">Other Reviewers' Activity</option>}
              {user?.role === 'ADMIN' && <option value="SUPER_ADMIN">Super Admin Activity</option>}
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <LoadingSpinner text="Loading activities..." />
      ) : (
        <div className={`grid grid-cols-1 ${ownershipFilter === 'BOTH' ? 'lg:grid-cols-2' : ''} gap-6 items-start`}>
          {(ownershipFilter === 'BOTH' || ownershipFilter === 'MINE') && (
            <ActivityList 
              title="My Activity" 
              icon={Star} 
              items={myActivities} 
              emptyMessage="You haven't made any evaluations or decisions yet." 
            />
          )}
          {user?.role === 'REVIEWER' && (ownershipFilter === 'BOTH' || ownershipFilter === 'OTHERS') && (
            <ActivityList 
              title="Other Reviewers' Activity"
              icon={Users} 
              items={otherActivities} 
              emptyMessage="No activity found from other reviewers matching your criteria." 
            />
          )}
          {user?.role === 'ADMIN' && (ownershipFilter === 'BOTH' || ownershipFilter === 'SUPER_ADMIN') && (
            <SystemActivityList 
              title="Super Admin Activity"
              icon={ShieldStar} 
              items={filteredSystemActivities} 
              emptyMessage="No super admin activity found matching your criteria." 
            />
          )}
        </div>
      )}
    </div>
  );
};

export default LogActivity;
