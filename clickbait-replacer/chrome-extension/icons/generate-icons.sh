#!/bin/bash
# Script pentru generarea iconilor PNG din SVG

# Verifică dacă ImageMagick este instalat
if ! command -v convert &> /dev/null; then
    echo "ImageMagick nu este instalat. Se creează iconi placeholder..."
    
    # Creează iconi simpli ca fallback
    for size in 16 48 128; do
        cat > icon${size}.png.base64 << ICON
iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==
ICON
        echo "Placeholder creat pentru icon${size}.png"
    done
else
    # Convertește SVG în PNG pentru fiecare dimensiune
    for size in 16 48 128; do
        convert -background none -resize ${size}x${size} icon16.svg icon${size}.png
        echo "Icon ${size}x${size} generat"
    done
fi
