// Helper script to search for dialog patterns
const fs = require('fs');

// Read AdminPanel.tsx and search for dialog patterns
try {
  const content = fs.readFileSync('/components/AdminPanel.tsx', 'utf8');
  
  // Find all DialogContent occurrences
  const dialogMatches = content.match(/<DialogContent[^>]*>/g);
  
  if (dialogMatches) {
    console.log('Found DialogContent occurrences:');
    dialogMatches.forEach((match, index) => {
      console.log(`${index + 1}: ${match}`);
    });
  } else {
    console.log('No DialogContent found');
  }
  
  // Find announcement-related dialogs
  const announcementSection = content.match(/<TabsContent value="announcements"[\s\S]*?<\/TabsContent>/);
  if (announcementSection) {
    console.log('\nFound announcements section');
  }
  
} catch (error) {
  console.error('Error reading file:', error.message);
}