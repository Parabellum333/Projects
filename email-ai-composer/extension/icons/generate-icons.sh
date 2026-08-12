#!/bin/bash
# Script to generate PNG icons from SVG

# Check if convert is available (ImageMagick)
if ! command -v convert &> /dev/null; then
    echo "ImageMagick not found. Creating placeholder PNGs..."
    
    # Create simple placeholder PNGs using base64 encoded minimal PNG
    # 16x16 purple square
    echo "iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAASUlEQVR42mP8/5+hnoEIwDiqlIGRQa0GMYDqNajXoAYDAFpNDgaJYdQgRg0aNEANAAC5bgwRtK3zOAAAAABJRU5ErkJggg==" | base64 -d > icon16.png
    
    echo "Placeholder icons created. Replace with actual icons for production."
else
    convert -background none icon16.svg -resize 16x16 icon16.png
    convert -background none icon16.svg -resize 48x48 icon48.png
    convert -background none icon16.svg -resize 128x128 icon128.png
    echo "Icons generated successfully!"
fi
