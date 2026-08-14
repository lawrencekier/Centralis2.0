const fs = require('fs');
const path = require('path');

const srcDir = path.join(__dirname, 'src');

// Define color mappings using exact regex for hex colors (case-insensitive)
const replacements = [
  // Primary (Maroon #6B2A2D)
  { regex: /#166534/gi, replacement: '#6B2A2D' },
  { regex: /#15803d/gi, replacement: '#6B2A2D' },
  { regex: /#1B5E20/gi, replacement: '#6B2A2D' },
  // Darker shade for gradients
  { regex: /#14532d/gi, replacement: '#4A1D1F' },
  { regex: /rgba\(22,\s*101,\s*52/gi, replacement: 'rgba(107, 42, 45' }, // rgba equivalent

  // Accents (Orange #D96B18)
  { regex: /#ea580c/gi, replacement: '#D96B18' },
  { regex: /#f59e0b/gi, replacement: '#D96B18' },
  { regex: /#f97316/gi, replacement: '#D96B18' },
  { regex: /#ed6c02/gi, replacement: '#D96B18' },
  { regex: /rgba\(245,\s*158,\s*11/gi, replacement: 'rgba(217, 107, 24' }, // rgba equivalent

  // Success (Green #187333)
  { regex: /#2E7D32/gi, replacement: '#187333' },
  { regex: /#22c55e/gi, replacement: '#187333' },
  { regex: /#10b981/gi, replacement: '#187333' },

  // Dark Texts (Stone 900 #1C1917)
  { regex: /#0f172a/gi, replacement: '#1C1917' },
  { regex: /#1e293b/gi, replacement: '#1C1917' },
  { regex: /#334155/gi, replacement: '#1C1917' }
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
        console.log(`Updated: ${fullPath}`);
      }
    }
  }
}

processDirectory(srcDir);
console.log('Color replacement complete.');
