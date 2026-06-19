import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import LoadingSpinner from '../../components/shared/LoadingSpinner';
import client from '../../api/client';
import { WarningIcon as Warning, ArrowLeftIcon as ArrowLeft, CaretDownIcon as CaretDown } from '@phosphor-icons/react';
import { useToast } from '../../context/ToastContext';

const GradeSubmission = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [approvedApplications, setApprovedApplications] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    applicationId: '',
    semester: '',
    gwa: '',
    file: null
  });

  const fetchData = async () => {
    try {
      const [appsRes, histRes] = await Promise.all([
        client.get('/applications/my-applications'),
        client.get('/grades/history')
      ]);
      setApprovedApplications(appsRes.data.filter(app => app.status === 'APPROVED' || app.status === 'DISBURSED'));
      setHistory(histRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: files ? files[0] : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.applicationId || !formData.semester || !formData.gwa) {
      addToast('Please fill in all required fields.', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const data = new FormData();
      data.append('applicationId', formData.applicationId);
      data.append('semester', formData.semester);
      data.append('gwa', formData.gwa);
      if (formData.file) {
        data.append('file', formData.file);
      }

      await client.post('/grades', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      addToast('Grades submitted successfully!', 'success');
      setFormData({ applicationId: '', semester: '', gwa: '', file: null });
      fetchData(); // Refresh history
    } catch (err) {
      addToast(err.response?.data?.message || 'Failed to submit grades', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner text="Loading grade data..." />;

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Grade Submission</h1>
          <p className="text-gray-500 mt-1">Submit your semester grades to maintain your active scholarship status.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

        {/* Form Section */}
        <div className="md:col-span-1">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Submit New Grade</h3>

            {approvedApplications.length === 0 ? (
              <div className="p-4 bg-yellow-50 text-yellow-800 rounded-lg text-sm">
                You do not have any active approved scholarships to submit grades for.
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Scholarship</label>
                  <div className="relative">
                    <select
                      name="applicationId"
                      value={formData.applicationId}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-accent/50 focus:border-accent/50 appearance-none pr-10"
                      required
                    >
                      <option value="">-- Choose --</option>
                      {approvedApplications.map(app => (
                        <option key={app.id} value={app.id}>{app.scholarship.name}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                      <CaretDown weight="bold" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Semester</label>
                  <div className="relative">
                    <select
                      name="semester"
                      value={formData.semester}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-accent/50 focus:border-accent/50 appearance-none pr-10"
                      required
                    >
                      <option value="" disabled>-- Select Semester --</option>
                      <option value="1st Semester">1st Semester</option>
                      <option value="2nd Semester">2nd Semester</option>
                      <option value="3rd Semester">3rd Semester / Summer</option>
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                      <CaretDown weight="bold" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">GWA (Grade)</label>
                  <div className="relative">
                    <select
                      name="gwa"
                      value={formData.gwa}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-accent/50 focus:border-accent/50 appearance-none pr-10 bg-white"
                      required
                    >
                      <option value="" disabled>Select GWA</option>
                      <option value="1.00">1.00</option>
                      <option value="1.25">1.25</option>
                      <option value="1.50">1.50</option>
                      <option value="1.75">1.75</option>
                      <option value="2.00">2.00</option>
                      <option value="2.25">2.25</option>
                      <option value="2.50">2.50</option>
                      <option value="2.75">2.75</option>
                      <option value="3.00">3.00</option>
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                      <CaretDown weight="bold" />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Upload Report Card / True Copy</label>
                  <input
                    type="file"
                    name="file"
                    onChange={handleChange}
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-accent/5 file:text-text-primary hover:file:bg-accent/10"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-4 bg-accent text-white font-medium py-2 rounded-xl hover:bg-accent-hover transition-colors shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Grades'}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* History Section */}
        <div className="md:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden h-full">
            <div className="p-6 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">Submission History</h3>
            </div>

            {history.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                No grades submitted yet.
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {history.map(record => (
                  <div key={record.id} className="p-6 flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:bg-gray-50">
                    <div>
                      <h4 className="font-bold text-gray-900">{record.application.scholarship.name}</h4>
                      <p className="text-sm text-gray-500">{record.semester}</p>
                      <p className="text-xs text-gray-400 mt-1">Submitted on {new Date(record.submittedAt).toLocaleDateString()}</p>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <span className="block text-2xl font-black text-gray-900">{record.gwa.toFixed(2)}</span>
                        <span className="text-xs text-gray-500 uppercase tracking-wider font-semibold">GWA</span>
                      </div>

                      {record.isAtRisk ? (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-red-100 text-red-700 flex items-center gap-1">
                          <Warning className="w-3 h-3" weight="bold" />
                          At Risk
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full text-xs font-bold bg-green-100 text-green-700">
                          Maintained
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default GradeSubmission;
