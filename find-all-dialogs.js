const fs = require('fs');
const path = require('path');

// Function to recursively search for files
function findFiles(dir, extension) {
  let results = [];
  const list = fs.readdirSync(dir);
  
  list.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    
    if (stat && stat.isDirectory()) {
      // Skip node_modules and other directories
      if (!['node_modules', '.git', 'dist', 'build'].includes(file)) {
        results = results.concat(findFiles(filePath, extension));
      }
    } else if (file.endsWith(extension)) {
      results.push(filePath);
    }
  });
  
  return results;
}

// Find all tsx/ts files
const files = findFiles('/components', '.tsx');

console.log('Checking for Dialog usage in components:');

files.forEach(file => {
  try {
    const content = fs.readFileSync(file, 'utf8');
    
    // Check if file imports Dialog
    if (content.includes('Dialog')) {
      console.log(`\n=== ${file} ===`);
      
      // Find DialogContent occurrences
      const dialogContentMatches = [...content.matchAll(/<DialogContent[^>]*>/g)];
      
      if (dialogContentMatches.length > 0) {
        console.log('DialogContent found:');
        dialogContentMatches.forEach((match, index) => {
          const line = content.substring(0, match.index).split('\n').length;
          console.log(`  Line ${line}: ${match[0]}`);
          
          // Check if it has aria-describedby
          if (match[0].includes('aria-describedby=')) {
            console.log('    ✅ Has aria-describedby');
          } else {
            console.log('    ❌ Missing aria-describedby');
          }
        });
        
        // Find DialogDescription occurrences
        const dialogDescMatches = [...content.matchAll(/<DialogDescription[^>]*>/g)];
        console.log(`DialogDescription count: ${dialogDescMatches.length}`);
        
        dialogDescMatches.forEach((match, index) => {
          const line = content.substring(0, match.index).split('\n').length;
          console.log(`  Line ${line}: ${match[0]}`);
          
          // Check if it has id
          if (match[0].includes('id=')) {
            console.log('    ✅ Has id attribute');
          } else {
            console.log('    ❌ Missing id attribute');
          }
        });
      }
    }
  } catch (error) {
    console.log(`Error reading ${file}: ${error.message}`);
  }
});