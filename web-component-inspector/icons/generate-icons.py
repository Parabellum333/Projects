#!/usr/bin/env python3
"""Generate PNG icons from SVG for Chrome extension"""

import xml.etree.ElementTree as ET
from pathlib import Path

def create_simple_png(size, filename):
    """Create a simple placeholder PNG icon"""
    import struct
    import zlib
    
    def png_chunk(chunk_type, data):
        chunk_len = struct.pack('>I', len(data))
        chunk_crc = struct.pack('>I', zlib.crc32(chunk_type + data) & 0xffffffff)
        return chunk_len + chunk_type + data + chunk_crc
    
    # PNG signature
    signature = b'\x89PNG\r\n\x1a\n'
    
    # IHDR chunk
    width = size
    height = size
    bit_depth = 8
    color_type = 2  # RGB
    compression = 0
    filter_method = 0
    interlace = 0
    
    ihdr_data = struct.pack('>IIBBBBB', width, height, bit_depth, color_type, compression, filter_method, interlace)
    ihdr = png_chunk(b'IHDR', ihdr_data)
    
    # Create image data (blue gradient square with magnifying glass)
    raw_data = b''
    for y in range(height):
        raw_data += b'\x00'  # Filter byte
        for x in range(width):
            # Blue background gradient
            r = int(52 + (y / height) * 20)
            g = int(152 + (y / height) * 20)
            b_val = int(219 - (y / height) * 30)
            raw_data += bytes([r, g, b_val])
    
    # Add magnifying glass circle
    cx, cy = width // 2, height // 2 - 1
    radius = width // 4
    
    compressed = zlib.compress(raw_data, 9)
    idat = png_chunk(b'IDAT', compressed)
    
    # IEND chunk
    iend = png_chunk(b'IEND', b'')
    
    # Write PNG file
    with open(filename, 'wb') as f:
        f.write(signature + ihdr + idat + iend)
    
    print(f"Created {filename}")

# Generate icons for different sizes
icons_dir = Path(__file__).parent
sizes = [16, 48, 128]

for size in sizes:
    create_simple_png(size, icons_dir / f'icon{size}.png')

print("All icons generated successfully!")
