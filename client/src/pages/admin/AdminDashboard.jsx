import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import client from '../../api/client';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { UsersIcon as Users, FileTextIcon as FileText, CheckCircleIcon as CheckCircle, GraduationCapIcon as GraduationCap } from '@phosphor-icons/react';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await client.get('/admin/stats');
        setStats(res.data);
      } catch (err) {
        console.error('Failed to fetch stats', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-gray-900">Admin Overview</h1>
        <div className="flex gap-3">
          <Link to="/admin/scholarships" className="px-4 py-2 bg-white border border-gray-200 text-gray-700 rounded-xl font-medium hover:bg-gray-50 transition-colors">
            Manage Scholarships
          </Link>
          <Link to="/admin/disbursements" className="px-4 py-2 bg-accent text-white rounded-xl font-medium hover:bg-accent-hover shadow-sm transition-colors">
            Disbursements
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Total Applicants</h3>
            <div className="w-10 h-10 rounded-full text-blue-700 flex items-center justify-center">
              <Users className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-gray-900">{stats?.totalApplicants || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Total Applications</h3>
            <div className="w-10 h-10 rounded-full text-accent flex items-center justify-center">
              <FileText className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-gray-900">{stats?.totalApplications || 0}</p>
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
            <h3 className="text-gray-500 font-medium">Scholarships</h3>
            <div className="w-10 h-10 rounded-full text-yellow-600 flex items-center justify-center">
              <GraduationCap className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-gray-900">{stats?.totalScholarships || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Link to="/admin/scholarships" className="block w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-accent/50 hover:bg-accent/5 transition-all font-medium text-gray-700 hover:text-accent-hover">
              + Create New Scholarship
            </Link>
            <Link to="/admin/disbursements" className="block w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-green-500 hover:bg-green-50 transition-all font-medium text-gray-700 hover:text-green-700">
              Release Funds to Approved Applicants
            </Link>
            <Link to="/reviewer/dashboard" className="block w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-accent/50 hover:bg-accent/5 transition-all font-medium text-gray-700 hover:text-accent-hover">
              Access Reviewer Queue
            </Link>
          </div>
        </div>
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl shadow-lg p-8 text-white flex flex-col justify-center relative overflow-hidden">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-white opacity-5 rounded-full blur-2xl"></div>
          <h2 className="text-2xl font-bold mb-2 relative z-10">System Health</h2>
          <p className="text-gray-400 mb-6 relative z-10">All systems are operational. Database connection is stable and secure.</p>
          <div className="flex items-center gap-2 text-green-400 relative z-10 font-medium">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
            Online
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
