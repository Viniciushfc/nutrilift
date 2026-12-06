import sys
from PIL import Image, ImageChops
src, out = sys.argv[1], sys.argv[2]
BG = (0x22, 0x23, 0x26)

def load(name):
    im = Image.open(f'{src}/{name}').convert('RGB')
    bgL = Image.new('RGB', im.size, im.getpixel((5, 5))).convert('L')
    a = ImageChops.subtract(im.convert('L'), bgL).point(lambda v: 0 if v < 16 else min(255, v * 4))
    rgba = im.copy(); rgba.putalpha(a)
    return rgba.crop(a.point(lambda v: 255 if v > 40 else 0).getbbox())

def square(logo, size, fill):
    canvas = Image.new('RGBA', (size, size), BG + (255,))
    l = logo.copy(); l.thumbnail((int(size * fill),) * 2, Image.LANCZOS)
    canvas.alpha_composite(l, ((size - l.width) // 2, (size - l.height) // 2))
    return canvas.convert('RGB')

def pad(logo, p):
    c = Image.new('RGBA', (logo.width + 2 * p, logo.height + 2 * p), (0, 0, 0, 0))
    c.alpha_composite(logo, (p, p)); return c

mark = load('icon_nutrilift.jpeg')
for s in (192, 512):
    square(mark, s, 0.72).save(f'{out}/icons/icon-{s}.png', optimize=True)
square(mark, 512, 0.58).save(f'{out}/icons/maskable-512.png', optimize=True)
square(mark, 180, 0.72).save(f'{out}/icons/apple-touch-icon.png', optimize=True)
square(mark, 48, 0.82).save(f'{out}/favicon.png', optimize=True)

lin = load('icon_linear.jpeg')
mono = Image.new('RGBA', lin.size, (255, 255, 255, 0)); mono.putalpha(lin.getchannel('A'))
m = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); mono.thumbnail((300, 300), Image.LANCZOS)
m.alpha_composite(mono, ((512 - mono.width) // 2, (512 - mono.height) // 2))
m.save(f'{out}/icons/monochrome-512.png', optimize=True)

h = pad(load('icon_horizontal.jpeg'), 8); h.thumbnail((640, 640), Image.LANCZOS)
h.save(f'{out}/logo-horizontal.webp', quality=90)
v = pad(load('icon_vertical.jpeg'), 8); v.thumbnail((480, 480), Image.LANCZOS)
v.save(f'{out}/logo-vertical.webp', quality=90)
print('horizontal', h.size, 'vertical', v.size)
