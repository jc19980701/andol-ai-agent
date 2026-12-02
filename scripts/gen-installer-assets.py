"""生成 NSIS 安装向导所需的 BMP 图片（纯标准库，无第三方依赖）。

颜色与 Andol 图标一致：深蓝紫渐变 #4A3AFF -> #7B4DFF，青色点缀 #00D4C8。
"""
import math
import struct
import os

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'build')
os.makedirs(OUT, exist_ok=True)


def lerp(a, b, t):
    return a + (b - a) * t


def gradient_color(x, y, w, h, vertical=True):
    """深蓝紫 -> 紫，带轻微青色光晕。"""
    t = (y / h) if vertical else (x / w)
    t = min(1.0, max(0.0, t))
    r = int(lerp(74, 123, t))
    g = int(lerp(58, 77, t))
    b = int(lerp(255, 255, t))
    # 中心偏上的青色微光
    cx, cy = w * 0.5, h * 0.28
    dist = math.hypot(x - cx, y - cy)
    glow = max(0.0, 1.0 - dist / (w * 0.55))
    glow = glow * glow * 0.35
    r = int(r * (1 - glow) + 0 * glow)
    g = int(g * (1 - glow) + 212 * glow)
    b = int(b * (1 - glow) + 200 * glow)
    return (max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b)))


def write_bmp(path, w, h, pixel_fn):
    """写 24-bit BMP，像素自下而上。"""
    row_size = ((w * 3 + 3) // 4) * 4
    data_size = row_size * h
    file_size = 54 + data_size
    with open(path, 'wb') as f:
        f.write(b'BM')
        f.write(struct.pack('<IHHI', file_size, 0, 0, 54))
        f.write(struct.pack('<IiiHHIIiiII', 40, w, h, 1, 24, 0, data_size, 2835, 2835, 0, 0))
        for yy in range(h - 1, -1, -1):
            row = bytearray()
            for xx in range(w):
                r, g, b = pixel_fn(xx, yy, w, h)
                row.extend((b, g, r))
            row.extend(b'\x00' * (row_size - len(row)))
            f.write(row)
    print(f'生成 {os.path.basename(path)}: {w}x{h}')


# 顶部 header：150x57（MUI_HEADERIMAGE 标准尺寸）
write_bmp(
    os.path.join(OUT, 'installerHeader.bmp'),
    150, 57,
    lambda x, y, w, h: gradient_color(x, y, w, h, vertical=False),
)

# 左侧欢迎/完成页：164x314（MUI_WELCOMEFINISHPAGE_BITMAP 要求）
def sidebar_pixel(x, y, w, h):
    r, g, b = gradient_color(x, y, w, h, vertical=True)
    # 底部加深，营造层次
    shade = 1.0 - (y / h) * 0.25
    return (int(r * shade), int(g * shade), int(b * shade))


write_bmp(os.path.join(OUT, 'installerSidebar.bmp'), 164, 314, sidebar_pixel)

# 卸载器侧边图（可复用同一风格）
write_bmp(os.path.join(OUT, 'uninstallerSidebar.bmp'), 164, 314, sidebar_pixel)

print('安装向导素材生成完成')
