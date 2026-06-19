import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../../api/client';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import { CheckIcon as Check, ArrowLeft, FileText, MinusCircle, Prohibit } from '@phosphor-icons/react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

const AcademicMonitoring = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const { showConfirm } = useConfirm();
  const [atRiskScholars, setAtRiskScholars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingAction, setProcessingAction] = useState({ id: null, type: null });

  const fetchAtRisk = async () => {
    try {
      const res = await client.get('/grades/at-risk');
      setAtRiskScholars(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAtRisk();
  }, []);

  const handleDismiss = async (id) => {
    const confirmed = await showConfirm('Are you sure you want to dismiss this flag? The scholar will no longer appear on this list.');
    if (!confirmed) return;
    
    setProcessingAction({ id, type: 'dismiss' });
    try {
      await client.patch(`/grades/${id}/dismiss`);
      setAtRiskScholars(prev => prev.filter(record => record.id !== id));
      addToast('Flag dismissed successfully.', 'success');
    } catch (err) {
      addToast('Failed to dismiss flag', 'error');
    } finally {
      setProcessingAction({ id: null, type: null });
    }
  };

  const handleRevoke = async (id) => {
    const confirmed = await showConfirm('Are you sure you want to revoke this scholarship? This action cannot be undone.');
    if (!confirmed) return;
    
    setProcessingAction({ id, type: 'revoke' });
    try {
      await client.patch(`/grades/${id}/revoke`);
      setAtRiskScholars(prev => prev.filter(record => record.id !== id));
      addToast('Scholarship revoked successfully.', 'success');
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to revoke scholarship', 'error');
    } finally {
      setProcessingAction({ id: null, type: null });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Academic Monitoring</h1>
          <p className="text-gray-500 mt-1">Track scholars who have fallen below the minimum grade requirements.</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900 flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span>
            At-Risk Flagged Scholars
          </h2>
          <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-sm font-bold">
            {atRiskScholars.length} Action Needed
          </span>
        </div>

        {loading ? (
          <LoadingSpinner text="Loading flagged records..." />
        ) : atRiskScholars.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8" weight="bold" />
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-1">Excellent Standing</h3>
            <p className="text-gray-500">There are no scholars currently flagged for academic risk.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-100 border-b border-gray-200">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Scholar</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Scholarship</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Semester</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Reported GWA</th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Minimum Required</th>
                  <th scope="col" className="px-6 py-3 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {atRiskScholars.map((record) => {
                  const applicant = record.application.applicant;
                  const profile = applicant.profile;
                  const minGwa = record.application.scholarship.criteria?.minGwa || 2.5;

                  return (
                    <tr key={record.id} className="hover:bg-red-50/30 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">
                          {profile ? `${profile.lastName}, ${profile.firstName}` : applicant.email}
                        </div>
                        <div className="text-sm text-gray-500">{applicant.email}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{record.application.scholarship.name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.semester}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-red-600 font-black text-lg">{record.gwa.toFixed(2)}</span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 font-medium">
                        {minGwa.toFixed(2)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center text-sm font-medium">
                        <div className="flex items-center justify-center gap-2">
                          {record.fileUrl && (
                            <a 
                              href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${record.fileUrl}`} 
                              target="_blank" 
                              rel="noreferrer"
                              className="p-2 text-accent hover:bg-accent/10 rounded-lg transition-colors"
                              title="View Card"
                            >
                              <FileText size={20} weight="bold" />
                            </a>
                          )}
                          <button 
                            onClick={() => handleDismiss(record.id)}
                            disabled={processingAction.id === record.id}
                            className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
                            title="Dismiss Flag"
                          >
                            {processingAction.id === record.id && processingAction.type === 'dismiss' ? (
                              <Spinner className="animate-spin" size={20} weight="bold" />
                            ) : (
                              <MinusCircle size={20} weight="bold" />
                            )}
                          </button>
                          <button 
                            onClick={() => handleRevoke(record.id)}
                            disabled={processingAction.id === record.id}
                            className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                            title="Revoke Scholarship"
                          >
                            {processingAction.id === record.id && processingAction.type === 'revoke' ? (
                              <Spinner className="animate-spin" size={20} weight="bold" />
                            ) : (
                              <Prohibit size={20} weight="bold" />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AcademicMonitoring;
