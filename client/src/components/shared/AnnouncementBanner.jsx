import React from 'react';
import { InfoIcon as Info } from '@phosphor-icons/react';
const AnnouncementBanner = () => {
  // Placeholder announcements logic
  const announcements = [
    { id: 1, message: "Fall 2026 Scholarship Application Deadline is approaching." }
  ];

  if (announcements.length === 0) return null;

  return (
    <div className="bg-accent/5 border-l-2 border-accent p-4 mb-6 rounded-r-lg">
      <div className="flex">
        <div className="flex-shrink-0">
          <Info className="h-5 w-5 text-accent" weight="fill" />
        </div>
        <div className="ml-3">
          <p className="text-sm font-medium text-text-primary">
            {announcements[0].message}
          </p>
        </div>
      </div>
    </div>
  );
};

export default AnnouncementBanner;
