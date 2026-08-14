const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

// Define color mappings for leftover light greens (theme tints) and avatar color
const replacements = [
  // Light green backgrounds -> Light maroon/red backgrounds
  { regex: /#f0fdf4/gi, replacement: '#fef2f2' },
  { regex: /#dcfce7/gi, replacement: '#ffe4e6' },
  { regex: /#bbf7d0/gi, replacement: '#fecdd3' },
  { regex: /#86efac/gi, replacement: '#fda4af' },
  
  // Avatar API color without the hash
  { regex: /1B5E20/gi, replacement: '6B2A2D' }
];

function processDirectory(directory) {
  const files = fs.readdirSync(directory);
  
  for (const file of files) {
    const fullPath = path.join(directory, file);
    const stat = fs.statSync(fullPath);
    
    if (stat.isDirectory()) {
      processDirectory(fullPath);
    } else if (fullPath.endsWith('.css') || fullPath.endsWith('.jsx')) {
      let content = fs.readFileSync(fullPath, 'utf8');
      let originalContent = content;
      
      for (const rule of replacements) {
        content = content.replace(rule.regex, rule.replacement);
      }
      
      if (content !== originalContent) {
        fs.writeFileSync(fullPath, content, 'utf8');
        console.log(`Updated leftover greens in: ${fullPath}`);
      }
    }
  }
}

processDirectory(srcDir);
console.log('Leftover color replacement complete.');
