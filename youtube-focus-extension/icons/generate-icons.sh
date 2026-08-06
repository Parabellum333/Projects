#!/bin/bash
# Script pentru generarea iconilor PNG din SVG

# Verifică dacă ImageMagick este instalat
if ! command -v convert &> /dev/null; then
    echo "ImageMagick nu este instalat. Se creează iconi simpli PNG..."
    
    # Creează un PNG simplu folosind Python
    python3 << 'PYTHON'
from PIL import Image, ImageDraw, ImageFont
import os

sizes = [16, 48, 128]

for size in sizes:
    img = Image.new('RGB', (size, size), color=(102, 126, 234))
    draw = ImageDraw.Draw(img)
    
    # Desenează un cerc
    margin = size // 8
    draw.ellipse([margin, margin, size-margin, size-margin], fill=(102, 126, 234), outline=(255, 255, 255), width=max(1, size//16))
    
    # Adaugă text simplu (țintă)
    try:
        font_size = size // 2
        # Încearcă să încarce un font, dacă nu folosește default
        try:
            font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", font_size)
        except:
            font = ImageFont.load_default()
        
        text = "🎯"
        bbox = draw.textbbox((0, 0), text, font=font)
        text_width = bbox[2] - bbox[0]
        text_height = bbox[3] - bbox[1]
        x = (size - text_width) // 2
        y = (size - text_height) // 2
        draw.text((x, y), text, fill=(255, 255, 255), font=font)
    except Exception as e:
        print(f"Nu s-a putut adăuga text: {e}")
    
    img.save(f'/workspace/youtube-focus-extension/icons/icon{size}.png')
    print(f'Generat: icon{size}.png')

print('Iconii generați cu succes!')
PYTHON
else
    # Converteste SVG în PNG folosind ImageMagick
    convert -background none icons/icon16.svg icons/icon16.png
    convert -background none icons/icon16.svg -resize 48x48 icons/icon48.png
    convert -background none icons/icon16.svg -resize 128x128 icons/icon128.png
    echo "Iconii generați cu ImageMagick!"
fi
