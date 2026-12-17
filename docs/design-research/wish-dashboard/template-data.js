/*
 * 愿望看板 · 简洁版空白模板数据
 *
 * <AI prompt:类型> 是内容占位符，填时换成本次真实内容；
 * 数值槽（overall / percent / completed / passed / total）默认 0，填时改数字。
 * 列表长度决定卡片数量：news 至少 1 条（最新进展），后面的是“过去的进展”。
 * waits 三组为空时，不显示“卡点”卡；有需要用户处理的事时再填对应数组。
 */
window.DASHBOARD = {
  meta: {
    demo: false,
    code: '<AI prompt:code>',
    project: '<AI prompt:project>',
    projectPlaceholder: '许愿模式',
    subtitle: '<AI prompt:subtitle>',
    updated: '<AI prompt:updated>',
    updateDate: '<AI prompt:update-date>',
    dataBadge: '<AI prompt:data-badge>'
  },

  phase: 'afk',
  overall: 0,

  current: {
    title: '<AI prompt:stage>',
    generation: '<AI prompt:generation>',
    percent: 0,
    doing: '<AI prompt:doing>',
    shortDoing: '<AI prompt:doing-short>',
    next: '<AI prompt:next>',
    eta: '<AI prompt:eta>'
  },

  afk: {
    since: '<AI prompt:since>',
    completed: 0
  },

  tasks: [],
  agents: [],

  news: [
    {
      time: '<AI prompt:time>',
      category: '<AI prompt:category>',
      title: '<AI prompt:title>',
      lift: '<AI prompt:lift>',
      point: '<AI prompt:point>',
      detail: ['<AI prompt:detail>'],
      evidence: '<AI prompt:evidence>',
      next: '<AI prompt:next>'
    },
    { time: '<AI prompt:time>', category: '<AI prompt:category>', title: '<AI prompt:title>', lift: '<AI prompt:lift>', point: '<AI prompt:point>', detail: ['<AI prompt:detail>'], evidence: '<AI prompt:evidence>', next: '<AI prompt:next>' },
    { time: '<AI prompt:time>', category: '<AI prompt:category>', title: '<AI prompt:title>', lift: '<AI prompt:lift>', point: '<AI prompt:point>', detail: ['<AI prompt:detail>'], evidence: '<AI prompt:evidence>', next: '<AI prompt:next>' },
    { time: '<AI prompt:time>', category: '<AI prompt:category>', title: '<AI prompt:title>', lift: '<AI prompt:lift>', point: '<AI prompt:point>', detail: ['<AI prompt:detail>'], evidence: '<AI prompt:evidence>', next: '<AI prompt:next>' },
    { time: '<AI prompt:time>', category: '<AI prompt:category>', title: '<AI prompt:title>', lift: '<AI prompt:lift>', point: '<AI prompt:point>', detail: ['<AI prompt:detail>'], evidence: '<AI prompt:evidence>', next: '<AI prompt:next>' }
  ],

  waits: { decide: [], approve: [], blocked: [] },
  deliverables: [],
  milestones: [],

  selfCheck: {
    passed: 0,
    total: 0,
    pending: [],
    hint: '<AI prompt:self-check-hint>'
  }
};
