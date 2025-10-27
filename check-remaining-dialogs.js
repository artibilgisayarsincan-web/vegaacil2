const fs = require('fs');

// Read all component files and check for dialogs
const componentFiles = [
  '/components/AdminPanel.tsx',
  '/components/IncidentList.tsx',
  '/components/EmergencyReportForm.tsx', 
  '/components/UserProfile.tsx',
  '/components/AllAnnouncements.tsx',
  '/components/IncidentDashboard.tsx'
];

componentFiles.forEach(file => {
  try {
    const content = fs.readFileSync(file, 'utf8');
    
    // Look for DialogContent without proper accessibility
    const dialogMatches = content.match(/<DialogContent[^>]*>/g);
    
    if (dialogMatches) {
      console.log(`\n=== ${file} ===`);
      dialogMatches.forEach((match, index) => {
        console.log(`${index + 1}: ${match}`);
        
        // Check if it has aria-describedby
        if (!match.includes('aria-describedby=')) {
          console.log('  ❌ Missing aria-describedby');
        } else {
          console.log('  ✅ Has aria-describedby');
        }
      });
    }
  } catch (error) {
    console.log(`Could not read ${file}: ${error.message}`);
  }
});