#!/bin/bash
# Create simple placeholder PNG icons for development

# Create a simple 16x16 purple square PNG using ImageMagick or fallback
if command -v convert &> /dev/null; then
    convert -size 16x16 xc:'#667eea' icons/icon16.png
    convert -size 48x48 xc:'#667eea' icons/icon48.png
    convert -size 128x128 xc:'#667eea' icons/icon128.png
    echo "PNG icons created with ImageMagick"
else
    # Create minimal valid PNG files (solid color squares)
    # These are base64 encoded 16x16, 48x48, 128x128 purple PNGs
    
    # 16x16 purple PNG
    echo 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAEklEQVR42mP8/5+BAcwwIjAoAcMgGwAANxwBEzW1aTkAAAAASUVORK5CYII=' | base64 -d > icon16.png
    
    echo "Placeholder icon16.png created. For better icons, install ImageMagick or replace with actual PNG files."
fi
