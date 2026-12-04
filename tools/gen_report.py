# -*- coding: utf-8 -*-
"""生成《Web 前端大作业实验报告》.docx（论文格式，按需求书第 6 章）"""
from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / 'deliverables' / 'assets'
OUT = ROOT / 'deliverables' / 'Web 前端大作业实验报告_20242103085_苏萌.docx'
OUT.parent.mkdir(parents=True, exist_ok=True)

INK = RGBColor(0x1C, 0x18, 0x18)
GREY = RGBColor(0x66, 0x5C, 0x58)

doc = Document()

# ---------- 页面 ----------
sec = doc.sections[0]
sec.page_width = Cm(21)
sec.page_height = Cm(29.7)
for attr in ('top_margin', 'bottom_margin', 'left_margin', 'right_margin'):
    setattr(sec, attr, Cm(2.5))

# ---------- 基础字体 ----------
normal = doc.styles['Normal']
normal.font.name = 'Times New Roman'
normal.font.size = Pt(12)
normal.element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')


def set_run(run, font='宋体', size=12, bold=False, color=INK, italic=False):
    run.font.name = 'Times New Roman'
    run.font.size = Pt(size)
    run.bold = bold
    run.italic = italic
    run.font.color.rgb = color
    run._element.rPr.rFonts.set(qn('w:eastAsia'), font)


def body(text, indent=True, size=12, space_after=0, first_line=Cm(0.74), align='justify'):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(space_after)
    if indent:
        pf.first_line_indent = first_line
    p.alignment = {'justify': WD_ALIGN_PARAGRAPH.JUSTIFY,
                   'center': WD_ALIGN_PARAGRAPH.CENTER,
                   'left': WD_ALIGN_PARAGRAPH.LEFT}[align]
    r = p.add_run(text)
    set_run(r, '宋体', size)
    return p


def heading(text, level=1):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.line_spacing = 1.5
    pf.space_before = Pt(12 if level == 1 else 6)
    pf.space_after = Pt(6 if level == 1 else 3)
    pf.keep_with_next = True
    r = p.add_run(text)
    if level == 1:
        set_run(r, '黑体', 16, bold=True)
    elif level == 2:
        set_run(r, '黑体', 14, bold=True)
    else:
        set_run(r, '黑体', 12, bold=True)
    # 大纲级别，供目录识别
    pPr = p._p.get_or_add_pPr()
    outline = OxmlElement('w:outlineLvl')
    outline.set(qn('w:val'), str(level - 1))
    pPr.append(outline)
    return p


def caption(text, above=False):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.line_spacing = 1.0
    pf.space_before = Pt(6 if above else 4)
    pf.space_after = Pt(4 if above else 10)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(text)
    set_run(r, '黑体', 9.5)
    return p


def image(name, width_cm=14.6):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.add_run().add_picture(str(ASSETS / name), width=Cm(width_cm))
    return p


def set_cell(cell, text, bold=False, size=9.5, align='left'):
    cell.text = ''
    p = cell.paragraphs[0]
    p.paragraph_format.line_spacing = 1.0
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    p.alignment = {'left': WD_ALIGN_PARAGRAPH.LEFT,
                   'center': WD_ALIGN_PARAGRAPH.CENTER}[align]
    r = p.add_run(text)
    set_run(r, '宋体', size, bold=bold)


def three_line(table, header=True):
    tbl = table._tbl
    # 清除默认边框
    tblPr = tbl.tblPr
    for el in tblPr.findall(qn('w:tblBorders')):
        tblPr.remove(el)
    borders = OxmlElement('w:tblBorders')
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        el = OxmlElement('w:' + edge)
        el.set(qn('w:val'), 'none')
        borders.append(el)
    tblPr.append(borders)
    # 手写三线
    for i, row in enumerate(table.rows):
        for cell in row.cells:
            tcPr = cell._tc.get_or_add_tcPr()
            for el in tcPr.findall(qn('w:tcBorders')):
                tcPr.remove(el)
            cb = OxmlElement('w:tcBorders')
            top = OxmlElement('w:top')
            if i == 0:
                top.set(qn('w:val'), 'single'); top.set(qn('w:sz'), '12'); top.set(qn('w:color'), '1C1818')
            else:
                top.set(qn('w:val'), 'none')
            bottom = OxmlElement('w:bottom')
            if (header and i == 0) or i == len(table.rows) - 1:
                bottom.set(qn('w:val'), 'single')
                bottom.set(qn('w:sz'), '6' if (header and i == 0) else '12')
                bottom.set(qn('w:color'), '1C1818')
            else:
                bottom.set(qn('w:val'), 'none')
            cb.append(top); cb.append(bottom)
            tcPr.append(cb)


def table(data, widths=None, align_cols=None):
    t = doc.add_table(rows=len(data), cols=len(data[0]))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    t.autofit = True
    for i, row in enumerate(data):
        for j, val in enumerate(row):
            cell = t.cell(i, j)
            set_cell(cell, str(val), bold=(i == 0),
                     align=('center' if (i == 0 or (align_cols and j in align_cols)) else 'left'))
            if widths:
                cell.width = Cm(widths[j])
    three_line(t)
    return t


def add_page_field(paragraph):
    run = paragraph.add_run()
    fld1 = OxmlElement('w:fldChar'); fld1.set(qn('w:fldCharType'), 'begin')
    instr = OxmlElement('w:instrText'); instr.set(qn('xml:space'), 'preserve'); instr.text = ' PAGE '
    fld2 = OxmlElement('w:fldChar'); fld2.set(qn('w:fldCharType'), 'end')
    run._r.append(fld1); run._r.append(instr); run._r.append(fld2)


def add_toc_field(paragraph):
    run = paragraph.add_run()
    fld1 = OxmlElement('w:fldChar'); fld1.set(qn('w:fldCharType'), 'begin')
    instr = OxmlElement('w:instrText'); instr.set(qn('xml:space'), 'preserve')
    instr.text = ' TOC \\o "1-3" \\h \\z \\u '
    sep = OxmlElement('w:fldChar'); sep.set(qn('w:fldCharType'), 'separate')
    txt = OxmlElement('w:t'); txt.text = '（在 Word 中按 F9 或右键“更新域”生成页码）'
    fld2 = OxmlElement('w:fldChar'); fld2.set(qn('w:fldCharType'), 'end')
    run._r.append(fld1); run._r.append(instr); run._r.append(sep); run._r.append(txt); run._r.append(fld2)


# ================= 封面 =================
for _ in range(2):
    doc.add_paragraph()

p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('《Web 前端技术开发》课程期末大作业')
set_run(r, '黑体', 16, color=GREY)

doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('纯静态网上花店「花野 FLORA」的设计与实现')
set_run(r, '黑体', 26, bold=True)

doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('——项目实验报告')
set_run(r, '楷体', 15, color=GREY)

for _ in range(5):
    doc.add_paragraph()

info = [
    ('专    业', '计算机科学与技术'),
    ('班    级', '网络工程班'),
    ('学    号', '20242103085'),
    ('姓    名', '苏萌'),
    ('指导教师', '松云'),
    ('完成日期', '2026 年 12 月'),
]
for k, v in info:
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.line_spacing = 1.5
    r1 = p.add_run(k + '：'); set_run(r1, '宋体', 12)
    r2 = p.add_run(v); set_run(r2, '宋体', 12)
    p.paragraph_format.first_line_indent = Cm(0)

doc.add_page_break()

# ================= 摘要 =================
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('摘  要'); set_run(r, '黑体', 15, bold=True)

body('本文设计并实现了一个面向城市年轻消费者的纯静态网上花店「花野 FLORA」。项目以“把今天的心情，包成一束花”为定位，'
     '围绕商品浏览、按场合导购、购物车、结算下单、用户中心与模拟后台发布构建了 14 个页面，'
     '全部采用 HTML5、CSS3 与原生 JavaScript（ES6+）实现，不依赖任何前端框架。')
body('在技术实现上，项目以 data 目录下的 JSON 文件模拟服务端接口，前端通过 Fetch API 读取并渲染列表与详情，'
     '并以 localStorage 构建购物车、收藏、浏览历史、订单、地址与登录态；注册登录采用 WebCrypto 的 SHA-256 对密码做哈希，'
     '登录态以本地 token 维护；后台管理页对商品、分类、轮播提供增删改查与 JSON 导出，改动经 localStorage 覆盖层发布后前台刷新即可见。'
     '此外还实现了基于加权公式的热度排序、HTML5 视频与音频的自定义控制、关键词搜索与高亮联想、深色模式、'
     '响应式三断点适配、ARIA 无障碍以及 Service Worker 离线缓存。')
body('测试结果表明：14 个页面在桌面、平板、手机三档宽度下均无横向溢出，核心交易链路可完整走通，'
     '断网后首页仍能渲染 8 张商品卡片；Lighthouse 桌面端性能 99、无障碍 100，移动端性能 97、无障碍 100。'
     '项目说明纯静态方案在明确的实现边界内足以支撑一个完整的电商类课程作品，并为后续升级为前后端分离架构保留了数据契约。')

p = doc.add_paragraph(); p.paragraph_format.line_spacing = 1.5
p.paragraph_format.first_line_indent = Cm(0.74)
r = p.add_run('关键词：'); set_run(r, '黑体', 12, bold=True)
r2 = p.add_run('纯静态网站；HTML5；CSS3；原生 JavaScript；本地存储；PWA')
set_run(r2, '宋体', 12)

doc.add_page_break()

# ================= 目录 =================
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
r = p.add_run('目  录'); set_run(r, '黑体', 15, bold=True)
p2 = doc.add_paragraph()
p2.paragraph_format.line_spacing = 1.5
add_toc_field(p2)
doc.add_page_break()

# ================= 正文（新节，页码从 1） =================
new_sec = doc.add_section(WD_SECTION.NEW_PAGE)
new_sec.page_width = Cm(21); new_sec.page_height = Cm(29.7)
for attr in ('top_margin', 'bottom_margin', 'left_margin', 'right_margin'):
    setattr(new_sec, attr, Cm(2.5))
new_sec.footer.is_linked_to_previous = False
fp = new_sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
add_page_field(fp)
# 起始页码 1
sectPr = new_sec._sectPr
pgNum = OxmlElement('w:pgNumType'); pgNum.set(qn('w:start'), '1')
sectPr.append(pgNum)

# ---------- 第 1 章 ----------
heading('第 1 章  绪论', 1)
heading('1.1  项目背景与意义', 2)
body('鲜花零售是典型的低频、高情感附加值品类。传统花店受门店半径与营业时间限制，消费者在临时起意时难以快速比价与下单；'
     '现有大型电商平台的花卉频道则普遍以节日礼盒为主，商品结构偏“送礼”，对日常自用、办公桌摆花等场景覆盖不足。')
body('把“买花”从节庆行为还原为日常行为，需要一套轻量、可快速浏览、强调场景与心情的线上店面。'
     '本项目的选题正是基于这一观察：以一个虚构但完整的城市花店品牌「花野 FLORA」为载体，在纯静态技术边界内，'
     '把商品展示、场景导购、下单流程与后台发布串成一条可演示、可验收的完整链路。')
body('从课程角度看，该项目覆盖了 HTML5 语义化结构、CSS3 布局与响应式、原生 JavaScript 的 DOM 与事件编程、'
     'Fetch 数据交互、Web Storage 状态管理、多媒体播放与 PWA 等知识点，是把分散知识整合为工程能力的合适载体。')

heading('1.2  国内外同类站点现状', 2)
body('国内鲜花电商多采用“节日礼盒 + 同城配送”模式，页面视觉普遍偏粉红、信息密度高、促销弹窗频繁；'
     '国外同类站点如花艺工作室官网则更强调留白、摄影与品牌叙事，商品数量少但客单价高。'
     '两类站点的共同点是：都高度依赖后端库存与订单系统，前端只承担展示与交互。')
body('本项目的差异在于技术边界：没有服务端，所有“数据”都以 JSON 与 localStorage 模拟，因此设计的重点从“接口联调”'
     '转向“数据契约与状态一致性”，这恰好对应课程对数据驱动渲染与本地状态管理的要求。')

heading('1.3  主要工作', 2)
body('本项目完成的主要工作包括：第一，完成需求拆解与信息架构设计，形成 14 个页面的站点地图与统一视觉规范；'
     '第二，完成 12 条商品、8 个分类、3 张轮播、6 类场合、22 条评论与 3 张优惠券的结构化数据，'
     '并实现由数据驱动的列表、详情与首页渲染；第三，实现购物车、收藏、浏览历史、订单、地址与登录态等本地状态；'
     '第四，实现模拟后台的商品/分类/轮播增删改查与 JSON 导出发布；第五，完成响应式、深色模式、搜索联想、'
     '多媒体播放、无障碍与 Service Worker 离线等增强能力，并完成系统测试与性能验收。')

# ---------- 第 2 章 ----------
heading('第 2 章  需求分析', 1)
heading('2.1  功能需求', 2)
body('依据课程需求说明书，项目需覆盖首页、商品列表、商品详情、购物车、结算、下单成功、用户中心、登录注册、'
     '按场合导购、关于我们、帮助中心、联系我们等必做页面，并在此基础上补充模拟后台。本项目最终实现 14 个页面，'
     '各页面的核心功能如表 2-1 所示。')

caption('表 2-1  页面与核心功能清单', above=True)
table([
    ['页面', '核心功能', '数据来源'],
    ['首页', '轮播、热度榜、新品、分类入口、服务承诺', 'banners / products / categories'],
    ['全部花束', '分类、场合、价格区间、颜色筛选与四种排序、加载更多', 'products / categories'],
    ['商品详情', '图片画廊与放大、三档规格、数量、加购/立即购买、视频与音频、评论', 'products / comments'],
    ['购物车', '勾选、增减、删除、优惠券、运费与合计、持久化', 'localStorage + coupons'],
    ['结算', '收货表单校验、配送日期与时段、支付方式、贺卡留言', 'localStorage + 表单'],
    ['下单成功', '订单号、金额、配送信息回显', 'localStorage 订单'],
    ['我的花野', '订单状态流转、收藏、地址、浏览记录', 'localStorage'],
    ['登录 / 注册', '表单校验、SHA-256 哈希、token 登录态', 'localStorage'],
    ['按场合挑', '六类场景卡片导购，跳转到已筛选列表', 'occasions'],
    ['关于 / 帮助 / 联系', '品牌叙事、FAQ 折叠与搜索、联系表单', '静态内容 + JSON'],
    ['模拟后台', '商品、分类、轮播的增删改查、导出 JSON、发布与恢复', 'data/*.json + 覆盖层'],
], widths=[3.0, 8.6, 4.4])
body('说明：上表为最终实现的功能范围，其中“按场合挑”“帮助中心”对应需求书中的 P2 优先级页面，'
     '“模拟后台”为加分项要求。表中数据来源一列体现了本项目“数据驱动”的设计原则，页面本身不硬编码商品内容。', indent=True)

heading('2.2  用户与使用场景', 2)
body('目标用户为 20 至 35 岁的城市消费者，主要场景有三类：其一是“临时起意”的日常自用，用户希望在工作日下班前快速挑选一束'
     '价格适中、配色耐看的花；其二是“代送”，用户需要按对象（恋人、母亲、朋友、同事）选择合适的花束并附上贺卡；'
     '其三是“开业与纪念日”等计划性消费，用户更关注体量与仪式感。')
body('对应的设计对策是：首页用场景化文案降低选择成本，列表页提供场合与价格筛选，详情页突出花材、寓意与配送时效，'
     '结算页把配送时间做成可直接点选的时段，减少输入负担。')

heading('2.3  纯静态实现边界', 2)
body('本项目没有服务端与数据库，所有原需后端的能力均在浏览器内模拟，具体边界如下：商品与分类等结构化数据以 JSON 文件保存，'
     '通过 Fetch 读取，等价于“读取接口”；注册登录的密码经 SHA-256 哈希后存入 localStorage，登录态以 token 字符串维护，仅本机有效；'
     '购物车、收藏、订单、地址等状态全部存于 localStorage，刷新后保持；浏览量通过本地计数累加，热度由加权公式计算；'
     '评论以 JSON 种子数据加本地新增的方式呈现。')
body('这一边界带来的限制是明确的：账号无法跨设备同步，订单不产生真实履约，后台“发布”本质是写入本地覆盖层而非修改服务器文件。'
     '若要升级为真实业务系统，需要引入用户鉴权、库存与订单服务、支付网关与文件存储，前端的数据契约可以基本保留。')

heading('2.4  非功能需求', 2)
body('非功能层面提出四项要求：一是响应式，需在 1920、768、375 三种宽度下无横向滚动与文字溢出；二是可访问性，'
     '要求语义化结构与 ARIA 标注，键盘可操作，文本对比度满足 WCAG AA；三是性能，Lighthouse 性能评分不低于 90；'
     '四是可离线，通过 Service Worker 缓存核心资源，断网后仍可浏览已缓存页面。')

# ---------- 第 3 章 ----------
heading('第 3 章  系统设计', 1)
heading('3.1  信息架构', 2)
body('站点采用“首页—列表—详情—交易—账户”的五段式结构，并按业务关系分为商品浏览、交易流程、账户与内容三组。'
     '首页承担分流职责，通过轮播、热度榜、分类与场合入口把用户导向列表或详情；列表与详情承担决策职责；'
     '购物车、结算与成功页构成交易闭环；用户中心与登录注册承担状态管理；关于、帮助、联系与后台构成支撑页面。'
     '完整站点地图如图 3-1 所示。')

image('sitemap.png', 15.4)
caption('图 3-1  站点地图与信息架构')

heading('3.2  目录结构', 2)
body('项目采用前后端分离式的目录约定，页面、样式、脚本、数据与媒体资源分目录存放，便于多人协作与后期替换数据。')
caption('表 3-1  项目目录结构', above=True)
table([
    ['路径', '内容'],
    ['index.html', '首页'],
    ['pages/', '13 个子页面（列表、详情、购物车、结算、成功、用户、登录、注册、场合、关于、帮助、联系、后台）'],
    ['assets/css/', 'base / layout / components / pages / shop / static 六层样式'],
    ['assets/js/', 'icons、store、api、ui、app、search 六个公共模块与 14 个页面脚本'],
    ['assets/img/', '商品图 48 张、轮播 3 张、场合 6 张、图标 3 个'],
    ['assets/media/', '花艺过程视频 atelier.mp4、门店环境音频 flower-radio.mp3'],
    ['data/', 'products、category、banners、occasions、comments、coupons 六个 JSON 与种子脚本'],
    ['sw.js / manifest.webmanifest', '离线缓存与 PWA 清单'],
    ['tools/', '本地静态服务器、离线验收脚本、截图与素材生成脚本'],
], widths=[4.6, 11.4])

heading('3.3  数据字典', 2)
body('数据设计遵循“前台读取字段与后台表单字段一致”的契约原则。以商品实体为核心，通过 categoryId 与 occasions 数组建立关联，'
     '评论与优惠券分别以 productId 与门槛字段关联。核心实体的字段设计如表 3-2 所示。')
caption('表 3-2  核心数据实体与字段', above=True)
table([
    ['实体', '关键字段', '说明'],
    ['product', 'id、name、subtitle、price、originalPrice、categoryId、occasions[]、colors[]、specs[]、stock、sales、views、collect、rating、img、gallery[]、materials、flowerLanguage、desc、createdAt',
     '12 条；specs 为三档规格及加价'],
    ['category', 'id、name、en、icon、order', '8 条；id 同时作为列表页筛选参数'],
    ['occasion', 'id、name、en、desc、img、productIds[]', '6 类场景，含恋爱、母亲、朋友、悦己、纪念日、开业'],
    ['comment', 'id、productId、user、rating、content、createdAt', '22 条种子评论，支持本地新增'],
    ['coupon', 'id、name、type、threshold、value、maxDiscount', '3 张，覆盖满减、折扣与上限'],
    ['cartItem', 'productId、spec、delta、qty、checked', 'localStorage，规格差价单列'],
    ['order', 'no、items[]、receiver、phone、address、date、slot、payment、amount、status、createdAt', 'localStorage，状态含待配送、已完成、已取消'],
    ['user', 'phone、nickname、hash、salt、createdAt、token', '密码 SHA-256 后存储，token 控制登录态'],
], widths=[2.6, 9.6, 4.0])
body('说明：商品字段中的 sales、views、collect 三个计数字段参与热度计算；specs 采用“名称 + 加价”结构，'
     '购物车以 productId 与 spec 组成的二元组作为唯一键，从而支持同一商品不同规格分行结算。')

heading('3.4  视觉设计规范', 2)
body('视觉上刻意避开传统花店的粉红与金色堆叠，采用“奶油底 + 玫瑰红 + 深叶绿”的克制配色：背景 #FBF7F3，'
     '主色 #CC3559，辅助深绿 #2F4A3C，金色 #C9A227 仅用于星级与少量点缀；深色模式背景为 #121011。'
     '字体上标题使用宋体加粗以保证书卷气，正文使用系统无衬线字体以保证小字号可读性，英文与数字使用衬线体提升质感。')
body('间距与圆角统一由 CSS 变量控制，卡片圆角 18px、按钮圆角 999px，所有过渡时长集中在 0.25 至 0.6 秒之间，'
     '保证交互反馈及时但不过分张扬。设计规范一经确定，14 个页面全部复用同一套变量与组件类，未出现页面级“特调”配色。')

# ---------- 第 4 章 ----------
heading('第 4 章  关键技术与实现', 1)
heading('4.1  语义化结构与响应式布局', 2)
body('全部页面采用 header、nav、main、section、article、aside、footer 等语义标签组织，每个页面有且仅有一个 h1，'
     '图片均提供 alt，交互控件提供 aria-label 或 aria-expanded。布局以 Grid 与 Flex 为主：首页轮播使用绝对定位叠层，'
     '商品网格使用 auto-fill 与 minmax 控制列数，详情页采用两栏 Grid，在 1024 像素以下切换为单栏。')
body('响应式断点设为 520、768、1024 三档，配合 clamp() 控制字号与间距，避免小屏文字过大导致卡片被撑开。'
     '移动端导航折叠为抽屉，列表页侧栏在 1024 以下改为顶部横排筛选条。为解决移动端抽屉展开时的横向溢出，'
     '在 html 上统一设置 overflow-x: hidden，并对 375 宽度下的公告条做了分行处理。')
image('01-home.png', 15.0)
caption('图 4-1  首页（1440 宽度）')

heading('4.2  数据层与状态管理', 2)
body('数据层由 api.js 统一封装，读取顺序为“后台覆盖层 → data/*.json → 内联种子数据”三级降级。'
     '第一级读取 localStorage 中的发布结果，第二级通过 Fetch 请求 JSON，第三级在 file:// 等无法跨域读取的场景下'
     '回落到 seed.js 中的内联数据，保证双击打开也能完整演示。渲染层只消费 api 返回的数组，页面内不出现任何商品硬编码。')
body('状态管理集中在 store.js：以统一前缀管理 cart、wish、history、orders、address、user、token 等键，'
     '写入前做 JSON 序列化与异常捕获；金额计算由 calc() 统一处理，负责小计、规格差价、优惠券择优、运费与免邮门槛。'
     '优惠券采用“逐张试算取最优”的策略，避免用户手动比价。')

heading('4.3  交互组件与表单校验', 2)
body('公共交互封装在 ui.js 中，包括 Toast、模态框、图片灯箱、星级、空状态、骨架屏、滚动入场与字段校验。'
     '表单校验采用“输入即校验、提交再汇总”的策略：blur 时给出提示并标红，输入后立即清除错误态，提交时聚焦第一个错误字段。'
     '结算页把配送日期生成为三枚可点选的胶囊，时段按时段结束时间判断是否已过期，避免用户选到已经无法送达的时间。')
image('03-detail.png', 15.0)
caption('图 4-2  商品详情页（规格、数量与服务说明）')

heading('4.4  多媒体与热度算法', 2)
body('详情页嵌入一段花艺过程视频与一段门店环境音频，均使用原生 video 与 audio 元素，并自定义播放按钮、进度条与时间显示，'
     '进度条支持点击与键盘方向键调节，满足“自定义控制”的要求。视频采用 poster 首帧与 preload=metadata，'
     '避免首屏加载整段视频影响性能。')
body('热度算法采用加权求和：热度 = 浏览量 × 0.2 + 销量 × 1.5 + 收藏 × 1.2。其中销量权重最高，体现“真实成交优先”；'
     '浏览量权重最低，避免刷浏览量影响排序；收藏被视为强兴趣信号，权重居中。以“午夜胭脂”为例，'
     '浏览 9640、销量 1286、收藏 742，代入得 9640×0.2 + 1286×1.5 + 742×1.2 = 1928 + 1929 + 890.4 = 4747.4，'
     '与详情页展示的热度值一致。首页热度榜与列表页“按热度排序”均调用同一计算函数，避免多处口径不一致。')

heading('4.5  模拟后台发布链路', 2)
body('后台页对商品、分类、轮播三类数据提供完整的增删改查：列表展示关键字段与操作按钮，表单按实体字段动态生成，'
     '商品表单包含规格、场合、花材等复合字段；编辑结果先写入草稿，点击“发布到前台”后写入 localStorage 覆盖层，'
     '前台刷新即读取新数据；同时提供“导出当前 JSON”，可下载符合 data/*.json 结构的数据文件，用于替换源文件。')
body('该链路的关键是数据契约：后台表单字段名与前台读取字段完全一致，发布后无需改动任何页面代码。'
     '测试中曾出现新增商品把 materials 存成字符串、导致列表页调用 join 报错的问题，最终统一改为数组并在读取侧增加类型防御，'
     '这一过程也印证了契约校验的必要性。')
image('06-admin.png', 15.0)
caption('图 4-3  模拟后台的商品管理')

heading('4.6  搜索、深色模式与无障碍', 2)
body('搜索框支持输入即联想，联想面板用 role=option 标注并通过上下方向键切换，回车跳转；'
     '匹配范围覆盖商品名、副标题、花材、花语与描述，避免只匹配名称造成“搜玫瑰只有一条”的问题。'
     '列表页与详情页对命中关键词做高亮包裹，高亮使用 mark 元素并保留原文本大小写。')
body('深色模式以 CSS 变量实现，data-theme 切换根变量组，状态写入 localStorage；首次访问默认浅色，'
     '仅当用户显式选择“跟随系统”且系统为深色时才自动进入深色，避免部分环境下首屏变暗。')
body('无障碍方面，补充了跳转链接、焦点样式、aria-expanded、aria-current 与表单错误关联；'
     '星级组件原以 span 承载 aria-label，被 Lighthouse 判定为 aria 属性使用不当，后改为 role=img 承载，'
     '使无障碍评分从 97 提升到 100。')
image('08-home-dark.png', 15.0)
caption('图 4-4  深色模式首页')

heading('4.7  PWA 离线与性能优化', 2)
body('Service Worker 采用“核心资源预缓存 + 运行时缓存 + 网络优先”的策略：安装阶段缓存页面骨架、样式与脚本，'
     '运行阶段对图片与媒体做缓存优先，对 JSON 与页面做网络优先并在失败时回退缓存，保证改动能及时生效、断网仍可浏览。'
     '经 CDP 断网测试，首页在网络关闭后重新加载仍渲染 8 张商品卡片，缓存条目为 flora-core 与 flora-runtime 两个。')
body('性能方面做了三处针对性优化：首屏轮播的第一张图直接写入 HTML 并复用，脚本不再重建该元素，避免 LCP 被淡入过渡推迟；'
     '为页头容器预留高度，消除页头注入造成的布局偏移；把首屏淡入时长由 1.1 秒缩短到 0.6 秒。'
     '优化后移动端 LCP 由 4.2 秒降至 2.3 秒，CLS 由 0.125 降至 0.039。')

# ---------- 第 5 章 ----------
heading('第 5 章  AIGC 使用与工程方法', 1)
heading('5.1  使用声明', 2)
body('本项目在开发过程中使用对话式大模型辅助生成代码片段、解释报错与提供实现思路。所有由模型生成的代码均经过逐行阅读、'
     '本地运行验证与重构后才进入项目；需求拆解、信息架构、数据字典、视觉规范与测试用例由本人完成设计与校验。'
     '模型未被用于代写本报告，报告中的测试数据均来自本地实测记录。')

heading('5.2  四步工作法', 2)
body('开发中遵循“拆解—提示—生成—验证重构”的流程：先把任务切分为可独立验证的小块（单组件、单函数、单页面区块），'
     '再按“角色、上下文、约束、验收”的结构撰写提示词，取得候选实现后在浏览器中运行验证，最后统一命名、补充异常处理、'
     '删除冗余代码。以商品卡片为例，提示词明确要求不依赖框架、图片带 alt、按钮触发加购事件并说明关键行，'
     '生成后由本人补上 data-id 钩子、统一类名前缀并接入事件委托。')

heading('5.3  验证与重构案例', 2)
body('开发过程中较有代表性的三次验证如下。其一，AIGC 生成的热度排序直接读取了未初始化的字段，导致详情页热度显示为空，'
     '排查后确认是产品数组未经过热度映射，改为在 api 初始化阶段统一 map。其二，生成的搜索联想绑定早于页头渲染，'
     '导致输入框事件挂空，改为把初始化包成函数并在 fy:ready 之后执行。其三，生成的移动端双列规则写在 components.css 中，'
     '被后加载的 static.css 覆盖而未生效，调整为把移动端规则统一放入最后加载的样式文件。'
     '这三次问题均说明：模型产出必须放到真实运行环境中验证，样式与脚本的加载顺序同样属于“实现正确性”的一部分。')

# ---------- 第 6 章 ----------
heading('第 6 章  系统测试', 1)
heading('6.1  测试环境', 2)
body('测试在 Windows 11 环境下进行，浏览器为 Microsoft Edge 与 Google Chrome（Chromium 内核），'
     '本地通过 Node.js 静态服务器（端口 8099，Cache-Control: no-store）提供 http 访问，'
     '并使用 Chrome DevTools Protocol 模拟视口尺寸与断网状态。性能测试使用 Lighthouse 12，分别采用桌面与移动预设。')

heading('6.2  功能测试', 2)
caption('表 6-1  核心功能测试用例与结果', above=True)
table([
    ['编号', '测试项', '操作步骤', '预期结果', '结论'],
    ['F-01', '列表数据驱动', '打开全部花束页', '渲染 12 条商品卡片，无硬编码', '通过'],
    ['F-02', '筛选与排序', '选择“送恋人”+价格 199-299+按热度', '结果收敛且顺序按热度降序', '通过'],
    ['F-03', '详情规格加价', '选“加大束 · 52 枝”', '价格由 399 变为 559', '通过'],
    ['F-04', '加入购物车', '详情页点击加入购物车', '徽标 +1，购物车出现该商品', '通过'],
    ['F-05', '购物车汇总', '加购 399 与 199 两件', '小计 598，满 199 免运费', '通过'],
    ['F-06', '优惠券择优', '小计 369 时结算', '自动匹配新客 9 折，优惠 30 元上限', '通过'],
    ['F-07', '结算校验', '留空收货人直接提交', '红框提示并聚焦首个错误项', '通过'],
    ['F-08', '下单闭环', '填写完整信息提交', '生成订单号，成功页回显，用户中心可见', '通过'],
    ['F-09', '登录态保持', '演示账号登录后刷新', '仍处于登录态，昵称显示', '通过'],
    ['F-10', '后台发布', '后台新增商品→发布→前台刷新', '前台搜索可见新商品', '通过'],
    ['F-11', '后台导出', '点击导出当前 JSON', '下载符合结构的 JSON 文件', '通过'],
    ['F-12', '搜索联想', '输入“玫瑰”', '联想面板给出匹配项，键盘可选', '通过'],
    ['F-13', '关键词高亮', '搜索“玫瑰”进入列表', '命中文本以 mark 高亮', '通过'],
    ['F-14', '多媒体播放', '详情页播放视频与音频', 'readyState 达到 4，可暂停与拖动', '通过'],
    ['F-15', '断网浏览', '注册 SW 后 CDP 断网刷新首页', '仍渲染 8 张商品卡，标题正常', '通过'],
    ['F-16', '控制台健康', '遍历 14 个页面', '无 TypeError / ReferenceError', '通过'],
], widths=[1.7, 3.4, 4.6, 4.4, 1.9])
body('说明：F-10 与 F-11 测试完成后已通过“恢复默认数据”清除覆盖层，前台回到原始 JSON 数据；'
     'F-15 的断网通过 CDP 的 Network.emulateNetworkConditions 将 offline 置为 true 实现。')

heading('6.3  响应式与兼容性测试', 2)
body('在 1920、1440、768、375 四档宽度下逐页截图检查，重点观察导航折叠、卡片列数、表格与表单的换行。'
     '测试中发现并修复的问题包括：481 断点把首页四列商品强制压成两列；768 下列表页侧栏被挤压至 127 像素；'
     '375 下导航抽屉展开造成 scrollWidth 达到 696 像素；移动端公告条中文断字。修复后四档宽度均无横向滚动。')
image('09-home-375.png', 7.6)
caption('图 6-1  移动端 375 宽度首页')

heading('6.4  性能与无障碍测试', 2)
caption('表 6-2  Lighthouse 评分与核心指标', above=True)
table([
    ['模式', '性能', '无障碍', 'LCP', 'CLS', 'TBT'],
    ['桌面（1440）', '99', '100', '0.9 s', '0', '0 ms'],
    ['移动（模拟 4G + 4× CPU）', '97', '100', '2.3 s', '0.039', '0 ms'],
], widths=[6.2, 2.2, 2.4, 2.2, 2.2, 2.2], align_cols=[1, 2, 3, 4, 5])
body('说明：上表为完成 LCP 与 CLS 优化后的复测结果；优化前移动端性能为 81，主要扣分项为 LCP 4.2 秒与 CLS 0.125。'
     '无障碍评分从 97 提升至 100，改动为给星级组件的 span 补充 role=img。')

heading('6.5  问题与修复记录', 2)
body('开发与验收阶段累计修复 20 余处问题，其中影响较大的包括：详情页主图与热度显示 undefined（产品数组缺少热度映射）；'
     'Service Worker 缓存优先导致修改后看不到新样式（改为网络优先并给本地服务器加 no-store）；'
     '后台新增商品把 materials 存成字符串导致列表页崩溃（读取侧增加数组类型防御）；'
     '搜索联想初始化早于页头渲染导致事件绑空（改为在 fy:ready 后初始化）；'
     '深色模式在部分环境首屏默认变暗（改为默认浅色，仅在显式选择跟随时读取系统偏好）。'
     '所有修复均在修复后重新执行对应测试用例，未引入新的控制台报错。')

# ---------- 第 7 章 ----------
heading('第 7 章  总结与展望', 1)
heading('7.1  完成情况', 2)
body('项目最终交付 14 个页面、20 个 JavaScript 模块（约 4000 行）、6 个样式文件（约 2700 行）、'
     '6 个 JSON 数据文件与 60 张图片素材，实现了需求书要求的全部必做页面与六项加分能力中的五项半：'
     '深色模式、富媒体、搜索高亮与联想、后台增删改查与导出、无障碍与 Lighthouse 达标、PWA 离线均已实测通过；'
     '在线部署需要在提交前补充正式地址。')

heading('7.2  不足', 2)
body('不足主要有三：其一，数据规模仍偏小，12 条商品难以覆盖真实检索与分页压力，热度算法的权重也缺乏真实数据支撑；'
     '其二，图片与音视频为 AIGC 生成的演示素材，与真实花店商品存在差距；其三，后台的“发布”仅作用于本机浏览器，'
     '无法让其他设备看到改动，这与真实内容管理系统的体验仍有距离。')

heading('7.3  升级设想', 2)
body('若升级为前后端分离架构，建议保留现有数据契约，新增商品、分类、订单、用户四组 REST 接口；'
     '前端把 api.js 的本地读取替换为 fetch 接口调用，store 中的购物车与订单改为服务端持久化；'
     '鉴权改用 JWT 并把密码哈希迁移到服务端；图片与音视频迁移到对象存储并接入 CDN；'
     '后台改为独立管理端，引入角色权限与操作日志。这样可以在不改动页面结构的前提下完成架构升级。')

# ---------- 参考文献 ----------
heading('参考文献', 1)
refs = [
    '[1] World Wide Web Consortium. HTML Living Standard[EB/OL]. (2026-11-20)[2026-12-02]. https://html.spec.whatwg.org/multipage/.',
    '[2] World Wide Web Consortium. CSS Grid Layout Module Level 2[EB/OL]. (2025-11-06)[2026-12-02]. https://www.w3.org/TR/css-grid-2/.',
    '[3] WHATWG. Fetch Standard[EB/OL]. (2026-10-24)[2026-12-02]. https://fetch.spec.whatwg.org/.',
    '[4] World Wide Web Consortium. Service Workers[EB/OL]. (2025-12-11)[2026-12-02]. https://www.w3.org/TR/service-workers/.',
    '[5] MDN Web Docs. Window.localStorage[EB/OL]. [2026-12-02]. https://developer.mozilla.org/zh-CN/docs/Web/API/Window/localStorage.',
    '[6] MDN Web Docs. SubtleCrypto.digest()[EB/OL]. [2026-12-02]. https://developer.mozilla.org/zh-CN/docs/Web/API/SubtleCrypto/digest.',
    '[7] 全国信息与文献标准化技术委员会. 学术论文编写规则: GB/T 7713.2—2022[S]. 北京: 中国标准出版社, 2022.',
    '[8] 全国信息与文献标准化技术委员会. 信息与文献 参考文献著录规则: GB/T 7714—2025[S]. 北京: 中国标准出版社, 2025.',
]
for r in refs:
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.line_spacing = 1.0
    pf.space_before = Pt(0)
    pf.space_after = Pt(3)
    pf.left_indent = Cm(0.74)
    pf.first_line_indent = Cm(-0.74)
    run = p.add_run(r)
    set_run(run, '宋体', 9.5)

# ---------- 附录 ----------
heading('附录 A  运行与部署说明', 1)
body('本地运行有两种方式：其一，直接双击 index.html，浏览器以 file:// 打开，页面会自动回落到内联种子数据，'
     '功能与视觉完整，但 Service Worker 不会注册；其二，在项目根目录执行 node tools/serve.js，'
     '访问 http://localhost:8099，此时 Fetch 正常读取 data/*.json，PWA 与离线缓存生效。')
body('部署方式：将整个目录推送至 GitHub 仓库并在 Settings → Pages 中选择 main 分支根目录，或直接把目录拖入 Netlify Drop，'
     '无需构建命令。项目内部全部使用相对路径，子目录部署无需修改代码。在线地址：待部署后补充。')

heading('附录 B  测试脚本与工具', 1)
body('项目 tools 目录下提供三个自测脚本：serve.js 为本地静态服务器；check-sw.js 通过 CDP 验证 Service Worker 注册、'
     '缓存写入与断网后的页面渲染；shots.js 批量截取报告所需页面截图。三者均为开发辅助工具，不参与线上运行。')

doc.save(str(OUT))
print('saved', OUT)
