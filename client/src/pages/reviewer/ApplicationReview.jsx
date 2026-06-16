import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { 
  FileTextIcon as FileText, 
  CheckCircleIcon as CheckCircle, 
  ArrowLeftIcon as ArrowLeft,
  CaretDownIcon as CaretDown 
} from '@phosphor-icons/react';
import { useAuth } from '../../context/AuthContext';

const ApplicationReview = () => {
  const { applicationId } = useParams();
  const navigate = useNavigate();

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
      } catch (err) {
        console.error(err);
        alert('Failed to load application');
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
      alert('Review saved successfully.');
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
      alert(err.response?.data?.message || 'Failed to save review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusUpdate = async () => {
    if (!statusOverride) return;
    try {
      await client.put(`/reviews/${applicationId}/status`, {
        status: statusOverride,
        remarks: 'Status updated by reviewer'
      });
      alert(`Status updated to ${statusOverride}`);
      navigate('/reviewer/dashboard');
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update status');
    }
  };

  if (loading) return <div className="p-8 text-center">Loading application data...</div>;
  if (!application) return null;

  const { profile } = application.applicant;
  const otherReviews = application.reviews?.filter(r => r.reviewerId !== Number(user?.id)) || [];

  return (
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
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-100">
              <h3 className="font-bold text-gray-900">Applicant Profile</h3>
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
                  <p className="font-medium text-accent">{profile?.gwa}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Monthly Income</p>
                  <p className="font-medium text-green-600">₱{profile?.monthlyIncome?.toLocaleString()}</p>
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
              {application.documents.length === 0 ? (
                <li className="p-6 text-gray-500 text-center">No documents uploaded.</li>
              ) : (
                application.documents.map(doc => (
                  <li key={doc.id} className="p-6 flex justify-between items-center hover:bg-gray-50 transition-colors">
                    <div className="flex items-center">
                      <FileText className="w-8 h-8 text-red-500 mr-4" />
                      <div>
                        <p className="font-medium text-gray-900">{doc.documentType.replace(/_/g, ' ')}</p>
                        <p className="text-xs text-gray-500">Uploaded on {new Date(doc.createdAt).toLocaleDateString()}</p>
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
                ))
              )}
            </ul>
          </div>
        </div>

        {/* Right Column: Evaluation Form */}
        <div className="flex flex-col justify-between space-y-6">
          <div className="bg-white rounded-2xl shadow-lg border border-accent/10 overflow-hidden sticky top-24">
            <div className="px-6 py-4 bg-accent text-white">
              <h3 className="font-bold">Evaluation & Scoring</h3>
            </div>
            {myReview ? (
              <div className="p-6 space-y-5">
                {!showEvaluationDetails && (
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 flex items-start gap-3">
                    <CheckCircle className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" weight="fill" />
                    <div>
                      <h4 className="text-green-800 font-bold">Evaluation Completed</h4>
                      <p className="text-sm text-green-700 mt-1">
                        You have already evaluated this application.
                      </p>
                    </div>
                  </div>
                )}
                {showEvaluationDetails ? (
                  <>
                    <div className="space-y-4 border border-gray-100 rounded-xl p-4 bg-gray-50">
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Score</p>
                        <p className="font-bold text-gray-900">{myReview.totalScore}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-500 mb-1">Remarks</p>
                        <p className="text-gray-900 whitespace-pre-wrap">{myReview.comments || 'No remarks provided.'}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEvaluationDetails(false)}
                      className="w-full py-2 bg-gray-200 text-gray-800 font-bold rounded-xl hover:bg-gray-300 transition-colors"
                    >
                      Hide Details
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowEvaluationDetails(true)}
                    className="w-full py-3 bg-accent text-white font-bold rounded-xl hover:bg-accent-hover transition-colors"
                  >
                    View Evaluation
                  </button>
                )}
              </div>
            ) : (
              <form onSubmit={handleReviewSubmit} className="p-6 space-y-5">
                <div>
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

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
                  <textarea
                    rows="4"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-accent/50 focus:border-accent/50 resize-none"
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

          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-100">
              <h3 className="font-bold text-gray-900">Other Reviewers' Evaluations</h3>
            </div>
            <div className="p-6 space-y-4">
              {otherReviews.length === 0 ? (
                <p className="text-gray-500 text-sm text-center py-4">No other reviewers have evaluated this application yet.</p>
              ) : (
                otherReviews.map((rev) => {
                  const revProfile = rev.reviewer?.profile;
                  const revName = revProfile ? `${revProfile.firstName} ${revProfile.lastName}` : `Reviewer #${rev.reviewerId}`;
                  return (
                    <div key={rev.id} className="border border-gray-100 rounded-xl p-4 bg-gray-50">
                      <div className="flex justify-between items-center mb-2">
                        <p className="font-bold text-gray-900 text-sm">{revName}</p>
                        <span className="px-2 py-1 bg-accent/10 text-accent rounded-lg text-xs font-bold">
                          Score: {rev.totalScore}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 whitespace-pre-wrap">{rev.comments || 'No remarks provided.'}</p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-gray-900 overflow-hidden">
            <div className="px-6 py-4 bg-gray-900 text-white">
              <h3 className="font-bold">Final Decision</h3>
            </div>
            <div className="p-6 space-y-4">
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
                  <div className="relative">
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
                    className="w-full py-2 bg-gray-900 text-white rounded-xl hover:bg-black transition-colors disabled:bg-gray-300"
                  >
                    Update Application Status
                  </button>
                </>
              )}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default ApplicationReview;
