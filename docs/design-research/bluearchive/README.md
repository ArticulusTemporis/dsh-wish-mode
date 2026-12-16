# 蔚蓝档案两个官网的设计拆解

> **对象**：[bluearchive-cn.com](https://bluearchive-cn.com/)（简体中文，Yostar） × [bluearchive.nexon.com/home](https://bluearchive.nexon.com/home)（NEXON，本次访问返回繁体中文版）
> **抓取时间**：2026-12-15（Asia/Shanghai）
> **视口**：桌面 1440×900 @1x；移动 390×844 @2x（iPhone UA、触屏）
> **方法**：Headless Chrome 真实渲染后读取 DOM / computed style / 截图；不是只读源码。
> **在线预览**：[report.html](report.html)
> **证据**：[evidence/tokens-summary.json](evidence/tokens-summary.json) · [截图目录](screenshots/)
> **衍生规范**：[ACADEMY NOTES · 学园手册设计系统](../academy-notes/index.html) — 从这份拆解整理出的独立设计规范与签名单品

---

## 0. 一句话结论

- **CN 站**是「**蓝白设计手册 × 社团公告栏 × 时尚杂志编辑**」：大面积留白、浅灰三角底纹、超大的蓝色拉丁字、圆润的中文标题、黄色贴纸/描边三角，全屏场景轮播 + 五段式导航，青春、明亮、有海报感。
- **Nexon 站**是「**教室场景里的玻璃 UI 内容门户**」：整屏动画插画当底，斜切/半透明白卡和圆角卡片浮在上面；钢蓝标题、紧凑的 Noto Sans、更克制的字号层级。同一个品牌，更沉稳、更像游戏官网和资料中心。
- 两者共享的识别系统：**logo、天蓝＋深蓝、黄色点缀、光环/三角形几何、角色立绘、学院/教室符号**。

### 抓取口径（重要）

- Nexon 的 URL 会按出口地区返回不同本地化版本。本机经系统代理访问该 URL 时，拿到的是**繁体中文版**（`<html class="home layoutPC zh">`、`<body class="tw">`）；直连则提示该地区不提供服务。下面的版式、配色、字体均来自这个实际可渲染的 zh-TW 版本；英文版的内容分区对应为 **Overview / Student List / Videos / Illustrations / Community**。不同语区的文案与部分首页模块会换，但模板骨架和设计 token 是同一套。
- 部分字号是 1440×900 下的 **computed px**。CN 站用 `html { font-size: 1.5625vw }`（1440 下根字号 22.5px）做整站等比缩放，所以同一元素在 1920 设计宽度下约是 1440 实测值的 **4/3**。文中数字默认写 1440 实测值。

---

## 1. 共同点：先认品牌，再谈页面

| 元素 | 两站的做法 |
| --- | --- |
| 品牌色 | 天蓝/亮蓝是主色，深蓝文字做压舱石，**黄色只做点睛**（CN 是贴纸黄，Nexon 多见于光、星点与角色光环） |
| Logo | 左上角 Blue Archive 字标（斜切、蔚蓝、带光环/轨道线），桌面 CN 是 169×88 的图片，Nexon 是 106×50 的图片链接 |
| 图形母题 | 三角形、平行四边形、斜切、圆点阵、光环、纸飞机/箭头；CN 更几何化，Nexon 更场景化 |
| 内容母题 | 学院 / 教室 / 天空 / 少女 / 光芒——「一切奇迹的起点」那种明亮、透明、略带未来感的青春学园 |
| 角色优先 | 两站都把 Shiroko 等角色立绘作为最大视觉资产，文字围绕立绘让位 |
| 英文点缀 | 用超大写英文（KIVOTOS、SHIROKO、NEWS、WALLPAPER）做骨架和氛围，中文承担信息 |

---

## 2. bluearchive-cn.com —「蓝白设计手册」

![CN 桌面首页（日落场景版）](screenshots/cn-desktop/01-home-sunset.png)

### 2.1 页面结构

一个 5 段的「全屏幻灯片」站点，`body.class` 依次切换 `type1` → `type2`。顶部导航、分页指示和内容都固定在一个视口内，不靠普通文档流滚动（`scrollY` 实测始终为 0），而是用**滚轮 / 导航点击**在整屏之间切换；每个整屏内部还有自己的小轮播。

| 序号 | 导航 | 内容 |
| --- | --- | --- |
| 01 | 首页 | 全屏视频场景 + 右侧标题 + 下载矩阵 + 轮播横幅 + 二维码 + 适龄提示 |
| 02 | 快讯 | 左侧新闻列表（最新/新闻/公告/活动）+ 右侧倾斜大图卡 + 巨大轮廓字 `NEWS` |
| 03 | 设定 | `KIVOTOS` 大标题 + 世界观文字 + 倾斜相片框 + 学院切换条 |
| 04 | 档案 | 学园图标竖栏 + `SHIROKO` 档案 + 立绘 + 声优/所属/生日 + 头像轮播 |
| 05 | 图集 | 壁纸大图网格 + `DESKTOP WALLPAPER` 轮廓字 + 下载按钮 |

布局锚点（1440×900）：

- 头部区域高 **116px**；Logo 在 `(56, 29)` 大小 `169×88`；五项导航水平居中，nav 文字实际占位 31×16，间距约 106px；右侧三个 29×29 的圆形图标（音乐、账号、分享）。
- 底部左侧是分页 `01 / 05` + 一长串圆点进度 + `SCROLL` 提示；左下角还有竖排的 **16+ CADPA** 适龄提示。
- 首页文案块在右侧 `x=962–1366`（404px 宽），与左侧画面形成 2:1 的视觉权重。
- 内容页的章节标题通常位于左侧 1/3，右侧承接 1/2 以上的图片/角色，留白明显多于 Nexon。

### 2.2 色彩

| 角色 | 色值 | 说明 |
| --- | --- | --- |
| 品牌主蓝 | `#1289F9` / `#1189F9` | CSS 计算值中出现最多的两种写法，基本是同一支蓝；标题、标签、强调线 |
| 高亮青蓝 | `#21BBFF` | 激活态导航、少量小描边 |
| 贴纸黄（实心） | `#FFD131` | 公告标签、粗体装饰字（截图像素采样） |
| 贴纸黄（描边） | `#FFE178` / `#FFE793` | 空心三角、卡片描边（截图像素采样） |
| 深墨色 | `#29292C` / `#2B2B2B` / `#3F3F3F` | 角色名、正文标题 |
| 次级文字 | `#666666` / `#6A6A6A` / `#858585` | 导航未激活、列表摘要 |
| 弱文字 | `#AFB1B5` / `#B2B4B8` | SCROLL、微标签、辅助信息 |
| 线框 | `#E7E7E7` / `#F1F1F1` | 分隔线、浅色底 |
| 页面底 | `#F8F8F8` + 白色三角拼片 | 截图中占比最高的背景色；三角以极浅灰白差做几何底纹 |

> 黄色不在主 CSS 的 hex 列表里——三角形与贴纸多半是图片 / 内联组件样式，因此黄色是**截图采样近似值**。做 moodboard 够用；要 100% 精确就拿原图取色。

**配色心法**：白/浅灰约占 80%，蓝约 15%，黄只占 5% 不到。不要把黄色铺成大色块，它是「贴纸」。

### 2.3 字体

| 用途 | 字体族 | 1440 实测 |
| --- | --- | --- |
| 中文标题 / UI 标签 | **FZLanTYJW_Xi / FZLanTYJW_Cu**（方正兰亭圆） | 49.5px 首页标题、13.5px 导航；圆润、饱满 |
| 拉丁大标题 | **TVPS-Vain-Capital-2** | `KIVOTOS` 100.5px、`SHIROKO` 64.5px、学园名 61.5px，全部大写 |
| 装饰轮廓字 | **junegull_rg** | `NEWS`、`DESKTOP WALLPAPER`，卡通几何轮廓 |
| 正文 / 中文信息 | **SourceHanSansCN**（Light / Normal / Regular / Bold / Heavy） | 正文约 12.75–15.75px；中文名「砂狼白子」45.75px Heavy |
| 微型英文 | **Gilroy**（Light / ExtraBold） | `SCROLL` 10.5px；极小的英文标签 |
| 其他 | BUNGEE、xhy、FZLanTYK | 仅少量装饰/数字 |

- **字号体系是 rem + vw**：`html { font-size: 1.5625vw }`，在 1440 下根字号 22.5px；小于 828px 时切换成移动端根字号 `4.1666667vw`（390 下 16.25px），并换整套移动布局。
- 大量使用 10.5–15px 的小字与 49.5–100.5px 的大字形成强烈反差；没有「中间字号」的温吞层级。

### 2.4 组件与细节

- **平行四边形标题块**：蓝底白字或白底蓝字，带一个小三角箭头，是 CN 站的签名组件（如「世界观概况」）。
- **圆角药丸**：分类标签（活动/公告）6.75px 圆角；按钮 11.25–37.5px；`更多新闻 >>` 用白底蓝描边药丸。
- **倾斜相框**：白色相纸边框 + 轻微旋转 + 阴影 + 胶带/手绘字；像剪贴簿。
- **描边大写字**：`NEWS`、`WALLPAPER` 只描边不填充，压在背景上，不抢内容。
- **点线/斜纹导引**：小圆点虚线、斜线阴影条，像笔记本与票券。
- **卷标小字**：`BLUE ARCHIVE /// CHARACTER INFO` 之类的微型全大写。
- **圆形图标按钮**：29×29，线框、白/灰图标，无底色（在视频上直接反白）。
- **阴影克制**：多数元素无阴影；只有相框、倾斜卡片和浮层用柔和大范围投影（如 `rgba(78,78,78,.54) 0 0 7.5px`）。

### 2.5 动效与交互

- **全屏视频背景**：资源里可见 `home1.mp4`、`home2.mp4`、`transfrom.webm`，`video.bg` 自动播放、循环；首页实际是多段场景视频轮换（地球/星空/日落海滩/角色）。
- **轮播**：Swiper（fade/horizontal）负责首页场景、快讯、角色头像、图集；元素带 `data-swiper-parallax-*`，翻页有位移和视差。
- **自定义光标**：页面上有 `#the-cursor.css-cursor`，导航项 `cursor:none`，配合 hover 变形/放大——很有「工作室作品集」的感觉。
- **进度语言**：左下角 24 个点 + `01/05` 数字页码 + `SCROLL`，明确告诉你这是「五页幻灯片」。
- **运行库线索**：Vue 3 + Pinia + Vue Router、GSAP、Swiper、Live2D Cubism Core（HTML 资源名可证）。
- **音效/氛围**：顶部有音乐开关圆形按钮；首页全屏视频自带氛围，不需要额外大图。

### 2.6 移动端（≤828px）

CN 的移动端不是把桌面缩小，而是**换了一套首屏**：

- 首页变成白底浅灰三角 + 巨幅 Shiroko 立绘铺满，标题/下载按钮沉到底部；html 根字号 16.25px、页头仅约 43px 高，logo 约 105×55。
- 顶栏右侧变为音乐/账号/汉堡菜单。打开菜单是**全屏编号目录**：`首 页 HOME ...... 01`、`快 讯 NEWS ...... 02` … `图 集 PICTURES ...... 05`，每项带英文副标题与点线引导；选中项有浅蓝描边卡；下方是社交图标和两个下载按钮。
- 内容页依次换成单列：快讯=顶部大轮播+列表；设定=大标题+大图+正文；档案=立绘优先、信息叠在上方；图集=单列大卡片。
- 动效保留，但没有桌面端的自定义光标与 hover 细节。

![CN 移动端六屏](screenshots/cn-mobile/contact-sheet.png)

---

## 3. bluearchive.nexon.com/home —「教室里的玻璃 UI」

![Nexon 桌面首页](screenshots/nexon-desktop/01-home.png)

### 3.1 页面结构

桌面端是 **顶部导航 + 一个固定的 900px 舞台 + 底部 92px 页脚**（总文档高度 1080px）。它也是「一屏一内容」：顶栏的「遊戲介紹 / 媒體 / 社群」通过 `chg_page(n)` 切换 7 个分区，**不是普通滚动**（实测滚轮不翻页）。

| 分区 | 画面 | 主要内容 |
| --- | --- | --- |
| 0 首页 | 教室插画 + 玻璃卡 | 左侧活动列表、右侧社群横幅 + 双列 Flockler 社交 feed、「前往我的辦公室」 |
| 1 世界观 | 琳 + 学院城 | 大字「世界觀」、「閱讀簡介」箭头按钮、底部暗角压住人物立绘 |
| 2 学生名册 | 教室 + 琳 | 四所学园卡片（阿拜多斯/格黑娜/千年/三一）横向排开 |
| 3 学生档案 | 角色卡 | 白子 SHIROKO、声优/年级/生日/身高、立绘、底部头像切换、1/15 |
| 4 影片 | 图书馆 + 胶片框 | 主视频大播放键、场记板小图标、左右箭头、1/4 |
| 5 插图 | 图书馆 + 相框 | 画中画轮播、引号装饰、箭头、1/5 |
| 6 社群 | 学园庭院 + 告示牌 | 三块半透明立牌：Facebook / 官方社團 / YouTube |

布局锚点（1440×900）：

- **头部 86px 白条**：logo `(24,13) 106×50`；导航从 x≈203 开始，字号 18px、颜色 `rgba(0,0,0,.6)`；右侧是浅蓝「登入」胶囊按钮 + 社交图标。
- **页脚 92px 白条**：NEXON / NEXON GAMES 双 logo、版权、条款/隐私/年龄提示，右侧一排黑底商店徽章。这种「白色头尾把内容夹住」的结构，让整站像一幅装框的画。
- 主内容区的版心约 **1280px**（x=80→1360），章题 `55px/700`，左侧留 80px 的稳定边距。
- 首页不是单一中心构图：左边 1/4 是竖排活动卡，右边 3/4 是横幅 + 卡片流——像「学校公告板 + 社交墙」。

### 3.2 色彩

从 CSS 提取的高频色（出现次数是不错的权重线索）：

| 角色 | 色值 | 说明 |
| --- | --- | --- |
| 章题钢蓝 | `#336CA5` | 世界觀/學生名冊/影片/插圖/社群的大标题，出现 43 次，是 Nexon 版本的「主色」 |
| 浅天蓝 | `#99D1FA` | 登录按钮、学园卡底、亮部 |
| 极浅蓝 | `#DAEEFD` | 卡片、描边、hover 底 |
| 中蓝 | `#4797CB` | 图标、次级蓝 |
| 深海军蓝 | `#00365C` / `#031525` | 标题/正文的暗部，`#031525` 是接近黑的蓝墨 |
| 青蓝高光 | `#0C98ED` / `#00A1E9` | 光效、按钮高光 |
| 蓝灰 | `#596E83` | 次级文字/边框 |
| 紫 / 粉 | `#BA63FF` / `#FD8DA2` | 学园卡/装饰的小面积点缀 |
| 白色 | `#FFFFFF` + 黑 50–70% 透明 | 卡片与正文；大量 60–70% 黑的次级文字 |

整体是**冷、亮、通透的蓝白**。和 CN 相比，Nexon 少用高饱和的 `#1289F9`，改用更灰更稳的 `#336CA5`，看起来更「内容平台」。

### 3.3 字体

| 用途 | 字体族 | 说明 |
| --- | --- | --- |
| 中文 / 界面主字体 | **Noto Sans TC** | 实测 20+ 个文本节点；导航 18px/400（60% 黑），章题 55px/700 |
| 首页辅助 | **Pretendard** | 首页弹窗/配置中出现 12 个节点 |
| 数字/英文小标 | **Gmarket Sans**（Light/Medium/Bold） | CSS 里另声明 `GmarketSansBold/Medium/Light`，与 Noto 搭配 |
| 多语种 | Noto Sans KR / JP / Thai | 通过 Google Fonts 与自托管 woff 引入，服务不同语区 |

- 字号：正文 16–18px，导航 18px，章题 55px/700，人物名 44px，对话 24px。没有 CN 那么夸张的字号跨度。
- 字距：CSS 中高频 `letter-spacing:-.05em`，属于偏韩系官网的紧凑标题处理。
- 字重偏 400，靠尺寸和颜色拉层级；只有章题用 700。

### 3.4 组件与细节

- **玻璃/半透明卡片**：首页活动卡是「半透明白 + 细白描边 + 圆角」；背景插画能隐约透出来，形成层次。
- **圆角白卡**：社群 feed 卡片约 5–10px 圆角，投影很轻；整体像干净的内容流。
- **胶囊按钮**：登录、前往办公室等 100% 圆角，浅蓝/白描边；小尺寸图标方形/圆形混用。
- **章节题**：居中、上下加小号 `- 遊戲介紹 -`、繁体中文 + 大留白；`55px/700`。 
- **游戏化的媒体框**：影片区的胶片框/场记板，插图区的引号和大相框——把「媒体库」做成了道具。
- **插画主导的页面底**：每个分区一张完整教室/学园图（琳、图书馆、庭院），再用暗角/渐变保证文字对比。
- **学园卡**：四张蓝色系方卡，图案/纹章 + 中文标签，规矩、信息导向；移动端变成一行四个小方卡。
- **翻页控件**：大号箭头压在画面左右，配 `1/4`、`1/5` 数字；触控目标比 CN 大。

### 3.5 动效与交互

- **Schale S 徽标转场**：点击分区后整屏淡蓝渐层覆盖，中间是白色 Schale「S」圆徽；实测约 4 秒完成。这是两站里最有记忆点的转场，把 loading 做成了世界观的一部分。
- **轮播**：Swiper 驱动的影片/插图/角色头像；箭头 + 数字页码，1/4、1/5 自动或在点击后切换。
- **滚动条插件**：jQuery + `mCustomScrollbar` 处理分区内的可滚区域；桌面首页右侧 feed 是内嵌滚动。
- **技术栈线索**：Nuxt 3（`data-capo`、`/_nuxt/` 路径、Vue 单文件组件样式），部分 jQuery 插件，YouTube 嵌入和 Flockler 社交 feed 组件。
- **桌面端不乱滚**：滚轮不会切换分区（本次实测），导航才是进入各分区的入口；这更适合内容门户的「菜单 → 分区」模型。

### 3.6 移动端

- 同一 URL 通过 UA/宽度返回 **`layoutMobile`**（`<html class="home layoutMobile zh">`）。
- 桌面上的「分区切换」变成**单列长滚动**：`#wrap` 变成内部滚动容器（clientHeight 844 → scrollHeight 6038）。所有分区顺序堆叠：首页（高 1706px，含活动横幅+视频 feed）→ 世界观 → 学生名册 → 影片 → 插图 → 社群，各 844px。
- 顶栏缩成一行：左侧汉堡 + logo，右侧两个图标；导航全部收进菜单。
- 视觉基本沿用桌面同一套插画，但卡片与排版更紧凑：章题仍居中小号；学园卡四等分一行；媒体箭头变成蓝色方块；社群三块牌竖排。

![Nexon 移动端七屏](screenshots/nexon-mobile/contact-sheet.png)

---

## 4. 直接对照

| 维度 | bluearchive-cn.com | bluearchive.nexon.com/home |
| --- | --- | --- |
| 气质 | 蓝白设计手册 / 社团公告栏 / 编辑海报 | 教室场景里的玻璃 UI / 内容门户 |
| 主色 | `#1289F9` 亮蓝 + `#21BBFF` 青 | `#336CA5` 钢蓝 + `#99D1FA` / `#DAEEFD` |
| 点睛 | 黄贴纸 `#FFD131`、`#FFE178` | 紫 `#BA63FF`、粉 `#FD8DA2`、青高光 |
| 底色 | 近白 `#F8F8F8` + 三角拼片 | 整屏插画 + 白 / 半透明卡片 |
| 骨架 | 5 段全屏幻灯片（滚轮/导航） | 7 个分区页面（顶栏），桌面全屏 stage + 白页头/页脚 |
| 首屏 | 全屏视频轮播 + 右侧标题/下载 | 教室插画 + 活动列 + 社群墙 |
| 标题字体 | 方正兰亭圆 + TVPS Vain Capital（超大拉丁） | Noto Sans TC，55px/700，中文为主 |
| 正文风格 | SourceHanSans，12.75–15.75px，反差大 | Noto Sans TC，16–18px，稳、平、信息密度较高 |
| 装饰母题 | 平行四边形、贴纸、点线、倾斜相片、描边大写字 | 玻璃卡、白卡、胶片框、引号、角色对话 |
| 动效记忆点 | 全屏视频 + 视差 + 自定义光标 | Schale S 徽标全屏转场 + 轮播 |
| 移动端策略 | **换一套**插画主导首屏 + 编号全屏菜单 | 同一套内容改为单列长滚动、压缩 header |
| 更适合借鉴 | 品牌活动页、营销官网、展览专题 | 内容门户、角色资料站、游戏官网 |

---

## 5. 可以借鉴什么（不照搬）

1. **蓝不是背景，是点击与内容的颜色。** CN 用 `#1289F9` 只涂在标题、标签和小组件上；Nexon 用 `#336CA5` 管标题、`#99D1FA` 管底。想要 CN 的年轻感，别把整页涂蓝，白 + 灰 + 20% 蓝 + 一点黄就够。
2. **超大拉丁字 + 极小英文是最省事的「设计感」。** `KIVOTOS` 100px 压场，`SCROLL` 10px 做指引；中文圆头标题负责口气，SourceHanSans 负责读。
3. **图形母题要成套。** 三角拼片 → 平行四边形标题 → 点线 → 斜纹 → 贴纸黄描边，CN 一整套都是同一个几何家族。只取一个三角形会散。
4. **把角色当版面的「重力」。** CN 用大留白和右侧文案让 Shiroko 站住；Nexon 用全屏教室和暗角让人物从背景里浮出来。先决定人物在左边还是右边，再排字。
5. **loading 也可以有世界观。** Nexon 的 Schale 徽标过场把等待变成仪式；如果你做活动专题，这种「转场画面」比转圈更值得投入。
6. **移动端是重排，不是缩小。** CN 直接把 hero 换成立绘+下方标题，Nexon 把分区分页变成单列滚动——两者都没有硬缩桌面版。
7. **版权提醒**：截图中的人物、logo、字体均为各自权利人的资产。这份报告只提取设计语言；复刻请替换成自有角色/图片并选用有授权的字体（思源黑体、Noto Sans 家族是开源替代，TVPS Vain / 方正兰亭圆 / Gmarket Sans 等需自行确认授权）。

---

## 6. 证据文件

### 截图

- CN 桌面：[首页·日落](screenshots/cn-desktop/01-home-sunset.png)｜[首页·地球](screenshots/cn-desktop/01-home-earth.png)｜[快讯](screenshots/cn-desktop/02-news.png)｜[设定](screenshots/cn-desktop/03-setting.png)｜[档案](screenshots/cn-desktop/04-profile.png)｜[图集](screenshots/cn-desktop/05-gallery.png)｜[联系表](screenshots/cn-desktop/contact-sheet.png)
- CN 移动：[首页](screenshots/cn-mobile/01-home.png)｜[菜单](screenshots/cn-mobile/02-menu.png)｜[快讯](screenshots/cn-mobile/03-news.png)｜[设定](screenshots/cn-mobile/04-setting.png)｜[档案](screenshots/cn-mobile/05-profile.png)｜[图集](screenshots/cn-mobile/06-gallery.png)｜[联系表](screenshots/cn-mobile/contact-sheet.png)
- Nexon 桌面：[首页](screenshots/nexon-desktop/01-home.png)｜[世界观](screenshots/nexon-desktop/02-world.png)｜[学生名册](screenshots/nexon-desktop/03-students.png)｜[学生档案](screenshots/nexon-desktop/04-student-detail.png)｜[影片](screenshots/nexon-desktop/05-videos.png)｜[插图](screenshots/nexon-desktop/06-illustrations.png)｜[社群](screenshots/nexon-desktop/07-community.png)｜[转场过场](screenshots/nexon-desktop/08-transition-splash.png)｜[联系表](screenshots/nexon-desktop/contact-sheet.png)
- Nexon 移动：[首页](screenshots/nexon-mobile/01-home.png)｜[首页·feed](screenshots/nexon-mobile/02-home-feed.png)｜[世界观](screenshots/nexon-mobile/03-world.png)｜[学生名册](screenshots/nexon-mobile/04-students.png)｜[影片](screenshots/nexon-mobile/05-videos.png)｜[插图](screenshots/nexon-mobile/06-illustrations.png)｜[社群](screenshots/nexon-mobile/07-community.png)｜[联系表](screenshots/nexon-mobile/contact-sheet.png)

### 结构化数据

- [evidence/tokens-summary.json](evidence/tokens-summary.json)：每页的字体频次、字号、文字色、背景色、圆角、阴影、大字号文本明细。
- [evidence/tokens-concise.txt](evidence/tokens-concise.txt)：上面数据的精简可读版。
- [evidence/tokens-raw-detail.txt](evidence/tokens-raw-detail.txt)：头部尺寸、CN 档案页文字样式逐条清单。

### 复现命令（在 `.tmp/design-audit/` 下）

```powershell
# CN 站必须绕过 Chrome 的系统代理，否则本机会 DNS 超时
node audit-tokens.mjs
node mobile-capture.mjs
# 该目录下的 Playwright 脚本使用本机 Chrome：
# C:/Program Files/Google/Chrome/Application/chrome.exe
```

> 脚本与原始截图也在 `.tmp/design-audit/`；`docs/design-research/bluearchive/` 里是整理后的交付物。
