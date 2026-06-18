import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import client from '../../api/client';
import { CheckIcon as Check, ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react';

const StatusTracker = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [history, setHistory] = useState([]);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);

  // Poll for updates every 10 seconds to simulate real-time
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [appRes, histRes] = await Promise.all([
          client.get(`/applications/${id}`),
          client.get(`/applications/${id}/history`)
        ]);
        setApplication(appRes.data);
        setHistory(histRes.data);
      } catch (err) {
        console.error('Failed to fetch tracking data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [id]);

  const STAGES = [
    { key: 'DRAFT', label: 'Draft Started' },
    { key: 'SUBMITTED', label: 'Application Submitted' },
    { key: 'UNDER_REVIEW', label: 'Under Review' },
    { key: 'APPROVED', label: 'Approved (or Rejected/Waitlisted)' },
    { key: 'DISBURSED', label: 'Funds Disbursed' }
  ];

  if (loading) return <LoadingSpinner text="Loading tracker..." />;
  if (!application) return <div className="p-8 text-center text-red-500">Application not found</div>;

  const currentStatusIndex = STAGES.findIndex(s => 
    s.key === application.status || 
    (s.key === 'APPROVED' && ['APPROVED', 'REJECTED', 'WAITLISTED', 'NEEDS_REVISION'].includes(application.status))
  );

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-8 flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Live Status Tracker</h1>
          <p className="text-gray-500 mt-1">
            {application.scholarship.name} - Ref #{application.id}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <div className="relative border-l-2 border-gray-200 ml-4 space-y-12">
          {STAGES.map((stage, index) => {
            const isCompleted = index <= currentStatusIndex;
            const isCurrent = index === currentStatusIndex;
            
            // Find if there's a history record for this stage
            const stageHistory = history.find(h => 
              h.toStatus === stage.key || 
              (stage.key === 'APPROVED' && ['APPROVED', 'REJECTED', 'WAITLISTED', 'NEEDS_REVISION'].includes(h.toStatus))
            );

            return (
              <div key={stage.key} className="relative pl-8">
                {/* Timeline Dot */}
                <span className={`absolute -left-[11px] flex items-center justify-center w-5 h-5 rounded-full ring-8 ring-white ${isCompleted ? (application.status === 'REJECTED' && stage.key === 'APPROVED' ? 'bg-red-500' : 'bg-accent') : 'bg-gray-200'}`}>
                  {isCompleted && (
                    <Check className="w-3 h-3 text-white" weight="bold" />
                  )}
                </span>
                
                {/* Content */}
                <h3 className={`font-bold text-lg ${isCurrent ? 'text-accent' : (isCompleted ? 'text-gray-900' : 'text-gray-400')}`}>
                  {stage.key === 'APPROVED' && application.status === 'REJECTED' ? 'Application Rejected' : 
                   stage.key === 'APPROVED' && application.status === 'WAITLISTED' ? 'Waitlisted' : 
                   stage.label}
                </h3>
                
                {stageHistory && (
                  <p className="text-sm text-gray-500 mt-1">
                    {new Date(stageHistory.changedAt).toLocaleString()}
                  </p>
                )}
                
                {isCurrent && stageHistory?.remarks && (
                  <div className="mt-3 p-4 bg-gray-50 rounded-xl border border-gray-100 text-sm text-gray-700">
                    <strong className="block text-gray-900 mb-1">Remarks:</strong>
                    {stageHistory.remarks}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      
      <div className="mt-8 text-center text-sm text-gray-400 flex items-center justify-center gap-2">
        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
        Live tracking is active
      </div>
    </div>
  );
};

export default StatusTracker;
