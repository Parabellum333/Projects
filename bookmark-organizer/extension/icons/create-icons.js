// Script simplu pentru a genera iconițe SVG placeholder
const fs = require('fs');
const path = require('path');

const sizes = [16, 48, 128];

sizes.forEach(size => {
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${size/8}" fill="#667eea"/>
  <g transform="translate(${size*0.2}, ${size*0.2}) scale(${size*0.6/24})">
    <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V5h14v14z" fill="white"/>
    <path d="M7 7h10v2H7zm0 4h10v2H7zm0 4h7v2H7z" fill="white"/>
  </g>
</svg>`;
  
  fs.writeFileSync(path.join(__dirname, `icon${size}.svg`), svg);
  console.log(`Creat icon${size}.svg`);
});

console.log('Iconițele SVG au fost create!');
