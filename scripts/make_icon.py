"""
生成插件图标：圆角渐变底(蓝紫) + 白色时钟 + 两侧代码括号。
高分辨率绘制后降采样，得到平滑的 96/48 两个 PNG。
"""
import os
from PIL import Image, ImageDraw

S = 384                       # 绘制分辨率
k = S / 96.0                  # 96 设计坐标 -> 绘制坐标 的缩放
C0 = (0x5B, 0x8C, 0xFF)       # 渐变起点(左上)
C1 = (0x7A, 0x5C, 0xF0)       # 渐变终点(右下)
DARK = (0x3A, 0x3A, 0x55)     # 指针颜色

def sc(v):                    # 缩放单个坐标
    return v * k

# 1) 对角渐变
grad = Image.new("RGB", (S, S))
gpx = grad.load()
for y in range(S):
    for x in range(S):
        t = (x + y) / (2 * (S - 1))
        gpx[x, y] = (
            int(C0[0] + (C1[0] - C0[0]) * t),
            int(C0[1] + (C1[1] - C0[1]) * t),
            int(C0[2] + (C1[2] - C0[2]) * t),
        )

# 2) 圆角矩形遮罩，把渐变贴成圆角底
mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle(
    [sc(4), sc(4), sc(92), sc(92)], radius=sc(22), fill=255
)
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
img.paste(grad, (0, 0), mask)

def rcap_line(draw, pts, width, fill):
    """带圆头的折线：逐段画线 + 在每个顶点补圆点盖住接缝。"""
    draw.line(pts, fill=fill, width=width)
    r = width // 2
    for (x, y) in pts:
        draw.ellipse([x - r, y - r, x + r, y + r], fill=fill)

# 3) 两侧代码括号(半透明白)，单独图层再合成
overlay = Image.new("RGBA", (S, S), (0, 0, 0, 0))
od = ImageDraw.Draw(overlay)
bw = int(sc(5))
white_a = (255, 255, 255, 140)
left = [(sc(27), sc(25)), (sc(17), sc(25)), (sc(17), sc(71)), (sc(27), sc(71))]
right = [(sc(69), sc(25)), (sc(79), sc(25)), (sc(79), sc(71)), (sc(69), sc(71))]
rcap_line(od, left, bw, white_a)
rcap_line(od, right, bw, white_a)
img = Image.alpha_composite(img, overlay)

# 4) 时钟表盘 + 指针 + 中心点
d = ImageDraw.Draw(img)
cx, cy, r = sc(48), sc(48), sc(20)
d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(255, 255, 255, 255))
hw = int(sc(4))
rcap_line(d, [(sc(48), sc(48)), (sc(48), sc(34))], hw, DARK + (255,))  # 分针
rcap_line(d, [(sc(48), sc(48)), (sc(58), sc(53))], hw, DARK + (255,))  # 时针
dot = sc(3)
d.ellipse([cx - dot, cy - dot, cx + dot, cy + dot], fill=DARK + (255,))

# 5) 降采样导出
out_dir = os.path.join(os.path.dirname(__file__), "..", "addon", "content", "icons")
out_dir = os.path.abspath(out_dir)
img.resize((96, 96), Image.LANCZOS).save(os.path.join(out_dir, "favicon.png"))
img.resize((48, 48), Image.LANCZOS).save(os.path.join(out_dir, "favicon@0.5x.png"))
print("OK ->", out_dir)
