import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { CheckIcon as Check, ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react';

const ApplicationForm = () => {
  const { scholarshipId, applicationId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [appData, setAppData] = useState(null);
  const [step, setStep] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [profileIncomplete, setProfileIncomplete] = useState(false);

  useEffect(() => {
    const initializeApplication = async () => {
      try {
        try {
          const profileRes = await client.get('/profile/me');
          const p = profileRes.data;
          if (!p || !p.firstName || !p.lastName || !p.birthDate || !p.address || !p.monthlyIncome || !p.currentSchool || !p.gwa) {
            setProfileIncomplete(true);
          }
        } catch (profileErr) {
          setProfileIncomplete(true);
        }

        let appRes;
        if (applicationId) {
          appRes = await client.get(`/applications/${applicationId}`);
        } else if (scholarshipId) {
          appRes = await client.post(`/applications/${scholarshipId}`);
          navigate(`/applicant/applications/${appRes.data.id}/edit`, { replace: true });
        }
        setAppData(appRes.data);
      } catch (err) {
        console.error(err);
        alert(err.response?.data?.message || 'Error loading application');
        navigate('/scholarships');
      } finally {
        setLoading(false);
      }
    };
    initializeApplication();
  }, [scholarshipId, applicationId, navigate]);

  const handleFileUpload = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    setUploading(true);
    try {
      await client.post(`/applications/${appData.id}/documents`, formData);
      // Refresh app data to see new document
      const appRes = await client.get(`/applications/${appData.id}`);
      setAppData(appRes.data);
    } catch (err) {
      alert(err.response?.data?.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      await client.post(`/applications/${appData.id}/submit`);
      navigate('/applicant/applications');
    } catch (err) {
      alert(err.response?.data?.message || 'Submission failed');
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Initializing your application...</div>;

  if (!appData) return null;

  if (appData.status && appData.status !== 'DRAFT') {
    return (
      <div className="max-w-3xl mx-auto pb-12 pt-12 text-center">
        <div className="bg-white p-10 rounded-2xl shadow-sm border border-gray-100 flex flex-col items-center">
          <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mb-6">
            <Check weight="bold" className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Application Already Submitted</h2>
          <p className="text-gray-500 mb-8 max-w-md">
            You have already submitted an application for <strong>{appData.scholarship?.name}</strong>. Only one application per scholarship is allowed.
          </p>
          <button 
            onClick={() => navigate('/applicant/applications')}
            className="px-8 py-3 bg-accent text-white font-semibold rounded-xl hover:bg-accent-hover transition-colors shadow-sm"
          >
            View My Applications
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto pb-12">
      <div className="mb-8 border-b border-gray-100 pb-6 flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Applying for: {appData.scholarship?.name}</h1>
          <p className="text-gray-500">Please complete all steps to submit your application.</p>
        </div>
      </div>

      <div className="flex mb-8">
        <div 
          onClick={() => setStep(1)}
          className={`flex-1 border-b-2 pb-4 text-center cursor-pointer transition-colors hover:text-gray-700 ${step === 1 ? 'border-accent text-accent font-bold' : 'border-gray-200 text-gray-500'}`}
        >
          1. Profile Verification
        </div>
        <div 
          onClick={() => { if (!profileIncomplete) setStep(2); }}
          className={`flex-1 border-b-2 pb-4 text-center transition-colors ${profileIncomplete ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:text-gray-700'} ${step === 2 ? 'border-accent text-accent font-bold' : 'border-gray-200 text-gray-500'}`}
        >
          2. Document Uploads
        </div>
        <div 
          onClick={() => { if (!profileIncomplete) setStep(3); }}
          className={`flex-1 border-b-2 pb-4 text-center transition-colors ${profileIncomplete ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:text-gray-700'} ${step === 3 ? 'border-accent text-accent font-bold' : 'border-gray-200 text-gray-500'}`}
        >
          3. Review & Submit
        </div>
      </div>

      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100">
        {step === 1 && (
          <div>
            <h2 className="text-xl font-bold mb-4 text-gray-900">Step 1: Profile Verification</h2>
            <p className="text-gray-600 mb-6">We will use your current profile data for this application. Please ensure your profile is up to date before proceeding.</p>
            <div className="bg-accent/5 p-4 rounded-xl mb-6">
              <p className="text-sm text-text-primary">
                {profileIncomplete && <span className="font-bold">Your profile is incomplete. </span>}
                If you need to make changes, please go to the <a href="/applicant/profile" target="_blank" rel="noreferrer" className="font-bold underline">Profile Setup</a> page, update your info, and then come back.
              </p>
            </div>
            <button 
              onClick={() => setStep(2)} 
              disabled={profileIncomplete}
              className="w-full py-3 bg-accent text-white rounded-xl font-semibold hover:bg-accent-hover transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              My Profile is Accurate &rarr;
            </button>
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="text-xl font-bold mb-4 text-gray-900">Step 2: Upload Documents</h2>
            <p className="text-gray-600 mb-6">Please upload the required documents for this scholarship. Allowed formats: PDF, JPG, PNG (Max 5MB).</p>
            
            <div className="space-y-6">
              {['BIRTH_CERTIFICATE', 'REPORT_CARD', 'INCOME_TAX_RETURN', 'RESIDENCY_CERTIFICATE'].map((docType) => {
                const existingDoc = appData.documents?.find(d => d.documentType === docType);
                return (
                  <div key={docType} className="border border-gray-200 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                      <h4 className="font-bold text-gray-900">{docType.replace(/_/g, ' ')}</h4>
                      <p className="text-sm text-gray-500">{existingDoc ? 'Document uploaded.' : 'Not uploaded yet.'}</p>
                    </div>
                    <div>
                      {existingDoc && (
                        <span className="inline-block mr-4 text-sm text-green-600 font-semibold">✓ Uploaded</span>
                      )}
                      <input 
                        type="file" 
                        id={`file-${docType}`}
                        className="hidden"
                        onChange={(e) => handleFileUpload(e, docType)}
                        disabled={uploading}
                        accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                      />
                      <label 
                        htmlFor={`file-${docType}`}
                        className={`cursor-pointer px-4 py-2 rounded-lg text-sm font-medium transition-colors ${uploading ? 'bg-gray-100 text-gray-400' : 'bg-accent/5 text-text-primary hover:bg-accent/10'}`}
                      >
                        {existingDoc ? 'Replace File' : 'Upload File'}
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-between mt-8">
              <button onClick={() => setStep(1)} className="px-6 py-3 text-gray-600 font-medium hover:bg-gray-50 rounded-xl transition-colors">
                &larr; Back
              </button>
              <button onClick={() => setStep(3)} className="px-6 py-3 bg-accent text-white font-semibold rounded-xl hover:bg-accent-hover transition-colors">
                Next: Review &rarr;
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 className="text-xl font-bold mb-4 text-gray-900">Step 3: Review & Submit</h2>
            <p className="text-gray-600 mb-6">Please review your application carefully. Once submitted, you cannot modify your documents.</p>
            
            <div className="bg-gray-50 p-6 rounded-xl border border-gray-200 mb-6 space-y-4">
              <h3 className="font-bold text-gray-900 border-b border-gray-200 pb-2">Application Checklist</h3>
              <ul className="space-y-2">
                <li className="flex items-center text-gray-700">
                  <Check className="w-5 h-5 text-green-500 mr-2" weight="bold" />
                  Profile Data Included
                </li>
                <li className="flex items-center text-gray-700">
                  <Check className={`w-5 h-5 mr-2 ${appData.documents?.length > 0 ? 'text-green-500' : 'text-red-500'}`} weight="bold" />
                  {appData.documents?.length || 0} Documents Uploaded
                </li>
              </ul>
            </div>

            <div className="flex justify-between mt-8">
              <button onClick={() => setStep(2)} className="px-6 py-3 text-gray-600 font-medium hover:bg-gray-50 rounded-xl transition-colors">
                &larr; Back
              </button>
              <button 
                onClick={handleSubmit} 
                disabled={appData.documents?.length === 0}
                className="px-8 py-3 bg-green-600 text-white font-bold rounded-xl hover:bg-green-700 transition-colors shadow-lg disabled:bg-green-400 disabled:shadow-none"
              >
                Submit Application
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApplicationForm;
