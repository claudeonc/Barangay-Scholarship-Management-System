import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import client from '../../api/client';
import { UsersIcon as Users, UserCircleIcon as UserCircle, ShieldCheckIcon as ShieldCheck, GearIcon as Gear } from '@phosphor-icons/react';

const SuperAdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await client.get('/superadmin/stats');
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
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Super Admin</h1>
          <p className="text-gray-500 mt-1">System account management overview</p>
        </div>
        <Link to="/superadmin/accounts" className="px-5 py-2.5 bg-accent text-white rounded-xl font-medium hover:bg-accent-hover shadow-sm transition-colors">
          Manage Accounts
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Total Users</h3>
            <div className="w-10 h-10 rounded-full text-blue-600 flex items-center justify-center">
              <Users className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-gray-900">{stats?.totalUsers || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Applicants</h3>
            <div className="w-10 h-10 rounded-full text-accent flex items-center justify-center">
              <UserCircle className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-gray-900">{stats?.applicants || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Reviewers</h3>
            <div className="w-10 h-10 rounded-full text-yellow-600 flex items-center justify-center">
              <ShieldCheck className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-gray-900">{stats?.reviewers || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Administrators</h3>
            <div className="w-10 h-10 rounded-full text-purple-600 flex items-center justify-center">
              <Gear className="w-10 h-10" />
            </div>
          </div>
          <p className="text-4xl font-extrabold text-gray-900">{stats?.admins || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Active Accounts</h3>
          </div>
          <p className="text-4xl font-extrabold text-green-600">{stats?.activeUsers || 0}</p>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-between h-40">
          <div className="flex items-center justify-between">
            <h3 className="text-gray-500 font-medium">Deactivated</h3>
          </div>
          <p className="text-4xl font-extrabold text-red-500">{stats?.inactiveUsers || 0}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
          <h3 className="font-bold text-gray-900 mb-4">Quick Actions</h3>
          <div className="space-y-3">
            <Link to="/superadmin/accounts" className="block w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-accent/50 hover:bg-accent/5 transition-all font-medium text-gray-700 hover:text-accent-hover">
              + Create New Account
            </Link>
            <Link to="/superadmin/accounts?role=REVIEWER" className="block w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-yellow-500 hover:bg-yellow-50 transition-all font-medium text-gray-700 hover:text-yellow-700">
              View All Reviewers
            </Link>
            <Link to="/superadmin/accounts?role=ADMIN" className="block w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-purple-500 hover:bg-purple-50 transition-all font-medium text-gray-700 hover:text-purple-700">
              View All Admins
            </Link>
          </div>
        </div>
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl shadow-lg p-8 text-white flex flex-col justify-center relative overflow-hidden">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-40 h-40 bg-white opacity-5 rounded-full blur-2xl"></div>
          <h2 className="text-2xl font-bold mb-2 relative z-10">Account Security</h2>
          <p className="text-gray-400 mb-6 relative z-10">Only the Super Admin can create Reviewer and Administrator accounts. Public registration is restricted to Applicants only.</p>
          <div className="flex items-center gap-2 text-green-400 relative z-10 font-medium">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
            System Secured
          </div>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;
