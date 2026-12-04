"""生成报告用的站点地图（Pillow 绘制，品牌配色）"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "deliverables" / "assets" / "sitemap.png"
OUT.parent.mkdir(parents=True, exist_ok=True)

W, H = 1500, 900
CREAM = (251, 247, 243)
ROSE = (204, 53, 89)
DEEP = (47, 74, 60)
INK = (28, 24, 24)
MUTED = (110, 100, 96)
LINE = (222, 212, 204)

FONT = r"C:\Windows\Fonts\msyh.ttc"
FONT_B = r"C:\Windows\Fonts\msyhbd.ttc"
f_title = ImageFont.truetype(FONT_B, 42)
f_node = ImageFont.truetype(FONT, 21)
f_small = ImageFont.truetype(FONT, 16)
f_tag = ImageFont.truetype(FONT, 14)

img = Image.new("RGB", (W, H), CREAM)
d = ImageDraw.Draw(img)

d.text((70, 42), "花野 FLORA 站点地图", font=f_title, fill=INK)
d.text((70, 100), "14 个页面 · 纯静态 · 原生 HTML5 / CSS3 / JavaScript", font=f_small, fill=MUTED)

# 根节点（居中）
root = (610, 140, 890, 212)
d.rounded_rectangle(root, radius=14, fill=DEEP)
d.text((638, 158), "index.html", font=f_tag, fill=(255, 255, 255))
d.text((638, 178), "首页", font=f_node, fill=(255, 255, 255))

groups = [
    {
        "title": "商品浏览",
        "x": 70,
        "items": [
            ("list.html", "全部花束", "分类 · 价格 · 颜色 · 排序"),
            ("detail.html", "商品详情", "画廊 · 规格 · 视频与音频"),
            ("occasion.html", "按场合挑", "六类场景导购"),
        ],
    },
    {
        "title": "交易流程",
        "x": 540,
        "items": [
            ("cart.html", "购物车", "增删改 · 优惠券 · 运费"),
            ("checkout.html", "结算", "表单校验 · 配送时段"),
            ("success.html", "下单成功", "订单号与信息回显"),
        ],
    },
    {
        "title": "账户与内容",
        "x": 1010,
        "items": [
            ("user.html", "我的花野", "订单 · 收藏 · 地址"),
            ("login.html", "登录 / 注册", "SHA-256 哈希与 token"),
            ("admin.html", "模拟后台", "商品 · 分类 · 轮播发布"),
            ("about.html", "关于 / 帮助 / 联系", "品牌故事 · FAQ · 表单"),
        ],
    },
]

box_w = 420
head_y = 268
head_h = 46
for g in groups:
    x = g["x"]
    d.rounded_rectangle((x, head_y, x + box_w, head_y + head_h), radius=10, fill=(238, 230, 222))
    d.text((x + 18, head_y + 11), g["title"], font=f_node, fill=DEEP)
    # 根 → 分组标题
    d.line((750, root[3], x + box_w // 2, head_y), fill=LINE, width=2)

    y = head_y + head_h + 18
    for file, name, desc in g["items"]:
        h = 92
        d.rounded_rectangle((x, y, x + box_w, y + h), radius=12, fill=(255, 255, 255), outline=LINE, width=1)
        d.rectangle((x, y, x + 6, y + h), fill=ROSE)
        d.text((x + 24, y + 14), name, font=f_node, fill=INK)
        d.text((x + 24, y + 48), desc, font=f_small, fill=MUTED)
        d.text((x + 24, y + 70), file, font=f_tag, fill=ROSE)
        y += h + 14

d.text((70, 840),
       "说明：pages/ 为子页面，assets/{css,js,img,media} 与 data/*.json 为公共资源；后台改动写入 localStorage 覆盖层，前台刷新即可见。",
       font=f_small, fill=MUTED)

img.save(OUT, "PNG")
print("saved", OUT)
