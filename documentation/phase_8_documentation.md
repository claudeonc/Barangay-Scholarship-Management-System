# Phase 8: Academic Monitoring & Grade Submission - Non-Technical Summary

This document explains what was achieved during **Phase 8** of your Scholarship Application System project. This phase handles the *post-approval* lifecycle of a scholar, ensuring they maintain the academic standards required by their scholarship.

## 1. Grade Submissions (For Scholars)

Once an applicant becomes an official scholar, they are required to submit their grades every semester to prove they are maintaining the necessary GWA (General Weighted Average).

*   **What we did:** We built a dedicated `Grade Submission` portal for students.
    *   Scholars can log in and select any of their active scholarships.
    *   They enter the current semester (e.g., "1st Sem AY 2025-2026") and their exact GWA.
    *   They upload a digital copy of their report card or true copy of grades as proof.
    *   The system immediately processes this and keeps a historical log of all their submitted grades over time.

## 2. Automated "At-Risk" Flagging

Administrators need to know immediately if a scholar is failing to meet the minimum standards so they can intervene or halt disbursements.

*   **What we did:** We integrated an automated logic engine into the grade submission process.
    *   When an admin creates a scholarship (back in Phase 5), they set a "Minimum GWA" rule (e.g., 2.50).
    *   If a student submits a grade that falls below this standard (e.g., they submit a 2.75), the system automatically flags their account as **"At Risk"**.
    *   The system instantly fires a global notification to all Administrators, alerting them of the violation.
    *   Simultaneously, it sends an Academic Warning notification to the student, telling them to contact the office.

## 3. Academic Monitoring Command Center

Administrators need a centralized place to review all flagged students without hunting through hundreds of profiles.

*   **What we did:** We created the `Academic Monitoring` dashboard for Admins.
    *   This page acts as an inbox strictly for "At-Risk" scholars.
    *   It lists the student's name, the exact grade they submitted, the grade they *should* have maintained, and a link to view their uploaded report card to verify the failing grade.
    *   If the admin determines the student had a valid excuse or they want to forgive the lapse, they can click "Dismiss Flag" to clear the warning and restore the student to good standing.

## Summary

With Phase 8 complete, the system now manages not just the application process, but the entire active lifecycle of the scholarship program. It automates the heavy lifting of tracking student performance and ensuring compliance with the program's academic standards!
