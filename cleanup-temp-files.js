// Clean up temporary files created for debugging
const fs = require('fs');

const filesToRemove = [
  '/find-all-dialogs.js',
  '/check-remaining-dialogs.js',
  '/search-dialogs.js',
  '/components/AccessibleDialog.tsx'
];

filesToRemove.forEach(file => {
  try {
    if (fs.existsSync(file)) {
      fs.unlinkSync(file);
      console.log(`Removed: ${file}`);
    }
  } catch (error) {
    console.log(`Could not remove ${file}: ${error.message}`);
  }
});

console.log('Cleanup complete');