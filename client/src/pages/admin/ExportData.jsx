import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client from '../../api/client';
import { FileTextIcon as FileText, DownloadSimpleIcon as DownloadSimple, MoneyIcon as Money, ArrowLeftIcon as ArrowLeft } from '@phosphor-icons/react';
import { useToast } from '../../context/ToastContext';

const ExportData = () => {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [downloading, setDownloading] = useState(null);

  const handleDownload = async (type) => {
    setDownloading(type);
    try {
      const endpoint = type === 'applications' ? '/export/applications' : '/export/disbursements';
      const response = await client.get(endpoint, {
        responseType: 'blob', // Important for downloading files
      });

      // Create a blob from the response data
      const blob = new Blob([response.data], { type: 'text/csv' });

      // Create a link element, hide it, direct it toward the blob, and then 'click' it programatically
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = window.URL.createObjectURL(blob);
      a.download = `${type}_export_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(a.href);
      document.body.removeChild(a);
    } catch (err) {
      console.error(err);
      addToast(`Failed to download ${type} data. Please try again.`, 'error');
    } finally {
      setDownloading(null);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl ">
      <div className="flex items-center gap-4 mb-8">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center justify-center w-12 h-12 bg-accent text-white rounded-xl hover:bg-accent-hover shadow-md transition-all flex-shrink-0"
          title="Go Back"
        >
          <ArrowLeft size={28} weight="bold" />
        </button>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Data Export</h1>
          <p className="text-gray-500 mt-1">Download system records and reports as CSV files.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        {/* Applications Export Card */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
          <div className="w-14 h-14 bg-accent/5 text-accent rounded-xl flex items-center justify-center mb-6">
            <FileText className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Applications Registry</h2>
          <p className="text-gray-500 mb-8 flex-grow">
            Export a complete list of all applications, including applicant names, statuses, and submission dates across all scholarships.
          </p>
          <button
            onClick={() => handleDownload('applications')}
            disabled={downloading === 'applications'}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-accent text-white rounded-xl font-bold hover:bg-accent-hover transition-colors disabled:opacity-50"
          >
            {downloading === 'applications' ? (
              'Generating...'
            ) : (
              <>
                <DownloadSimple className="w-5 h-5" weight="bold" />
                Download CSV
              </>
            )}
          </button>
        </div>

        {/* Disbursements Export Card */}
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col">
          <div className="w-14 h-14 bg-green-50 text-green-600 rounded-xl flex items-center justify-center mb-6">
            <Money className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Disbursement Ledger</h2>
          <p className="text-gray-500 mb-8 flex-grow">
            Export a full accounting ledger of all scheduled and completed financial disbursements, including reference numbers and dates.
          </p>
          <button
            onClick={() => handleDownload('disbursements')}
            disabled={downloading === 'disbursements'}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {downloading === 'disbursements' ? (
              'Generating...'
            ) : (
              <>
                <DownloadSimple className="w-5 h-5" weight="bold" />
                Download CSV
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ExportData;
