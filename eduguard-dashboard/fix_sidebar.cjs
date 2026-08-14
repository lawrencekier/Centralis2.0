const fs = require('fs');
const path = require('path');

const cssFiles = [
  path.join(__dirname, 'src/Component/Style/A-Sidebar.css'),
  path.join(__dirname, 'src/Component/Style/F-Sidebar.css')
];

const replacements = [
  // Remove gradients
  { regex: /linear-gradient\(180deg,\s*#ffffff\s*0%,\s*#f8faf8\s*100%\)/g, replacement: '#FFFFFF' },
  { regex: /linear-gradient\(135deg,\s*#187333\s*0%,\s*#6B2A2D\s*100%\)/g, replacement: '#6B2A2D' },
  { regex: /linear-gradient\(135deg,\s*#e8f5e9\s*0%,\s*#d4e8d4\s*100%\)/g, replacement: '#FFFFFF' },
  { regex: /linear-gradient\(135deg,\s*#1B4332\s*0%,\s*#2d6a4f\s*100%\)/g, replacement: '#6B2A2D' },
  
  // Specific off-palette colors in sidebars -> Palette colors
  { regex: /color:\s*#1a2e1a;/g, replacement: 'color: #1C1917;' }, // A-Sidebar header h2
  { regex: /color:\s*#6f8f6f;/g, replacement: 'color: #1C1917; opacity: 0.7;' }, // A-Sidebar header p
  { regex: /color:\s*#9cb09c;/g, replacement: 'color: #1C1917; opacity: 0.5;' }, // Section title
  { regex: /color:\s*#4a674a;/g, replacement: 'color: #1C1917;' }, // Menu link text
  { regex: /background:\s*#c8e6c9;/g, replacement: 'background: #D96B18;' }, // Scrollbar thumb
  { regex: /background:\s*#187333;/g, replacement: 'background: #6B2A2D;' }, // Scrollbar hover & mobile btn
  
  // F-Sidebar specific off-palette colors
  { regex: /background:\s*#e1f0e5;/g, replacement: 'background: #FFFFFF;' }, // Logout card
  { regex: /background:\s*#fee2e2;/g, replacement: 'background: #D96B18;' }, // Logout card hover
  { regex: /border-color:\s*#fca5a5;/g, replacement: 'border-color: #D96B18;' }, // Logout card hover border
  { regex: /background:\s*#1B4332;/g, replacement: 'background: #6B2A2D;' }, // F-sidebar Avatar
  { regex: /background:\s*#dc2626;/g, replacement: 'background: #1C1917;' }, // F-sidebar Avatar hover
  { regex: /color:\s*#1a3a1a;/g, replacement: 'color: #1C1917;' }, // F-sidebar h4
  { regex: /color:\s*#5f8b5f;/g, replacement: 'color: #1C1917; opacity: 0.7;' }, // F-sidebar p
  { regex: /color:\s*#668366;/g, replacement: 'color: #1C1917;' }, // Logout icon box
  { regex: /color:\s*#dc2626;/g, replacement: 'color: #FFFFFF;' } // Logout icon box hover
];

for (const file of cssFiles) {
  if (fs.existsSync(file)) {
    let content = fs.readFileSync(file, 'utf8');
    for (const rule of replacements) {
      content = content.replace(rule.regex, rule.replacement);
    }
    
    // Custom fix for user-card border
    content = content.replace(/border: 1px solid rgba\(46, 125, 50, 0\.1\);/g, 'border: 1px solid #1C1917;');

    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
}
