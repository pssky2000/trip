from PIL import Image, ImageDraw
def make(n, pad, r):
    S = 1024; k = Image.new('RGBA', (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(k); d.rounded_rectangle((0, 0, S - 1, S - 1), r, fill='#58308f')
    t = Image.new('RGBA', (S, S), (0, 0, 0, 0)); g = ImageDraw.Draw(t); a, b, c, e = pad, 312, S - pad, 712; w = c - a; x = a + int(w * .68)
    g.rounded_rectangle((a, b, c, e), 56, fill='white')
    for y in (b, e): g.ellipse((x - 44, y - 44, x + 44, y + 44), fill=(0, 0, 0, 0))
    for y in range(b + 76, e - 60, 52): g.rounded_rectangle((x - 7, y, x + 7, y + 26), 7, fill='#58308f')
    m = a + int(w * .34); g.ellipse((m - 88, 394, m + 88, 570), fill='#58308f'); g.polygon([(m - 77, 524), (m + 77, 524), (m, 640)], fill='#58308f'); g.ellipse((m - 34, 448, m + 34, 516), fill='white')
    t = t.rotate(12, resample=Image.BICUBIC); k.alpha_composite(t); return k.resize((n, n), Image.LANCZOS)
make(192, 130, 230).save('icon-192.png'); make(512, 130, 230).save('icon-512.png'); make(512, 214, 0).convert('RGB').save('icon-maskable.png')
