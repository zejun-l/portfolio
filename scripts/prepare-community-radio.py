"""Prepare lightweight website images from the original Figma exports.

Usage: python scripts/prepare-community-radio.py /path/to/downloaded/exports
Original exports are kept outside the repository. Crop bounds use Figma frame coordinates.
"""
from pathlib import Path
from PIL import Image
import sys

source = Path(sys.argv[1])
target = Path(__file__).resolve().parent.parent / 'assets/images/community-radio'
target.mkdir(parents=True, exist_ok=True)

def save(name, original, bounds=None, maximum=1600):
    image = Image.open(source / (original + '.png')).convert('RGB')
    if bounds:
        image = image.crop(bounds)
    image.thumbnail((maximum, maximum * 8), Image.Resampling.LANCZOS)
    image.save(target / (name + '.webp'), quality=88, method=6)

save('cover', 'cover')
save('card-cover', 'cover', maximum=960)
save('inspiration', 'inspiration')
save('typography', 'typography')
save('palette', 'palette')
# Homepage exports are at 2x; remaining screen exports are at 1x.
save('discovery', 'home-desktop', (0, 160, 3024, 3146))
save('home-desktop', 'home-desktop', (0, 0, 3024, 1990))
save('home-mobile', 'home-mobile', (0, 0, 786, 1820), maximum=786)
save('catalog', 'catalog', (0, 0, 1512, 1071))
save('product', 'product', (0, 0, 1512, 1467))
save('cart', 'cart', (0, 0, 1512, 960))
save('checkout', 'checkout', (0, 0, 1512, 1751))
save('checkout-mobile', 'checkout-mobile', (0, 0, 393, 2581), maximum=786)
save('404', '404', (0, 0, 1512, 1024))
print('Prepared', len(list(target.glob('*.webp'))), 'case-study images')
