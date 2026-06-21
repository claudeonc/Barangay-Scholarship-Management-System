import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import client from '../../api/client';
import { 
  FileTextIcon as FileText, 
  CheckCircleIcon as CheckCircle, 
  ArrowLeftIcon as ArrowLeft,
  CaretDownIcon as CaretDown,
  UserCircleIcon as UserCircle,
  StarIcon as Star
} from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getIncomeRangeLabel } from '../../constants/income';

const ApplicationReview = () => {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const { user } = useAuth();

  const [application, setApplication] = useState(null);
  const [myReview, setMyReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Review Form State
  const [score, setScore] = useState('');
  const [remarks, setRemarks] = useState('');
  const [statusOverride, setStatusOverride] = useState('');
  const [showEvaluationDetails, setShowEvaluationDetails] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [nextApplicationId, setNextApplicationId] = useState(null);

  // ResizeObserver for Final Decision container
  const containerRef = useRef(null);
  const [isShortContainer, setIsShortContainer] = useState(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver(entries => {
      for (let entry of entries) {
        // If content height is less than 180px, it's too short for the 3 stacked buttons
        if (entry.contentRect.height < 180) {
          setIsShortContainer(true);
        } else {
          setIsShortContainer(false);
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const fetchApplication = async () => {
      try {
        const res = await client.get(`/applications/${applicationId}`);
        setApplication(res.data);
        
        if (res.data.reviews && user) {
          const review = res.data.reviews.find(r => r.reviewerId === user.id);
          if (review) {
            setMyReview(review);
            setScore(review.totalScore || '');
            setRemarks(review.comments || '');
          }
        }
        
        try {
          const queueRes = await client.get('/reviews/queue');
          const nextApp = queueRes.data.find(app => app.scholarshipId === res.data.scholarshipId && app.id !== res.data.id && (app.status === 'SUBMITTED' || app.status === 'UNDER_REVIEW'));
          if (nextApp) setNextApplicationId(nextApp.id);
        } catch (qErr) {
          console.error('Could not fetch queue', qErr);
        }
      } catch (err) {
        console.error(err);
        addToast('Failed to load application', 'error');
        navigate('/reviewer/dashboard');
      } finally {
        setLoading(false);
      }
    };
    fetchApplication();
  }, [applicationId, navigate]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await client.post(`/reviews/${applicationId}`, {
        score,
        remarks
      });
      addToast('Review saved successfully.', 'success');
      // Refresh
      const res = await client.get(`/applications/${applicationId}`);
      setApplication(res.data);
      if (res.data.reviews && user) {
        const review = res.data.reviews.find(r => r.reviewerId === user.id);
        if (review) {
          setMyReview(review);
          setScore(review.totalScore || '');
          setRemarks(review.comments || '');
        }
      }
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to save review', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = () => {
    if (!statusOverride) return;
    setShowConfirmModal(true);
  };

  const confirmStatusUpdate = async () => {
    setShowConfirmModal(false);
    try {
      await client.put(`/reviews/${applicationId}/status`, {
        status: statusOverride,
        remarks: 'Status updated by reviewer'
      });
      
      setApplication(prev => ({ ...prev, status: statusOverride }));
      setShowSuccessModal(true);
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to update status', 'error');
    }
  };

  if (loading) return <LoadingSpinner text="Loading application data..." />;
  if (!application) return null;

  const { profile } = application.applicant;
  const otherReviews = application.reviews?.filter(r => {
    if (r.reviewerId === Number(user?.id)) return false;
    if (user?.role === 'ADMIN') {
      return r.reviewer?.role === 'ADMIN';
    }
    return true;
  }) || [];

  return (
    <>
      <div className="max-w-6xl mx-auto pb-12 space-y-6">
      <div className="flex justify-between items-end">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
            title="Go Back"
          >
            <ArrowLeft size={28} weight="bold" />
          </button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Application Review</h1>
            <p className="text-gray-500 mt-1">{application.scholarship.name} - Ref #{application.id}</p>
          </div>
        </div>
        <div className="flex justify-center gap-6 bg-white h-15 w-92 px-4 py-2 rounded-xl shadow-sm border border-gray-100 flex items-center gap-3">
          <span className="text-l text-gray-500">Current Status:</span>
          <span className="font-bold text-l text-gray-900 bg-gray-100 px-3 py-1 rounded-lg">{application.status}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column: Details & Docs */}
        <div className="lg:col-span-2 space-y-6">

          {/* Applicant Profile */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-gray-900">Applicant Profile</h3>
              <span className="text-xs text-gray-400 font-mono">DB check: gwa={profile?.gwa}, income={profile?.monthlyIncome}</span>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 gap-y-4 gap-x-8">
                <div>
                  <p className="text-sm text-gray-500">Full Name</p>
                  <p className="font-medium">{profile?.lastName}, {profile?.firstName} {profile?.middleName}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Contact</p>
                  <p className="font-medium">{application.applicant.email}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">School / Course</p>
                  <p className="font-medium">{profile?.currentSchool} - {profile?.course}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">GWA</p>
                  <p className="font-medium text-accent">
                    {profile?.gwa ? Number(profile.gwa).toFixed(2) : 'Not Specified'}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Monthly Income</p>
                  <p className="font-medium text-green-600">
                    {getIncomeRangeLabel(profile?.monthlyIncome)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Siblings</p>
                  <p className="font-medium">{profile?.numberOfSiblings}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Documents */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-100">
              <h3 className="font-bold text-gray-900">Submitted Documents</h3>
            </div>
            <ul className="divide-y divide-gray-100">
              {(() => {
                const appDocs = application.documents || [];
                const profileDocs = application.applicant?.profile?.documents || [];
                // Merge, prioritizing application documents
                const docMap = new Map();
                profileDocs.forEach(d => docMap.set(d.documentType, d));
                appDocs.forEach(d => docMap.set(d.documentType, d));
                const combinedDocs = Array.from(docMap.values());

                if (combinedDocs.length === 0) {
                  return <li className="p-6 text-gray-500 text-center">No documents uploaded.</li>;
                }

                return combinedDocs.map(doc => (
                  <li key={doc.id || doc.documentType} className="p-6 flex justify-between items-center hover:bg-gray-50 transition-colors">
                    <div className="flex items-center">
                      <FileText className="w-8 h-8 text-red-500 mr-4" />
                      <div>
                        <p className="font-medium text-gray-900">{doc.documentType.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-gray-500">Uploaded on {new Date(doc.createdAt || doc.uploadedAt || Date.now()).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <a
                      href={`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}${doc.fileUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="px-4 py-2 bg-accent/5 text-text-primary rounded-lg text-sm font-medium hover:bg-accent/10 transition-colors"
                    >
                      View Document
                    </a>
                  </li>
                ));
              })()}
            </ul>
          </div>
        </div>

        {/* Right Column: Evaluation Form */}
        <div className="flex flex-col h-full space-y-6">
          <div className="bg-white rounded-2xl shadow-lg border border-accent/10 flex-1 flex flex-col sticky top-24 z-10 overflow-hidden">
            <div className="px-6 py-4 bg-accent text-white flex-shrink-0">
              <h3 className="font-bold">Evaluation & Scoring</h3>
            </div>
            {myReview ? (
              <div className="p-6 space-y-5 flex-1 flex flex-col justify-center min-h-0">
                {!showEvaluationDetails && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-5 flex flex-col items-center justify-center text-center gap-3 h-[160px]">
                    <CheckCircle className="w-10 h-10 text-green-600 flex-shrink-0" weight="fill" />
                    <div>
                      <h4 className="text-green-800 font-bold text-lg">Evaluation Completed</h4>
                      <p className="text-sm text-green-700 mt-1">
                        You have already evaluated this application.
                      </p>
                    </div>
                  </div>
                )}
                {showEvaluationDetails ? (
                  <>
                    <div className="border border-gray-100 rounded-xl p-4 bg-gray-50 h-[160px] overflow-y-auto space-y-3 pr-2">
                      <div>
                        <p className="text-sm text-gray-500 mb-0.5">Score</p>
                        <p className="font-bold text-gray-900">{myReview.totalScore}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-0.5">Remarks</p>
                        <p className="text-gray-900 whitespace-pre-wrap break-words text-sm">{myReview.comments || 'No remarks provided.'}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEvaluationDetails(false)}
                      className="w-full py-2.5 bg-gray-200 text-gray-800 font-bold rounded-xl hover:bg-gray-300 transition-colors"
                    >
                      Hide Details
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowEvaluationDetails(true)}
                    className="w-full py-2.5 bg-accent text-white font-bold rounded-xl hover:bg-accent-hover transition-colors"
                  >
                    View Evaluation
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="p-6 space-y-5 flex-1 flex flex-col">
                <div className="flex-shrink-0">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Score (0-100)</label>
                  <input
                    type="number"
                    min="0" max="100"
                    value={score}
                    onChange={(e) => setScore(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 focus:border-accent/50"
                    required
                  />
                </div>

                <div className="flex-1 flex flex-col min-h-[120px]">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                  <textarea
                    rows="4"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="flex-1 w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 focus:border-accent/50 resize-none"
                    placeholder="Private notes regarding this application..."
                  ></textarea>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent-hover transition-colors disabled:bg-accent/50"
                >
                  {submitting ? 'Saving...' : 'Save Evaluation'}
                </button>
              </form>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-900 overflow-hidden flex-shrink-0 mt-auto">
            <div className="px-6 py-4 bg-gray-900 text-white">
              <h3 className="font-bold">Final Decision</h3>
            </div>
            <div className="p-6">
              {['APPROVED', 'REJECTED', 'WAITLISTED', 'NEEDS_REVISION', 'SHORTLISTED', 'DISBURSED'].includes(application.status) ? (
                <div className={`border rounded-xl p-4 flex items-start gap-3 ${
                  application.status === 'APPROVED' || application.status === 'DISBURSED' ? 'bg-green-50 border-green-200 text-green-800' :
                  application.status === 'REJECTED' ? 'bg-red-50 border-red-200 text-red-800' :
                  'bg-yellow-50 border-yellow-200 text-yellow-800'
                }`}>
                  <CheckCircle className={`w-6 h-6 flex-shrink-0 mt-0.5 ${
                    application.status === 'APPROVED' || application.status === 'DISBURSED' ? 'text-green-600' :
                    application.status === 'REJECTED' ? 'text-red-600' :
                    'text-yellow-600'
                  }`} weight="fill" />
                  <div>
                    <h4 className="font-bold">Decision Reached</h4>
                    <p className="text-sm mt-1 opacity-90">
                      This application has been <strong>{application.status}</strong>.
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  {/* 3 Boxes for larger screens - hidden if not evaluated or container is too short */}
                  <div className={`${(!myReview || isShortContainer) ? 'hidden' : 'hidden xl:flex'} flex-col gap-3`}>
                    <button
                      type="button"
                      onClick={() => setStatusOverride(statusOverride === 'APPROVED' ? '' : 'APPROVED')}
                      className={`py-2.5 px-3 rounded-xl font-bold border transition-colors ${
                        statusOverride === 'APPROVED' ? 'bg-green-100 border-green-500 text-green-800' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusOverride(statusOverride === 'SHORTLISTED' ? '' : 'SHORTLISTED')}
                      className={`py-2.5 px-3 rounded-xl font-bold border transition-colors ${
                        statusOverride === 'SHORTLISTED' ? 'bg-yellow-100 border-yellow-500 text-yellow-800' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      Shortlist
                    </button>
                    <button
                      type="button"
                      onClick={() => setStatusOverride(statusOverride === 'REJECTED' ? '' : 'REJECTED')}
                      className={`py-2.5 px-3 rounded-xl font-bold border transition-colors ${
                        statusOverride === 'REJECTED' ? 'bg-red-100 border-red-500 text-red-800' : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      Reject
                    </button>
                  </div>

                  {/* Dropdown fallback for smaller screens OR short containers OR not yet evaluated */}
                  <div className={`relative ${(!myReview || isShortContainer) ? 'block' : 'xl:hidden'}`}>
                    <select
                      value={statusOverride}
                      onChange={(e) => setStatusOverride(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 focus:border-accent/50 appearance-none pr-10"
                    >
                      <option value="">Select final status...</option>
                      <option value="APPROVED">Approve</option>
                      <option value="SHORTLISTED">Shortlist</option>
                      <option value="REJECTED">Reject</option>
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                      <CaretDown weight="bold" />
                    </div>
                  </div>

                  <button
                    onClick={handleStatusUpdate}
                    disabled={!statusOverride}
                    className="w-full py-3 font-bold text-lg bg-gray-900 text-white rounded-xl hover:bg-black transition-colors disabled:bg-gray-300 mt-6"
                  >
                    Update Application Status
                  </button>
                </>
              )}
            </div>
          </div>

        </div>

      </div>

      {/* Other Reviewers' Evaluations - Moved below the grid */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200 bg-gray-100">
          <h3 className="font-bold text-gray-900">{user?.role === 'ADMIN' ? "Other Admins' Evaluations" : "Other Reviewers' Evaluations"}</h3>
        </div>
        <div className="p-6 bg-gray-50/50">
          {otherReviews.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-gray-400">
              <UserCircle weight="light" className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-sm">No other {user?.role === 'ADMIN' ? 'admins' : 'reviewers'} have evaluated this application yet.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {otherReviews.map((rev) => {
                const revProfile = rev.reviewer?.profile;
                const revName = revProfile ? `${revProfile.firstName} ${revProfile.lastName}` : `Reviewer #${rev.reviewerId}`;
                return (
                  <div key={rev.id} className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent">
                          <UserCircle weight="fill" className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900 text-sm leading-tight">{revName}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{rev.reviewer?.role === 'ADMIN' ? 'Admin' : 'Reviewer'}</p>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-700 rounded-full font-bold border border-green-200">
                          <Star weight="fill" className="w-3.5 h-3.5" />
                          <span className="text-sm">{rev.totalScore}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-100">
                      <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Remarks</p>
                      <p className="text-sm text-gray-700 whitespace-pre-wrap break-words leading-relaxed">
                        {rev.comments || <span className="italic text-gray-400">No remarks provided.</span>}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
          {showConfirmModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl text-center">
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Confirm Decision</h3>
            <p className="text-gray-600 mb-8 leading-relaxed">
              Are you sure you want to mark this application as <span className="font-bold text-gray-900">{statusOverride}</span>?<br/><br/>This action will finalize the decision.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={confirmStatusUpdate}
                className="w-full py-3 bg-gray-900 text-white font-bold rounded-xl hover:bg-black transition-colors"
              >
                Yes, Finalize Decision
              </button>
              <button
                onClick={() => setShowConfirmModal(false)}
                className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-600" weight="fill" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">Decision Complete!</h3>
            <p className="text-gray-600 mb-6">
              The application has been successfully marked as <span className="font-bold text-gray-900">{statusOverride}</span>.
            </p>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3">Choose where to proceed</p>
            <div className="flex flex-col gap-3">
              {nextApplicationId && (
                <button
                  onClick={() => {
                    setShowSuccessModal(false);
                    // Force full refresh to clear states for the new application
                    window.location.href = `/reviewer/applications/${nextApplicationId}`;
                  }}
                  className="w-full py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent-hover transition-colors"
                >
                  Review Next Applicant
                </button>
              )}
              <button
                onClick={() => navigate(`/reviewer/applications/scholarship/${application.scholarship.id}`)}
                className="w-full py-3 bg-gray-100 text-gray-700 font-bold rounded-xl hover:bg-gray-200 transition-colors truncate px-4"
                title={`Return to ${application.scholarship.name}`}
              >
                Return to {application.scholarship.name}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ApplicationReview;
