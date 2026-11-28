"""Prepare unretouched Figma system exports for the portfolio.

Usage: python scripts/prepare-community-radio-system.py /path/to/exports
"""
from pathlib import Path
from PIL import Image
import sys

source = Path(sys.argv[1])
target = Path(__file__).resolve().parent.parent / 'assets/images/community-radio'

for name in ['type-scale', 'type-variables', 'type-variables-alt', 'color-primary',
             'color-secondary', 'color-neutral', 'buttons', 'product-cards', 'cart-cards', 'inputs']:
    image = Image.open(source / (name + '.png')).convert('RGB')
    image.thumbnail((2400, 6000), Image.Resampling.LANCZOS)
    image.save(target / (name + '.webp'), quality=94, method=6)

image = Image.open(source / 'buttons.png').convert('RGB')
image.crop((100, 230, 1490, 1440)).save(target / 'buttons-detail.webp', quality=94, method=6)
image = Image.open(source / 'type-scale.png').convert('RGB')
image.crop((0, 0, 1440, 1035)).save(target / 'type-scale-headings.webp', quality=94, method=6)
print('Prepared 12 design-system images')
