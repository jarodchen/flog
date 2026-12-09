import DefaultTheme from 'vitepress/theme'
import type { EnhanceAppContext } from 'vitepress'
import { defineAsyncComponent } from 'vue'
import Layout from './Layout.vue'
import HomeCarousel from './components/HomeCarousel.vue'
import CategoryCarousel from './components/CategoryCarousel.vue'
import CategoryHeroCarousel from './components/CategoryHeroCarousel.vue'
import 'vitepress-plugin-mermaid-pan-zoom/dist/style.css'
import 'vitepress-allyouneed/theme/styles/index.css'

// 关系图谱组件（与 jarodchen.github.io 同源）。
// VaultGraph：vitepress-allyouneed 自带原版；GraphView：带搜索 / 标签 / 分类
// 过滤与边类型开关的增强版，/graph 页面使用。两者依赖 d3，仅浏览器端有意义，
// 故用异步组件 + <ClientOnly> 加载。
const VaultGraph = defineAsyncComponent(
  () => import('vitepress-allyouneed/theme/components/VaultGraph.vue'),
)
const GraphView = defineAsyncComponent(() => import('./GraphView.vue'))

export default {
  ...DefaultTheme,
  Layout,
  enhanceApp({ app }: EnhanceAppContext) {
    // 修复锚点跳转：拦截所有带 hash 的 <a> 链接点击，手动滚到目标位置。
    // 之所以不用 Vue Router scrollBehavior：
    //   1. EnhanceAppContext 里的 router 类型不确定（VitePress 可能没暴露 scrollBehavior）
    //   2. Layout.vue 的 CSS 可能把滚动容器从 html/body 转移到了 .Layout
    // 这里用最笨但最稳的方式：直接劫持 <a href="#..."> 的 click
    if (typeof window !== 'undefined') {
    window.addEventListener('click', (e) => {
      const target = e.target as HTMLElement
      if (!target) return
      // 向上找最近的 <a> 标签（点击的可能是内部的 span/text）
      const link = target.closest('a') as HTMLAnchorElement | null
      if (!link || !link.hash) return
      // 只处理站内 hash（不处理外部链接、不处理带 pathname 的）
      if (link.pathname !== window.location.pathname) return
      const hash = decodeURIComponent(link.hash)
      const el = document.querySelector(hash) as HTMLElement
      if (!el) return
      // 阻止浏览器默认锚点滚动——它的行为在某些场景下会和我们的手动滚动冲突
      e.preventDefault()
      if (window.location.hash !== link.hash) {
        history.pushState(null, '', link.hash)
      }
      // 等 DOM 稳定后滚
      setTimeout(() => {
        const header = document.querySelector('.VPNav') as HTMLElement
        const headerHeight = header ? header.offsetHeight : 0
        // 同时支持 html/body 和 .Layout 两种滚动容器
        const layout = document.querySelector('.Layout.Layout, .Layout') as HTMLElement
        if (layout && layout.scrollHeight > layout.clientHeight + 10) {
          // .Layout 是滚动容器（有溢出）
          const offset = el.getBoundingClientRect().top - layout.getBoundingClientRect().top + layout.scrollTop - headerHeight - 10
          layout.scrollTo({ top: offset, behavior: 'smooth' })
        } else {
          // html/body 是滚动容器
          const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 10
          window.scrollTo({ top, behavior: 'smooth' })
        }
      }, 30)
    }, true) // capture=true，在 Vue Router 之前拦截
    }
    // 供首页 markdown 通过 <HomeCarousel /> 直接调用（浮动在文章列表右侧）
    app.component('HomeCarousel', HomeCarousel)
    // 供分类索引页 markdown 通过 <CategoryCarousel /> 调用（热门分类精选轮播）
    app.component('CategoryCarousel', CategoryCarousel)
    // 供分类详情页 markdown 通过 <CategoryHeroCarousel /> 调用（网格首位的卡片式轮播）
    app.component('CategoryHeroCarousel', CategoryHeroCarousel)
    // 原版关系图谱（无过滤）
    app.component('VaultGraph', VaultGraph)
    // 增强版关系图谱（搜索 / 标签 / 分类过滤 + 边类型开关），/graph 页面使用
    app.component('GraphView', GraphView)
  }
}
