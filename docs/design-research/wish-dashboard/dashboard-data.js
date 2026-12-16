/* ==========================================================================
   Wish Dashboard — demo data (WISH-042 · 学园手册 · 愿望看板)
   This demo is set at the AFK phase: handoff is done, the agent works on its own.
   所有内容都是演示数据；交付物链接指向上一步实际产出的真实文件。
   ========================================================================== */
window.DASHBOARD = {
  meta: {
    demo: true,
    code: 'WISH-042',
    project: '许愿模式',
    projectPlaceholder: '许愿模式',
    subtitle: 'WISH DASHBOARD · 学园手册看板',
    harness: 'DSH · wish mode',
    updated: '21:48',
    updateDate: '2026-12-15'
  },

  phase: 'afk',
  overall: 68,

  /* 交权已经完成，看板展示的是 AFK 执行阶段 */
  current: {
    title: 'AFK · 执行中',
    generation: '第 2 代',
    percent: 62,
    doing: '给详细版补上内嵌 Archify 图；同时把「没有新进展」这件事，做成看得见的状态反馈。',
    shortDoing: '内嵌 Archify；让「没有新进展」也看得见。',
    next: '收尾走查 → 第 3 代 · 打包交付物',
    eta: '预计 25 分钟后进入第 3 代'
  },

  /* 回来第一眼：AFK 摘要（完成几件 / 现在第几代 / 有没有等你的事） */
  afk: {
    since: '21:42',
    completed: 6
  },

  tasks: [
    {
      no: 'G1', name: '第 1 代 · 基础', state: 'done', percent: 100,
      note: '封样 · 20:30 · tokens + 11 个签名单品',
      children: [
        { no: '1.1', name: '设计令牌 tokens.css', state: 'done', percent: 100, note: '颜色 / 字体 / 空间 / 动效' },
        { no: '1.2', name: '组件规范页', state: 'done', percent: 100, note: '11 个签名单品' },
        { no: '1.3', name: '交付物链接', state: 'done', percent: 100, note: '4 个文件可打开' }
      ]
    },
    {
      no: 'G2', name: '第 2 代 · 看板', state: 'doing', percent: 72,
      note: '当前代 · 目标 22:40',
      children: [
        { no: '2.1', name: '简洁版（一屏）', state: 'done', percent: 100, note: '68% 一屏 · 当前阶段卡' },
        { no: '2.2', name: '详细版 · 全部模块', state: 'doing', percent: 78, note: '任务树 / 新闻流 / 自检' },
        { no: '2.3', name: '顶部与空态动效', state: 'done', percent: 100, note: 'logo 去掉 · 无新进展有反馈' },
        { no: '2.4', name: '内嵌 Archify 架构图', state: 'done', percent: 100, note: 'iframe · embed=1&theme=light' }
      ]
    },
    {
      no: 'G3', name: '第 3 代 · 收尾', state: 'todo', percent: 0,
      note: '等第 2 代验收',
      children: [
        { no: '3.1', name: '移动端逐屏走查', state: 'todo', percent: 0, note: '' },
        { no: '3.2', name: '打包交付物', state: 'todo', percent: 0, note: '' }
      ]
    }
  ],

  agents: [
    { name: 'muse', role: '视觉走查', task: '两套看板的 1440 / 390 走查', percent: 100, state: 'done' },
    { name: 'scribe', role: '文案与命名', task: '补上 AFK 摘要与空态说明', percent: 72, state: 'doing' },
    { name: 'atlas', role: '组件与素材', task: '把 Archify 嵌入详细版', percent: 84, state: 'doing' }
  ],

  news: [
    {
      time: '21:42', category: '交接',
      title: '交权完成，进入 AFK',
      lift: '+8%',
      point: '五段问单全部封样；从这一刻起，只有三种情况会来找你。',
      detail: [
        '五段问单全部封样，「交权」一栏已签字：验收标准、自主权、预算都写进了委托书。',
        '接下来的进度看板只关心一件事：代理们做到哪了。旧的问单进度归档，不再占屏。'
      ],
      evidence: 'AFK 契约：只在「待拍板 / 审批 / 阻塞」三种情况回来找你',
      next: '把看板从「问下一步」改成「看正在发生什么」'
    },
    {
      time: '21:35', category: '架构',
      title: '把 Archify 直接嵌进看板',
      lift: '+5%',
      point: '不再让用户跳到另一个页面打开架构图；详细版里就能直接看，仍保留「单独打开」。',
      detail: [
        '架构图本来就产出一份可嵌入的 HTML。用 embed=1&theme=light 把它完整放进详细版，宽度拉满，高度按 1080:696 的图幅自动算。',
        '用户不需要离开看板；真正想看大的时候，再点「在 Archify 打开」。'
      ],
      evidence: 'Archify embed=1：隐藏 toolbar / header，只留 diagram；light 主题与纸面一致',
      next: 'iframe 高度跟着容器宽度实时算：16 + (w − 16) × 696 / 1080'
    },
    {
      time: '21:28', category: '空态',
      title: '没有新进展时，状态自己会动',
      lift: '+4%',
      point: '呼吸点 + 自检反馈：「正在检查…」→「刚刚检查 · 没有新进展」。用户不会以为它卡住了。',
      detail: [
        '数据没变时，界面最怕的是静默。顶栏有一枚呼吸的青色圆点；每次检查时让刷新图标转一圈，状态文字跟着走一遍。',
        '18 秒自动检查一次；标签页不可见时暂停。手动点刷新，会弹出同样的结论。'
      ],
      evidence: '状态点呼吸 2.4s 循环；检查时刷新图标转一圈（520ms）',
      next: '检查 18 秒轮询与 prefers-reduced-motion 下的静态显示'
    },
    {
      time: '21:19', category: '标题',
      title: '英文留在线上，中文来到线下',
      lift: '+3%',
      point: '保留 BLOCKERS 的小标与前置短线，把「卡点」挪到下面当标题；八张卡片一起统一。',
      detail: [
        '在图里看到的 BLOCKERS / 卡点 不是新造的双语标题，而是把原来跟在英文后的中文位置挪到下一行。',
        '英文小标 11px，蓝色字 + 一条 2px 的短线；中文标题用 voice 字体 28.8px。不再用「谁在帮你做」这类口语代替栏目名。'
      ],
      evidence: '8 个面板：Task tree / Blockers / Subagents / Self-check / Progress feed / Deliverables / Milestones / Architecture',
      next: '检查所有面板在 390px 下的标题换行'
    },
    {
      time: '21:08', category: '品牌',
      title: '左上角名字改成可填写的「许愿模式」',
      lift: '+2%',
      point: '顶部不再写死项目名：默认占位「许愿模式」，点一下填名字，入口 / 简洁 / 详细三页一起跟着变。',
      detail: [
        '名字存进浏览器的 localStorage（并用 window.name 兜底），所以切页回来还在；没填之前显示占位「许愿模式」，铅笔与虚线提示它可以编辑。',
        '小标仍是 WISH DASHBOARD · 学园手册看板；页脚里的项目名也随输入即时更新。'
      ],
      evidence: 'input[data-project-name] · placeholder=许愿模式 · localStorage key = wish-dashboard:project-name',
      next: '清空输入会回到「许愿模式」占位；换项目时只改名字，其它内容不用动'
    },
    {
      time: '20:52', category: '进度',
      title: '子代理卡的百分比再放大一档',
      lift: '+2%',
      point: '43.2px 的蓝色百分比 + 6px 进度条：先看到谁在跑、跑到了哪，再看任务名。',
      detail: [
        '进度数字从 1.85rem 放大到 clamp(2.7rem, 3vw, 3.25rem)，进度条加粗 2px，头像略放大；百分比列固定不换行。',
        '它仍然只是一张「子代理卡」：名字、角色、在做什么、完成度，五样都在，但按重要性排序。'
      ],
      evidence: '1440：43.2px / 百分比列 72px / 卡片 463×348；390：无横向溢出',
      next: '保持该布局，不再加装饰'
    }
  ],

  /* 交权已完成；AFK 期间没有待你定 / 审批 / 阻塞 */
  waits: {
    decide: [],
    approve: [],
    blocked: []
  },

  deliverables: [
    { kind: 'HTML', title: '官网设计拆解报告', meta: '两个官网 · 34 张截图 · 17 页', href: '../bluearchive/report.html' },
    { kind: 'HTML', title: '学园手册 · 设计规范', meta: 'tokens + 11 个签名单品 + 活例', href: '../academy-notes/index.html' },
    { kind: 'CSS', title: 'tokens.css', meta: '颜色 / 字体 / 空间 / 动效变量', href: '../academy-notes/tokens.css' },
    { kind: 'JSON', title: 'tokens.json', meta: '机器可读的 token 版本', href: '../academy-notes/tokens.json' }
  ],

  milestones: [
    { date: '12.15 · 18:20', label: '封样 · 交权', note: '五段问单全部通过 · 你离场', state: 'done' },
    { date: '12.15 · 20:30', label: '第 1 代 · 基础', note: 'tokens + 11 个签名单品', state: 'done' },
    { date: '12.15 · 21:48', label: '第 2 代 · 看板', note: '简洁 + 详细 · 当前在这', state: 'doing' },
    { date: '12.16', label: '第 3 代 · 收尾', note: '走查 / 打包 / 验收', state: 'todo' }
  ],

  selfCheck: {
    passed: 7,
    total: 9,
    pending: ['移动端 390px 逐屏走查', '减少动态时翻页过场的实测'],
    hint: '全部通过才算这一代完成'
  },

  archify: {
    title: '许愿模式 · AI 与人的交流流程',
    note: '从上到下：问清 → 打样 → 封样 → 代次 → 交付',
    embedSrc: 'archify-embed.html?embed=1&theme=light',
    href: 'archify-embed.html'
  }
};
