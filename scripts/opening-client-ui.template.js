/**
 * 许愿模式 · 动画出现方式（客户端半边；原动画代码一帧不动）。
 *
 * 模板由 scripts/build-opening-client.mjs 原样内嵌 intro.js 的
 * INTRO_FRAGMENT / SUBMIT_FRAGMENT / OUTRO_FRAGMENT，生成根目录 client.js。
 *
 * - 开屏：仅许愿模式（agentPreset === 'strategist'）的空白会话第一次发送时自动播（每个会话一次）。
 * - 提交 / 片尾：模型调 wish-submit / wish-outro 时，Host 把事件放进队列；
 *   这里每 250ms 取一次，用同一个全屏外壳播放对应原动画，播完通知
 *   /wish-anim-done 让 wish-wait 结束。
 * - 三个画面都以「许愿模式 / 许愿提交 / 许愿完成」四个大字的中心对齐屏幕中心。
 */
window.__ModuleLoader__.load({
  id: 'dsh-wish-mode',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState } = React

    const SLOT = 'conversation.input.overlay'
    const STORE_PREFIX = 'wish-mode:opening-auto:'
    const HOLD_AFTER_LOAD_MS = 3800
    const CLOSE_AFTER_LOAD_MS = 4200
    const FALLBACK_MS = 7000
    const HTML = {
      intro: "__WISH_INTRO_HTML__",
      submit: "__WISH_SUBMIT_HTML__",
      outro: "__WISH_OUTRO_HTML__",
    }

    const CSS = `
.wish-opening {
  position: fixed; inset: 0; z-index: 2147483000; overflow: hidden;
  background: #ffffff; cursor: pointer;
  transition: opacity .35s ease;
}
.wish-opening iframe {
  display: block; width: 100%; height: 100%; border: 0; pointer-events: none;
}
.wish-opening.is-leaving { opacity: 0; }
`

    function OpeningAuto({ sessionId, useSession, useProjection, useDocumentPortal }) {
      const Portal = useDocumentPortal()
      const [current, setCurrent] = useState(null)
      const [frameLoaded, setFrameLoaded] = useState(false)
      const [leaving, setLeaving] = useState(false)
      const currentRef = useRef(null)
      const pendingRef = useRef([])
      const seqRef = useRef(0)
      const armedRef = useRef(false)
      const firedRef = useRef(false)

      const showNext = () => {
        if (currentRef.current || pendingRef.current.length === 0) return
        const next = pendingRef.current.shift()
        const item = { ...next, seq: ++seqRef.current }
        currentRef.current = item
        setFrameLoaded(false)
        setLeaving(false)
        setCurrent(item)
      }

      const finishCurrent = () => {
        const done = currentRef.current
        if (!done) return
        currentRef.current = null
        setCurrent(null)
        if (done.animId) {
          try {
            fetch('/wish-anim-done?id=' + encodeURIComponent(done.animId), { method: 'POST' }).catch(() => {})
          } catch (error) {
            // 通知失败时 Host 侧 wish-wait 还有 15 秒兜底
          }
        }
        window.setTimeout(showNext, 30)
      }

      const blank = useSession((snapshot) => snapshot.blank)
      const promptAttempted = useSession((snapshot) => snapshot.promptAttempted)
      const pending = useSession((snapshot) => snapshot.pendingSubmissions.length > 0)
      const running = useSession((snapshot) => snapshot.running)
      const active = promptAttempted || pending || running
      // 这个客户端插件挂在所有预设上：只有许愿模式的会话才允许自动开屏 / 播放许愿动画。
      // 新会话的 agentPreset 可能在首轮开始前短暂为空，等它落成 strategist 再触发。
      const preset = useProjection('agentPreset')
      const isWishSession = preset === 'strategist'

      // 只有见过空白会话才武装；打开历史会话或追问都不会触发开屏。
      useEffect(() => {
        if (blank) armedRef.current = true
      }, [blank])

      useEffect(() => {
        if (firedRef.current || !active || !armedRef.current || !isWishSession) return
        firedRef.current = true
        let played = false
        try {
          const key = STORE_PREFIX + sessionId
          played = window.sessionStorage.getItem(key) === '1'
          if (!played) window.sessionStorage.setItem(key, '1')
        } catch (error) {
          // 存储不可用时仍靠 firedRef 只播一次
        }
        if (!played) {
          pendingRef.current.push({ kind: 'intro', animId: null })
          showNext()
        }
      }, [active, sessionId, isWishSession])

      // 轮询 Host 的动画队列：wish-submit / wish-outro / 手动 wish-intro 都会进这里。
      useEffect(() => {
        if (!isWishSession) return undefined
        let cancelled = false
        let since = Date.now() - 1
        let timer = 0
        const tick = async () => {
          let delay = 250
          try {
            const response = await fetch('/wish-animation/pending?since=' + since, { cache: 'no-store' })
            if (response.ok) {
              const list = await response.json()
              if (Array.isArray(list)) {
                for (const item of list) {
                  if (!item || typeof item.at !== 'number' || item.at < since) continue
                  since = Math.max(since, item.at)
                  if (item.kind === 'intro' || item.kind === 'submit' || item.kind === 'outro') {
                    pendingRef.current.push({ kind: item.kind, animId: item.id })
                    showNext()
                  }
                }
              }
            } else {
              // Host 侧还没加载队列路由（旧进程）时放慢轮询，重启后页面重载即恢复。
              delay = 2000
            }
          } catch (error) {
            // 队列暂不可用时下一轮再取
          }
          if (!cancelled) timer = window.setTimeout(tick, delay)
        }
        tick()
        return () => {
          cancelled = true
          window.clearTimeout(timer)
        }
      }, [sessionId, isWishSession])

      // 播放兜底 / Esc 跳过
      useEffect(() => {
        if (!current) return undefined
        const fallback = window.setTimeout(finishCurrent, FALLBACK_MS)
        const onKey = (event) => { if (event.key === 'Escape') finishCurrent() }
        window.addEventListener('keydown', onKey)
        return () => {
          window.clearTimeout(fallback)
          window.removeEventListener('keydown', onKey)
        }
      }, [current])

      // 蓝色幕布已去掉；开头留 1s 白色，标题 1s 入场 → 光环 1.65s → 作者 2.75s+0.55s，约 3.3 秒跑完。
      // 从 iframe onLoad 起等 3.8s 再淡出 0.35s，不截断结尾。
      useEffect(() => {
        if (!current || !frameLoaded) return undefined
        const hold = window.setTimeout(() => setLeaving(true), HOLD_AFTER_LOAD_MS)
        const close = window.setTimeout(finishCurrent, CLOSE_AFTER_LOAD_MS)
        return () => {
          window.clearTimeout(hold)
          window.clearTimeout(close)
        }
      }, [current, frameLoaded])

      if (!current || !Portal) return null
      const srcDoc = HTML[current.kind] || HTML.intro
      return h(
        Portal,
        null,
        h('style', null, CSS),
        h(
          'div',
          {
            className: 'wish-opening' + (leaving ? ' is-leaving' : ''),
            'data-wish-opening': current.kind,
            'aria-hidden': 'true',
            style: { visibility: frameLoaded ? 'visible' : 'hidden' },
            onClick: finishCurrent,
          },
          h('iframe', {
            key: current.seq,
            srcDoc,
            sandbox: 'allow-scripts',
            title: '许愿模式动画',
            tabIndex: -1,
            'data-wish-opening-frame': current.kind,
            onLoad: () => setFrameLoaded(true),
          }),
        ),
      )
    }

    /** 左侧固定入口的图标：四格看板 + 一条上升的勾。 */
    function DashboardGlyph({ size = 16, active = false }) {
      return h(
        'svg',
        { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', 'aria-hidden': 'true', style: { display: 'block' } },
        h('rect', { x: 2, y: 2, width: 5, height: 5, rx: 1.1, fill: 'currentColor', opacity: active ? 1 : 0.85 }),
        h('rect', { x: 9, y: 2, width: 5, height: 5, rx: 1.1, fill: 'currentColor', opacity: active ? 1 : 0.55 }),
        h('rect', { x: 2, y: 9, width: 5, height: 5, rx: 1.1, fill: 'currentColor', opacity: active ? 1 : 0.55 }),
        h('path', {
          d: 'M9.4 13.2l1.8-2 1.2 1.2 2-3.1',
          stroke: 'currentColor',
          strokeWidth: 1.4,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          opacity: active ? 1 : 0.85,
        }),
      )
    }

    /**
     * DSH 固定主面板：填满中央区域，里面是新看板的 iframe。
     * 页面自己负责响应式布局；iframe 始终 100% 宽高，不写死像素，
     * 因此随主面板宽度 / 窗口尺寸变化时不会出现外层裁切或双滚动条。
     */
    function DashboardPanel() {
      return h(
        'div',
        {
          'data-wish-dashboard-panel': '1',
          style: {
            width: '100%', height: '100%', minHeight: 0, display: 'flex',
            flexDirection: 'column', background: '#f8f8f8',
          },
        },
        h('iframe', {
          src: '/wish-dashboard/',
          title: '愿望看板',
          style: {
            flex: '1 1 0', width: '100%', minHeight: 0, border: 0,
            display: 'block', background: '#f8f8f8',
          },
        }),
      )
    }

    /**
     * DSH 会话视图（落在 Chat / Trajectory / Stats 同一 View 行）。
     * conversation.view 的 scope 是 session，标准 props 直接带 sessionId：
     * 看板始终取当前会话的 workflow state，切会话自动换数据，不放在全局侧栏。
     */
    function WishDashboardView({ sessionId, useProjection }) {
      const preset = useProjection('agentPreset')
      if (preset && preset !== 'strategist') {
        return h(
          'div',
          { style: { width: '100%', height: '100%', display: 'grid', placeItems: 'center', color: 'var(--muted-foreground)', fontSize: 14 } },
          '当前会话不是许愿模式，没有愿望看板。',
        )
      }
      return h(
        'div',
        {
          'data-wish-dashboard-view': '1',
          style: {
            width: '100%', height: '100%', minHeight: 0, display: 'flex',
            flexDirection: 'column', background: '#f8f8f8',
          },
        },
        h('iframe', {
          src: '/wish-dashboard/?session=' + encodeURIComponent(sessionId || ''),
          title: '愿望看板',
          style: {
            flex: '1 1 0', width: '100%', minHeight: 0, border: 0,
            display: 'block', background: '#f8f8f8',
          },
        }),
      )
    }

    return {
      name: 'wish-mode-client',
      inject: ['slots'],
      apply(ctx) {
        /**
         * conversation.view 的名单是全局的，不会按会话过滤；所以不能永久注册，
         * 否则创造 / 标准等会话也会出现「愿望看板」页签。
         * 这个零渲染观察者挂在 session 级的 conversation.input.overlay：
         * 只有当前会话是许愿模式时才注册视图，切走后立即 dispose。
         * 必须定义在 apply 内：effect 里要用到 apply(ctx) 这个 ctx。
         */
        let viewGates = 0
        let disposeDashboardView = null
        function WishDashboardViewGate({ useProjection }) {
          const isWish = useProjection('agentPreset') === 'strategist'
          useEffect(() => {
            if (!isWish) return undefined
            viewGates += 1
            if (viewGates === 1) {
              try {
                disposeDashboardView = ctx.slots.register(
                  { name: 'conversation.view', id: 'wish-dashboard', order: 20, label: '愿望看板' },
                  WishDashboardView,
                )
              } catch (error) {
                viewGates -= 1
                console.warn('wish-mode: cannot register dashboard view', error)
              }
            }
            return () => {
              viewGates -= 1
              if (viewGates === 0 && disposeDashboardView) {
                try { disposeDashboardView() } catch (_) {}
                disposeDashboardView = null
              }
            }
          }, [isWish])
          return null
        }

        ctx.slots.inject(SLOT, () => ctx.slots.register(
          { name: SLOT, id: 'wish-mode.opening-auto', order: 900 },
          OpeningAuto,
        ))
        ctx.slots.inject(SLOT, () => ctx.slots.register(
          { name: SLOT, id: 'wish-mode.dashboard-view-gate', order: 910 },
          WishDashboardViewGate,
        ))
      },
    }
  },
});
