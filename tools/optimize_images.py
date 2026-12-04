from PIL import Image
import os

ROOT = "/home/user/Doubao/chats/38456930086988290/flower-shop/assets/img"

def save(img, path, quality=84):
    img.convert("RGB").save(path, "JPEG", quality=quality, optimize=True, progressive=True)

def resize_w(img, w):
    h = int(img.size[1] * w / img.size[0])
    return img.resize((w, h), Image.LANCZOS)

def square_crop(img, box_ratio):
    """box_ratio: (l, t, r, b) in relative coords -> square 800x800"""
    W, H = img.size
    l, t, r, b = box_ratio
    box = (int(l*W), int(t*H), int(r*W), int(b*H))
    c = img.crop(box)
    s = min(c.size)
    left = (c.size[0]-s)//2
    top = (c.size[1]-s)//2
    c = c.crop((left, top, left+s, top+s)).resize((800, 800), Image.LANCZOS)
    return c

products = sorted(f for f in os.listdir(f"{ROOT}/products") if f.endswith(".jpg") and "-detail-" not in f)
for f in products:
    p = f"{ROOT}/products/{f}"
    img = Image.open(p)
    base = f[:-4]
    save(resize_w(img, 760), p, 84)
    # 细节图：花头特写 / 包装丝带 / 整体
    save(square_crop(img, (0.08, 0.02, 0.92, 0.55)), f"{ROOT}/products/{base}-detail-1.jpg", 82)
    save(square_crop(img, (0.10, 0.45, 0.90, 0.99)), f"{ROOT}/products/{base}-detail-2.jpg", 82)
    save(square_crop(img, (0.00, 0.10, 1.00, 0.75)), f"{ROOT}/products/{base}-detail-3.jpg", 82)
    print("done", f)

for f in os.listdir(f"{ROOT}/banner"):
    if f.endswith(".jpg"):
        p = f"{ROOT}/banner/{f}"
        img = Image.open(p)
        save(resize_w(img, 1400), p, 84)
        print("banner done", f)

# 场合卡片：横版 900x600 裁切
occ = {
    "love.jpg": "rose-red.jpg",
    "mom.jpg": "rose-champagne.jpg",
    "friend.jpg": "flower-box.jpg",
    "self.jpg": "dried-flower.jpg",
    "biz.jpg": "opening-basket.jpg",
    "anniversary.jpg": "rose-white.jpg",
}
for out, src in occ.items():
    img = Image.open(f"{ROOT}/products/{src}")
    W, H = img.size
    target_ratio = 900/600
    # 居中裁横向区域
    h = int(W / target_ratio)
    top = max(0, int(H * 0.28))
    if top + h > H:
        top = H - h
    img.crop((0, top, W, top+h)).resize((900, 600), Image.LANCZOS)
    save(img.crop((0, top, W, top+h)).resize((900, 600), Image.LANCZOS), f"{ROOT}/occasions/{out}", 82)
    print("occ done", out)

total = sum(os.path.getsize(os.path.join(dp, f)) for dp, dn, fn in os.walk(ROOT) for f in fn)
print("TOTAL MB", round(total/1048576, 2))
