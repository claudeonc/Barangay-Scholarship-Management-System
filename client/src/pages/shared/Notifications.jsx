import { useState, useEffect } from 'react';
import { ArrowLeft, CheckCircle, XCircle, X } from '@phosphor-icons/react';
import { useNavigate, Link } from 'react-router-dom';
import client from '../../api/client';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { useToast } from '../../context/ToastContext';

const Notifications = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingNotifId, setApprovingNotifId] = useState(null);
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchNotifications = async () => {
    try {
      const res = await client.get('/notifications/me');
      setNotifications(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000); // Poll every 15s
    return () => clearInterval(interval);
  }, []);

  const markAsRead = async (id) => {
    try {
      await client.patch(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const handleReject = async (id) => {
    try {
      await client.post(`/notifications/${id}/reject`);
      addToast('Request rejected successfully', 'success');
      fetchNotifications();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to reject request', 'error');
    }
  };

  const handleApprove = async (e) => {
    e.preventDefault();
    if (!password) return;
    setIsSubmitting(true);
    try {
      await client.post(`/notifications/${approvingNotifId}/approve`, { password });
      addToast('Action approved and executed', 'success');
      setApprovingNotifId(null);
      setPassword('');
      fetchNotifications();
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to approve request', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isExpired = (expiresAt) => {
    if (!expiresAt) return false;
    return new Date() > new Date(expiresAt);
  };

  if (loading) return <LoadingSpinner text="Loading notifications..." />;

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="flex items-center gap-4 mb-8">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notifications</h1>
          <p className="mt-2 text-gray-500">Stay updated on your application status and other alerts.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden divide-y divide-gray-100">
        {notifications.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            You have no notifications yet.
          </div>
        ) : (
          notifications.map(notif => (
            <div 
              key={notif.id} 
              className={`p-6 flex items-start gap-4 transition-colors ${notif.isRead ? 'bg-white' : 'bg-accent/5/50'}`}
              onClick={() => !notif.isRead && markAsRead(notif.id)}
            >
              <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${notif.isRead ? 'bg-transparent' : 'bg-accent'}`}></div>
              <div className="flex-1">
                <div className="flex justify-between items-start mb-1">
                  <h4 className={`font-bold ${notif.isRead ? 'text-gray-700' : 'text-gray-900'}`}>{notif.title}</h4>
                  <span className="text-xs text-gray-400 whitespace-nowrap ml-4">
                    {new Date(notif.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="text-sm text-gray-600">
                  {notif.message.split('\n').map((line, index) => {
                    if (line.startsWith('Email to:') || line.startsWith('Role to:') || line.startsWith('Password to:')) {
                      const [label, ...rest] = line.split(':');
                      return (
                        <div key={index} className="flex items-center gap-2 mt-1.5 ml-2">
                          <span className="font-semibold text-gray-700">{label}:</span>
                          <span className="px-2 py-0.5 bg-accent/10 text-accent font-bold rounded-md">{rest.join(':').trim()}</span>
                        </div>
                      );
                    }
                    if (line === 'Changes requested:') {
                      return <div key={index} className="font-medium text-gray-800 mt-3 mb-1">{line}</div>;
                    }
                    return <div key={index} className={line === '' ? 'h-1' : 'mt-1'}>{line}</div>;
                  })}
                </div>
                {notif.link && (
                  <Link to={notif.link} className="inline-block mt-3 text-sm text-accent hover:underline font-medium">
                    View Details
                  </Link>
                )}
                {notif.type === 'APPROVAL_REQUEST' && !notif.isRead && (
                  <div className="mt-4 flex items-center gap-3">
                    {notif.approvalRequest?.status === 'EXPIRED' || isExpired(notif.approvalRequest?.expiresAt) ? (
                      <span className="text-xs font-medium text-red-500 bg-red-50 px-2 py-1 rounded-md">Expired</span>
                    ) : (
                      <>
                        <button
                          onClick={(e) => { e.stopPropagation(); setApprovingNotifId(notif.id); }}
                          className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-hover transition-colors flex items-center gap-1.5"
                        >
                          <CheckCircle weight="bold" size={18} /> Approve
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleReject(notif.id); }}
                          className="px-4 py-2 bg-red-50 text-red-700 rounded-lg text-sm font-medium hover:bg-red-100 transition-colors flex items-center gap-1.5"
                        >
                          <XCircle weight="bold" size={18} /> Reject
                        </button>
                      </>
                    )}
                  </div>
                )}
                {notif.type === 'APPROVAL_REQUEST' && notif.isRead && (
                  <div className="mt-4 inline-flex px-3 py-1 bg-gray-100 text-gray-600 rounded-lg text-xs font-medium border border-gray-200">
                    Request resolved
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Password Modal for Approval */}
      {approvingNotifId && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setApprovingNotifId(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold text-gray-900">Confirm Approval</h3>
              <button onClick={() => setApprovingNotifId(null)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <p className="text-sm text-gray-600 mb-6">Please enter your password to confirm and execute this action.</p>
            <form onSubmit={handleApprove} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                <input 
                  type="password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)} 
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 focus:border-accent/50 outline-none" 
                  required 
                  autoFocus
                />
              </div>
              <button 
                type="submit" 
                disabled={isSubmitting} 
                className="w-full py-2.5 bg-accent text-white rounded-xl font-semibold hover:bg-accent-hover transition-colors disabled:opacity-70 flex items-center justify-center"
              >
                {isSubmitting ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : 'Confirm Approval'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Notifications;
