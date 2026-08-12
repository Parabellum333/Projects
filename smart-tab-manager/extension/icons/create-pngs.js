const fs = require('fs');
const { createCanvas } = require('canvas');

function createIcon(size) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  // Background with rounded corners
  const radius = size * 0.15;
  ctx.fillStyle = '#667eea';
  ctx.beginPath();
  ctx.roundRect(0, 0, size, size, radius);
  ctx.fill();
  
  // Tab icon (simplified representation)
  ctx.fillStyle = 'white';
  const tabSize = size * 0.6;
  const tabX = (size - tabSize) / 2;
  const tabY = (size - tabSize) / 2;
  
  // Draw tab shape
  ctx.fillRect(tabX, tabY + tabSize * 0.2, tabSize, tabSize * 0.8);
  ctx.fillRect(tabX + tabSize * 0.1, tabY, tabSize * 0.8, tabSize * 0.3);
  
  return canvas;
}

// Create icons
const sizes = [16, 48, 128];
sizes.forEach(size => {
  const canvas = createIcon(size);
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(`icon${size}.png`, buffer);
  console.log(`Created icon${size}.png`);
});
