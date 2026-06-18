const fs = require('fs');
const path = require('path');

const filesToUpdate = [
  "client/src/pages/superadmin/SuperAdminDashboard.jsx",
  "client/src/pages/superadmin/ManageAccounts.jsx",
  "client/src/pages/shared/Notifications.jsx",
  "client/src/pages/reviewer/ReviewerDashboard.jsx",
  "client/src/pages/reviewer/ApplicationReview.jsx",
  "client/src/pages/applicant/StatusTracker.jsx",
  "client/src/pages/applicant/ProfileSetup.jsx",
  "client/src/pages/applicant/GradeSubmission.jsx",
  "client/src/pages/applicant/Disbursements.jsx",
  "client/src/pages/applicant/Dashboard.jsx",
  "client/src/pages/applicant/ApplicationList.jsx",
  "client/src/pages/admin/ManageScholarships.jsx",
  "client/src/pages/admin/Disbursements.jsx",
  "client/src/pages/admin/AdminDashboard.jsx",
  "client/src/pages/admin/AcademicMonitoring.jsx",
  "client/src/pages/public/ScholarshipPortal.jsx",
  "client/src/pages/reviewer/ScholarshipReviewQueue.jsx",
];

const basePath = 'c:\\Users\\claud\\Desktop\\Scholarship-Application-System';

for (const file of filesToUpdate) {
  const filePath = path.join(basePath, file);
  if (fs.existsSync(filePath)) {
    let content = fs.readFileSync(filePath, 'utf8');

    // Add import statement if it doesn't exist
    if (!content.includes('import LoadingSpinner')) {
      // Find the last import
      const lastImportIndex = content.lastIndexOf('import ');
      if (lastImportIndex !== -1) {
        const endOfLastImport = content.indexOf('\n', lastImportIndex);
        
        // Figure out relative path to components/shared/LoadingSpinner.jsx
        let depth = file.split('/').length - 3;
        let relativePrefix = '../'.repeat(depth) || './';
        if (file.includes('pages/public') || file.includes('pages/shared')) depth = 2;
        if (file.includes('pages/auth')) depth = 2;

        let importPath = '';
        if (file.startsWith('client/src/pages/superadmin')) importPath = '../../components/shared/LoadingSpinner';
        else if (file.startsWith('client/src/pages/reviewer')) importPath = '../../components/shared/LoadingSpinner';
        else if (file.startsWith('client/src/pages/applicant')) importPath = '../../components/shared/LoadingSpinner';
        else if (file.startsWith('client/src/pages/admin')) importPath = '../../components/shared/LoadingSpinner';
        else if (file.startsWith('client/src/pages/public')) importPath = '../../components/shared/LoadingSpinner';
        else if (file.startsWith('client/src/pages/shared')) importPath = '../../components/shared/LoadingSpinner';
        else importPath = '../../components/shared/LoadingSpinner';

        content = content.slice(0, endOfLastImport + 1) + 
                  `import LoadingSpinner from '${importPath}';\n` + 
                  content.slice(endOfLastImport + 1);
      }
    }

    // Replace <div className="...text-center...">Loading...</div> with <LoadingSpinner text="Loading..." />
    content = content.replace(/<div className="[^"]*text-center[^"]*">Loading.*?<\/div>/g, (match) => {
      let textMatch = match.match(/>([^<]+)<\/div>/);
      let text = textMatch ? textMatch[1] : 'Loading...';
      return `<LoadingSpinner text="${text}" />`;
    });

    content = content.replace(/<p className="[^"]*">Loading your disbursements...<\/p>/g, '<LoadingSpinner text="Loading your disbursements..." />');
    
    // ManageScholarships inline loading
    content = content.replace(/<div className="col-span-full p-8 text-center text-gray-500">Loading...<\/div>/g, '<LoadingSpinner text="Loading scholarships..." />');

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Updated ' + file);
  }
}
