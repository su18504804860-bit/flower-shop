# -*- coding: utf-8 -*-
"""生成《Web 前端大作业实验报告》.docx（论文格式，字数控制在 6000 内）"""
from pathlib import Path
from docx import Document
from docx.shared import Pt, Cm, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

ROOT = Path(r'C:\Users\S7766\Desktop\flower-shop')
ASSETS = ROOT / 'deliverables' / 'assets'
OUT = ROOT / 'deliverables' / 'Web 前端大作业实验报告_20242103085_苏萌.docx'

INK = RGBColor(0x1C, 0x18, 0x18)
GREY = RGBColor(0x66, 0x5C, 0x58)

doc = Document()

sec = doc.sections[0]
sec.page_width = Cm(21)
sec.page_height = Cm(29.7)
for attr in ('top_margin', 'bottom_margin', 'left_margin', 'right_margin'):
    setattr(sec, attr, Cm(2.5))

normal = doc.styles['Normal']
normal.font.name = 'Times New Roman'
normal.font.size = Pt(12)
normal.element.rPr.rFonts.set(qn('w:eastAsia'), '宋体')


def set_run(run, font='宋体', size=12, bold=False, color=INK):
    run.font.name = 'Times New Roman'
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = color
    run._element.rPr.rFonts.set(qn('w:eastAsia'), font)


def body(text, size=12, space_after=0, indent=True):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.line_spacing = 1.5
    pf.space_before = Pt(0)
    pf.space_after = Pt(space_after)
    if indent:
        pf.first_line_indent = Cm(0.74)
    p.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    r = p.add_run(text)
    set_run(r, '宋体', size)
    return p


def heading(text, level=1):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.line_spacing = 1.5
    pf.space_before = Pt(10 if level == 1 else 6)
    pf.space_after = Pt(4 if level == 1 else 2)
    pf.keep_with_next = True
    r = p.add_run(text)
    set_run(r, '黑体', 15 if level == 1 else 13 if level == 2 else 12, bold=True)
    pPr = p._p.get_or_add_pPr()
    outline = OxmlElement('w:outlineLvl')
    outline.set(qn('w:val'), str(level - 1))
    pPr.append(outline)
    return p


def caption(text, above=False):
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.line_spacing = 1.0
    pf.space_before = Pt(5 if above else 3)
    pf.space_after = Pt(3 if above else 8)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run(text)
    set_run(r, '黑体', 9.5)
    return p


def image(name, width_cm=14.2):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(5)
    p.paragraph_format.space_after = Pt(2)
    p.add_run().add_picture(str(ASSETS / name), width=Cm(width_cm))
    return p


def set_cell(cell, text, bold=False, size=9.5, center=False):
    cell.text = ''
    p = cell.paragraphs[0]
    p.paragraph_format.line_spacing = 1.0
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(2)
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER if center else WD_ALIGN_PARAGRAPH.LEFT
    r = p.add_run(text)
    set_run(r, '宋体', size, bold=bold)


def three_line(table):
    tbl = table._tbl
    tblPr = tbl.tblPr
    for el in tblPr.findall(qn('w:tblBorders')):
        tblPr.remove(el)
    borders = OxmlElement('w:tblBorders')
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        el = OxmlElement('w:' + edge)
        el.set(qn('w:val'), 'none')
        borders.append(el)
    tblPr.append(borders)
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
            if i == 0:
                bottom.set(qn('w:val'), 'single'); bottom.set(qn('w:sz'), '6'); bottom.set(qn('w:color'), '1C1818')
            elif i == len(table.rows) - 1:
                bottom.set(qn('w:val'), 'single'); bottom.set(qn('w:sz'), '12'); bottom.set(qn('w:color'), '1C1818')
            else:
                bottom.set(qn('w:val'), 'none')
            cb.append(top); cb.append(bottom)
            tcPr.append(cb)


def table(data, widths=None, align_cols=None):
    t = doc.add_table(rows=len(data), cols=len(data[0]))
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate(data):
        for j, val in enumerate(row):
            cell = t.cell(i, j)
            set_cell(cell, str(val), bold=(i == 0),
                     center=(i == 0 or (align_cols and j in align_cols)))
            if widths:
                cell.width = Cm(widths[j])
    three_line(t)
    return t


def add_page_field(p):
    run = p.add_run()
    f1 = OxmlElement('w:fldChar'); f1.set(qn('w:fldCharType'), 'begin')
    it = OxmlElement('w:instrText'); it.set(qn('xml:space'), 'preserve'); it.text = ' PAGE '
    f2 = OxmlElement('w:fldChar'); f2.set(qn('w:fldCharType'), 'end')
    run._r.append(f1); run._r.append(it); run._r.append(f2)


def add_toc_field(p):
    run = p.add_run()
    f1 = OxmlElement('w:fldChar'); f1.set(qn('w:fldCharType'), 'begin')
    it = OxmlElement('w:instrText'); it.set(qn('xml:space'), 'preserve')
    it.text = ' TOC \\o "1-3" \\h \\z \\u '
    sep = OxmlElement('w:fldChar'); sep.set(qn('w:fldCharType'), 'separate')
    t = OxmlElement('w:t'); t.text = '（在 Word 中右键“更新域”生成页码）'
    f2 = OxmlElement('w:fldChar'); f2.set(qn('w:fldCharType'), 'end')
    for el in (f1, it, sep, t, f2):
        run._r.append(el)


# ===== 封面 =====
for _ in range(2):
    doc.add_paragraph()

p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
set_run(p.add_run('《Web 前端技术开发》课程期末大作业'), '黑体', 16, color=GREY)

doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
set_run(p.add_run('纯静态网上花店「花野 FLORA」的设计与实现'), '黑体', 24, bold=True)

doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
set_run(p.add_run('——项目实验报告'), '楷体', 15, color=GREY)

for _ in range(5):
    doc.add_paragraph()

for k, v in [('专    业', '计算机科学与技术'), ('班    级', '网络工程班'),
             ('学    号', '20242103085'), ('姓    名', '苏萌'),
             ('指导教师', '米增'), ('完成日期', '2026 年 12 月')]:
    p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.line_spacing = 1.5
    set_run(p.add_run(k + '：'), '宋体', 12)
    set_run(p.add_run(v), '宋体', 12)

doc.add_paragraph()
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
set_run(p.add_run('在线访问：https://su18504804860-bit.github.io/flower-shop/'), '宋体', 10.5, color=GREY)

doc.add_page_break()

# ===== 摘要 =====
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
set_run(p.add_run('摘  要'), '黑体', 15, bold=True)

body('本文设计并实现纯静态网上花店「花野 FLORA」，围绕浏览、导购、交易、账户与后台构建 14 个页面，全部使用 HTML5、CSS3 与原生 JavaScript，'
     '不依赖框架。数据以 JSON 模拟接口、由 Fetch 驱动渲染，购物车、订单、地址与登录态存于 localStorage；密码经 SHA-256 处理，'
     '后台对商品、分类、轮播提供增删改与 JSON 导出。项目同时实现热度排序、音视频自定义控制、搜索高亮联想、深色模式、三断点响应式、'
     'ARIA 无障碍与 Service Worker 离线。')
body('测试结果表明：14 个页面在桌面与移动端均无横向溢出，核心交易链路可完整走通，断网后首页仍渲染 8 张商品卡片；'
     'Lighthouse 桌面端性能 99、无障碍 100，移动端性能 97、无障碍 100。项目说明纯静态方案在明确边界内足以支撑完整的电商类课程作品，'
     '并为后续升级为前后端分离架构保留了数据契约。')

p = doc.add_paragraph(); p.paragraph_format.line_spacing = 1.5
p.paragraph_format.first_line_indent = Cm(0.74)
set_run(p.add_run('关键词：'), '黑体', 12, bold=True)
set_run(p.add_run('纯静态网站；HTML5；CSS3；原生 JavaScript；本地存储；PWA'), '宋体', 12)

doc.add_page_break()

# ===== 目录 =====
p = doc.add_paragraph(); p.alignment = WD_ALIGN_PARAGRAPH.CENTER
set_run(p.add_run('目  录'), '黑体', 15, bold=True)
p2 = doc.add_paragraph(); p2.paragraph_format.line_spacing = 1.5
add_toc_field(p2)
doc.add_page_break()

new_sec = doc.add_section(WD_SECTION.NEW_PAGE)
new_sec.page_width = Cm(21); new_sec.page_height = Cm(29.7)
for attr in ('top_margin', 'bottom_margin', 'left_margin', 'right_margin'):
    setattr(new_sec, attr, Cm(2.5))
new_sec.footer.is_linked_to_previous = False
fp = new_sec.footer.paragraphs[0]
fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
add_page_field(fp)
pgNum = OxmlElement('w:pgNumType'); pgNum.set(qn('w:start'), '1')
new_sec._sectPr.append(pgNum)

# ===== 第 1 章 =====
heading('第 1 章  绪论', 1)
heading('1.1  项目背景与意义', 2)
body('鲜花零售是典型的低频、高情感附加值品类。传统花店受门店半径与营业时间限制，线上平台又以节日礼盒为主，日常自用场景覆盖不足。'
     '本项目以虚构城市花店为载体，把商品展示、场景导购、下单流程与后台发布串成可演示的完整链路，同时覆盖语义化结构、响应式布局、'
     'DOM 与事件编程、Fetch、Web Storage、多媒体与 PWA 等知识点。')

heading('1.2  同类站点现状', 2)
body('国内鲜花电商多采用“节日礼盒 + 同城配送”模式，页面偏粉红、信息密度高、促销弹窗频繁；国外花艺工作室官网则强调留白、'
     '摄影与品牌叙事。两类站点的共同点是都依赖后端库存与订单系统，前端只承担展示与交互。本项目的差异在于没有服务端，'
     '设计重点因此从接口联调转向数据契约与状态一致性，这恰好对应课程对数据驱动渲染与本地状态管理的要求。')

heading('1.3  主要工作', 2)
body('主要工作包括：完成需求拆解与信息架构，形成 14 页站点地图与视觉规范；准备商品、分类、轮播、场合、评论与优惠券六组数据，'
     '实现数据驱动渲染；实现购物车、收藏、订单、地址与登录态等本地状态；实现后台三类数据增删改与 JSON 导出发布；'
     '完成响应式、深色模式、搜索联想、多媒体、无障碍与离线能力，并完成测试与性能验收。')

# ===== 第 2 章 =====
heading('第 2 章  需求分析', 1)
heading('2.1  功能需求', 2)
body('依据需求说明书，项目需覆盖首页、商品列表、详情、购物车、结算、下单成功、用户中心、登录注册、按场合导购、'
     '关于、帮助与联系等必做页面，并在此基础上补充模拟后台。各页面的核心功能如表 2-1 所示。')

caption('表 2-1  页面与核心功能', above=True)
table([
    ['页面', '核心功能', '数据来源'],
    ['首页', '轮播、热度榜、新品、分类入口', 'banners / products'],
    ['全部花束', '四维筛选、四种排序、加载更多', 'products / category'],
    ['商品详情', '画廊、三档规格、加购、音视频、评论', 'products / comments'],
    ['购物车', '勾选、增减、优惠券、运费与合计', 'localStorage + coupons'],
    ['结算', '表单校验、配送日期与时段、支付方式、贺卡', 'localStorage + 表单'],
    ['我的花野', '订单状态流转、收藏、地址、浏览记录', 'localStorage'],
    ['登录 / 注册', '表单校验、SHA-256 哈希、token 登录态', 'localStorage'],
    ['按场合 / 帮助 / 联系', '六类场景导购、FAQ 折叠搜索、联系表单', 'occasions + 静态内容'],
    ['模拟后台', '商品、分类、轮播增删改、导出 JSON、发布', 'data/*.json + 覆盖层'],
], widths=[3.4, 8.2, 4.4])
body('表中“数据来源”一列体现了数据驱动的设计原则：页面不硬编码商品内容，渲染层只消费数据层返回的数组。')

heading('2.2  用户与使用场景', 2)
body('目标用户为 20 至 35 岁的城市消费者，主要场景有三类：其一是临时起意的日常自用，用户希望在下班前快速挑一束价格适中、'
     '配色耐看的花；其二是代送，用户需要按对象选择花束并附上贺卡；其三是开业与纪念日等计划性消费，更关注体量与仪式感。'
     '对应设计对策是：首页用场景化文案降低选择成本，列表页提供场合与价格筛选，详情页突出花材、寓意与配送时效，'
     '结算页把配送时间做成可直接点选的时段。')

heading('2.3  纯静态实现的边界', 2)
body('项目没有服务端与数据库，原需后端的能力均在浏览器内模拟：结构化数据以 JSON 保存并通过 Fetch 读取；密码经 SHA-256 哈希后'
     '存入 localStorage，登录态以 token 维护，仅本机有效；购物车、订单、地址等状态存于本地，刷新后保持。这一边界的限制很明确：'
     '账号无法跨设备同步，订单不产生真实履约，后台“发布”本质是写入本地覆盖层。升级为真实系统需引入鉴权、库存与订单服务、'
     '支付网关与文件存储，前端的数据契约可以保留。')

heading('2.4  非功能需求', 2)
body('非功能层面提出四项要求：响应式，需在 1920、768、375 三种宽度下无横向滚动与文字溢出；可访问性，要求语义化结构与 ARIA 标注，'
     '键盘可操作，文本对比度满足 WCAG AA；性能，Lighthouse 性能评分不低于 90；可离线，通过 Service Worker 缓存核心资源。')

# ===== 第 3 章 =====
heading('第 3 章  系统设计', 1)
heading('3.1  信息架构', 2)
body('站点采用“首页—列表—详情—交易—账户”的五段式结构，并按业务关系分为商品浏览、交易流程、账户与内容三组。首页承担分流职责，'
     '通过轮播、热度榜、分类与场合入口把用户导向列表或详情；列表与详情承担决策职责；购物车、结算与成功页构成交易闭环；'
     '用户中心与登录注册承担状态管理。完整站点地图如图 3-1 所示。')

image('sitemap.png', 15.2)
caption('图 3-1  站点地图与信息架构')

heading('3.2  目录结构', 2)
body('项目按“页面、样式、脚本、数据、媒体”分目录存放，便于协作与后期替换数据。')
caption('表 3-1  项目目录结构', above=True)
table([
    ['路径', '内容'],
    ['index.html', '首页'],
    ['pages/', '13 个子页面（列表、详情、交易、账户、内容与后台）'],
    ['assets/css/ 与 js/', '六层样式；六个公共模块与 14 个页面脚本'],
    ['assets/img/ 与 media/', '图片 60 张、过程视频与环境音频各一段'],
    ['data/', '六个 JSON 与内联种子脚本'],
    ['sw.js / manifest', '离线缓存与 PWA 清单；tools/ 为本地服务与自测脚本'],
], widths=[4.6, 11.2])

heading('3.3  数据字典', 2)
body('数据设计遵循“前台读取字段与后台表单字段一致”的契约原则。以商品实体为核心，通过 categoryId 与 occasions 数组建立关联，'
     '评论与优惠券分别以 productId 与门槛字段关联。核心实体如表 3-2 所示。')
caption('表 3-2  核心数据实体', above=True)
table([
    ['实体', '关键字段', '说明'],
    ['product', 'id、name、price、categoryId、occasions[]、colors[]、specs[]、stock、sales、views、collect、img、gallery[]、materials、flowerLanguage',
     '12 条；specs 为三档规格及加价'],
    ['category / occasion', 'id、name、en、order；id、name、desc、img、productIds[]', '8 个分类、6 类场景，作为筛选参数'],
    ['comment / coupon', 'productId、user、rating、content；type、threshold、value、maxDiscount', '22 条评论种子、3 张优惠券'],
    ['cartItem / order', 'productId、spec、delta、qty、checked；no、items[]、receiver、amount、status', '本地存储；状态含待配送、已完成、已取消'],
    ['user', 'phone、nickname、hash、salt、token', '密码哈希后存储，token 控制登录态'],
], widths=[3.2, 8.8, 4.0])
body('商品字段中的 sales、views、collect 参与热度计算；specs 采用“名称 + 加价”结构，购物车以 productId 与 spec 组成的二元组为唯一键，'
     '从而支持同一商品不同规格分行结算。')

heading('3.4  视觉设计规范', 2)
body('视觉上避开传统花店的粉红与金色堆叠，采用“奶油底 + 玫瑰红 + 深叶绿”的克制配色：背景 #FBF7F3、主色 #CC3559、'
     '辅助深绿 #2F4A3C，金色仅用于星级。标题用宋体加粗保证书卷气，正文用系统无衬线字体保证小字号可读。间距与圆角由 CSS 变量控制，'
     '14 个页面复用同一套变量与组件类，未出现页面级“特调”配色。')

# ===== 第 4 章 =====
heading('第 4 章  关键技术与实现', 1)
heading('4.1  语义化结构与响应式布局', 2)
body('页面采用 header、nav、main、section、article、footer 等语义标签组织，每页仅一个 h1，图片均提供 alt，交互控件带 aria 属性。'
     '布局以 Grid 与 Flex 为主：商品网格用 auto-fill 与 minmax 控制列数，详情页两栏在 1024 像素以下切为单栏；断点设为 520、768、1024，'
     '配合 clamp() 控制字号与间距；移动端导航折叠为抽屉，并统一设置 overflow-x: hidden 消除横向溢出。')
image('01-home.png', 14.6)
caption('图 4-1  首页（1440 宽度）')

heading('4.2  数据层与状态管理', 2)
body('数据层由 api.js 封装，读取顺序为“后台覆盖层 → data/*.json → 内联种子”三级降级，保证在 file:// 等无法跨域的场景下双击也能演示。'
     '状态管理集中在 store.js，以统一前缀管理购物车、收藏、历史、订单、地址、用户与 token，写入前做序列化与异常捕获；'
     '金额由 calc() 统一处理小计、规格差价、优惠券择优、运费与免邮门槛，优惠券按“逐张试算取最优”。')

heading('4.3  交互组件与表单校验', 2)
body('公共交互封装在 ui.js 中，包括 Toast、模态框、图片灯箱、星级、空状态、骨架屏、滚动入场与字段校验。表单校验采用'
     '“输入即校验、提交再汇总”的策略：blur 时给出提示并标红，输入后立即清除错误态，提交时聚焦第一个错误字段。'
     '结算页把配送日期生成为可点选的胶囊，时段按时段结束时间判断是否过期，避免用户选到已无法送达的时间。')
image('03-detail.png', 14.6)
caption('图 4-2  商品详情页')

heading('4.4  多媒体与热度算法', 2)
body('详情页嵌入花艺过程视频与门店环境音频，均使用原生 video 与 audio，并自定义播放按钮、进度条与时间显示；进度条支持点击与键盘'
     '方向键调节，满足“自定义控制”的要求。视频采用 poster 首帧与 preload=metadata，避免首屏加载整段视频影响性能。')
body('热度算法采用加权求和：热度 = 浏览量 × 0.2 + 销量 × 1.5 + 收藏 × 1.2，销量权重最高以体现真实成交优先。以“午夜胭脂”为例，'
     '浏览 9640、销量 1286、收藏 742，代入得 4747.4，与页面展示一致。首页热榜与列表排序调用同一函数，避免口径不一致。')

heading('4.5  模拟后台发布链路', 2)
body('后台页对商品、分类、轮播提供增删改查：列表展示关键字段，表单按实体字段动态生成；编辑结果先写入草稿，点击“发布到前台”后'
     '写入 localStorage 覆盖层，前台刷新即读到新数据；同时支持导出符合 data/*.json 结构的数据文件。该链路的关键是数据契约——'
     '表单字段名与前台读取字段完全一致，发布后无需改动页面代码。')
image('06-admin.png', 14.6)
caption('图 4-3  模拟后台的商品管理')

heading('4.6  搜索、深色模式与无障碍', 2)
body('搜索框输入即联想，面板用 role=option 标注并支持上下方向键切换；匹配范围覆盖商品名、副标题、花材、花语与描述，'
     '避免“搜玫瑰只有一条”。列表与详情页对命中词用 mark 高亮。深色模式以 CSS 变量实现，data-theme 切换根变量组，状态写入 localStorage，'
     '默认浅色，仅在用户选择“跟随系统”时自动进入。')
body('无障碍方面补充了跳转链接、焦点样式、aria-expanded、aria-current 与表单错误关联。星级组件原以 span 承载 aria-label，'
     '被 Lighthouse 判定为属性使用不当，改为 role=img 承载后，无障碍评分从 97 提升到 100。')
image('08-home-dark.png', 14.6)
caption('图 4-4  深色模式首页')

heading('4.7  PWA 离线与性能优化', 2)
body('Service Worker 采用“核心资源预缓存 + 运行时缓存 + 网络优先”策略：安装阶段缓存页面骨架、样式与脚本，运行阶段对图片'
     '缓存优先、对 JSON 与页面网络优先并在失败时回退。经断网测试，首页重新加载仍渲染 8 张商品卡片。')
body('性能方面做了三处优化：首屏轮播的第一张图直接写入 HTML 并复用，脚本不再重建该元素，避免 LCP 被淡入过渡推迟；'
     '为页头容器预留高度，消除页头注入造成的布局偏移；把首屏淡入时长由 1.1 秒缩短到 0.6 秒。优化后移动端 LCP 由 4.2 秒降至 2.3 秒，'
     'CLS 由 0.125 降至 0.039。')

# ===== 第 5 章 =====
heading('第 5 章  AIGC 使用与工程方法', 1)
heading('5.1  使用声明', 2)
body('开发过程中使用对话式大模型辅助生成代码片段、解释报错与提供实现思路。所有模型生成的代码均经逐行阅读、本地运行验证与重构后'
     '才进入项目；需求拆解、信息架构、数据字典、视觉规范与测试用例由本人完成。模型未被用于代写本报告，文中测试数据均来自本地实测记录。')

heading('5.2  四步工作法', 2)
body('开发遵循“拆解—提示—生成—验证重构”：先把任务切成可独立验证的小块，再按“角色、上下文、约束、验收”撰写提示词，'
     '候选实现必须在浏览器中跑通，最后统一命名、补异常、删冗余。以商品卡片为例，提示词明确要求不依赖框架、图片带 alt、说明关键行，'
     '生成后由本人补 data-id 钩子、统一类名前缀并接入事件委托。')

heading('5.3  验证与重构案例', 2)
body('三次有代表性的返工：热度排序读取了未初始化字段，导致详情页热度为空，改为在 api 初始化阶段统一映射；搜索联想绑定早于'
     '页头渲染导致事件挂空，改为在 fy:ready 之后初始化；移动端双列规则被后加载的样式覆盖，移入最后加载的样式文件。'
     '这三次都说明：模型产出必须在真实环境中验证，样式与脚本的加载顺序也属于实现正确性。')

# ===== 第 6 章 =====
heading('第 6 章  系统测试', 1)
heading('6.1  测试环境', 2)
body('测试在 Windows 11 下进行，浏览器为 Edge 与 Chrome，本地用 Node.js 静态服务器（8099，no-store）提供 http 访问，'
     '并用 CDP 模拟视口与断网；性能测试使用 Lighthouse 12 的桌面与移动预设。')

heading('6.2  功能测试', 2)
caption('表 6-1  核心功能测试用例', above=True)
table([
    ['编号', '测试项', '预期结果', '结论'],
    ['F-01', '列表数据驱动', '渲染 12 条商品卡片，无硬编码', '通过'],
    ['F-02', '筛选与排序', '结果收敛，顺序按热度降序', '通过'],
    ['F-03', '规格加价', '选“加大束 · 52 枝”，价格 399→559', '通过'],
    ['F-05', '优惠券择优', '小计 369 时自动匹配新客 9 折，优惠 30 元上限', '通过'],
    ['F-06', '结算校验', '留空收货人提交，红框提示并聚焦首个错误项', '通过'],
    ['F-07', '下单闭环', '生成订单号，成功页回显，用户中心可见', '通过'],
    ['F-08', '后台发布', '新增商品→发布→前台搜索可见', '通过'],
    ['F-09', '搜索联想与高亮', '联想给出匹配项，命中词以 mark 高亮', '通过'],
    ['F-10', '断网浏览', '注册 SW 后断网刷新首页，仍渲染 8 张卡片', '通过'],
], widths=[1.8, 4.4, 7.6, 1.8])
body('测试完成后已通过“恢复默认数据”清除覆盖层，前台回到原始 JSON 数据；断网通过 CDP 将 offline 置为 true 实现。')

heading('6.3  响应式与兼容性测试', 2)
body('在 1920、1440、768、375 四档宽度下逐页截图检查，发现并修复：首页四列商品被压成两列、768 下列表侧栏被挤至 127 像素、'
     '375 下导航抽屉使 scrollWidth 达 696 像素、公告条中文断字。修复后四档均无横向滚动。')
image('09-home-375.png', 7.4)
caption('图 6-1  移动端 375 宽度首页')

heading('6.4  性能与无障碍测试', 2)
caption('表 6-2  Lighthouse 评分', above=True)
table([
    ['模式', '性能', '无障碍', 'LCP', 'CLS', 'TBT'],
    ['桌面（1440）', '99', '100', '0.9 s', '0', '0 ms'],
    ['移动（4G + 4× CPU）', '97', '100', '2.3 s', '0.039', '0 ms'],
], widths=[6.4, 2.1, 2.3, 2.1, 2.1, 2.1], align_cols=[1, 2, 3, 4, 5])
body('上表为完成 LCP 与 CLS 优化后的复测结果；优化前移动端性能为 81，主要扣分项为 LCP 4.2 秒与 CLS 0.125。')

heading('6.5  问题与修复记录', 2)
body('开发与验收阶段累计修复 20 余处问题，影响较大的包括：详情页热度显示 undefined；SW 缓存优先导致改动不可见；'
     '后台把花材字段存成字符串导致列表页崩溃；搜索联想初始化时机过早导致事件绑空；深色模式首屏默认变暗。'
     '所有修复均在修复后重跑对应用例，未引入新的控制台报错。')

# ===== 第 7 章 =====
heading('第 7 章  总结与展望', 1)
heading('7.1  完成情况', 2)
body('项目交付 14 个页面、20 个 JavaScript 模块、6 个样式文件、6 个 JSON 与 60 张图片，实现了全部必做页面与六项加分能力：'
     '深色模式、图文音视频同页、搜索高亮与联想、后台增删改查与导出、无障碍达标、PWA 离线。站点已部署至 GitHub Pages。')

heading('7.2  不足', 2)
body('不足有三：数据规模偏小，12 条商品难以覆盖真实检索与分页压力，热度权重也缺乏真实数据支撑；图片与音视频为 AIGC 生成的'
     '演示素材，与真实商品存在差距；后台“发布”仅作用于本机浏览器，其他设备看不到改动，与真实内容管理系统仍有距离。')

heading('7.3  升级设想', 2)
body('若升级为前后端分离架构，建议保留现有数据契约，新增商品、分类、订单、用户四组 REST 接口；前端把 api.js 的本地读取替换为'
     '接口调用，购物车与订单改为服务端持久化；鉴权改用 JWT 并把密码哈希迁移到服务端；图片与音视频迁移到对象存储并接入 CDN；'
     '后台改为独立管理端，引入角色权限与操作日志。这样可在不改动页面结构的前提下完成架构升级。')

# ===== 参考文献 =====
heading('参考文献', 1)
for r in [
    '[1] World Wide Web Consortium. HTML Living Standard[EB/OL]. (2026-11-20)[2026-12-02]. https://html.spec.whatwg.org/multipage/.',
    '[2] World Wide Web Consortium. CSS Grid Layout Module Level 2[EB/OL]. (2025-11-06)[2026-12-02]. https://www.w3.org/TR/css-grid-2/.',
    '[3] WHATWG. Fetch Standard[EB/OL]. (2026-10-24)[2026-12-02]. https://fetch.spec.whatwg.org/.',
    '[4] World Wide Web Consortium. Service Workers[EB/OL]. (2025-12-11)[2026-12-02]. https://www.w3.org/TR/service-workers/.',
    '[5] MDN Web Docs. Window.localStorage[EB/OL]. [2026-12-02]. https://developer.mozilla.org/zh-CN/docs/Web/API/Window/localStorage.',
    '[6] MDN Web Docs. SubtleCrypto.digest()[EB/OL]. [2026-12-02]. https://developer.mozilla.org/zh-CN/docs/Web/API/SubtleCrypto/digest.',
    '[7] 全国信息与文献标准化技术委员会. 学术论文编写规则: GB/T 7713.2—2022[S]. 北京: 中国标准出版社, 2022.',
    '[8] 全国信息与文献标准化技术委员会. 信息与文献 参考文献著录规则: GB/T 7714—2025[S]. 北京: 中国标准出版社, 2025.',
]:
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.line_spacing = 1.0
    pf.space_before = Pt(0)
    pf.space_after = Pt(2)
    pf.left_indent = Cm(0.74)
    pf.first_line_indent = Cm(-0.74)
    set_run(p.add_run(r), '宋体', 9.5)

# ===== 附录 =====
heading('附录 A  运行与部署', 1)
body('本地运行有两种方式：双击 index.html 自动回落到内联种子数据，功能完整但 SW 不注册；或执行 python tools/devserver.py 8099，'
     '访问 http://localhost:8099，此时 Fetch 正常读取 JSON，PWA 生效。')
body('项目已部署至 GitHub Pages（仓库 su18504804860-bit/flower-shop，main 分支根目录、无需构建），在线地址'
     ' https://su18504804860-bit.github.io/flower-shop/ 已验证首页、列表、详情与 data/*.json 均返回 200，SW 正常注册。')

doc.save(str(OUT))
print('saved', OUT)