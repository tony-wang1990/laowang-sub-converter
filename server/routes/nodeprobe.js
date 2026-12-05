import express from 'express'

// 双线节点拨测代理：服务端并行拉取凤凰城（北美）与苏黎世（欧洲）
// 两台拨测接口的实时延迟数据，合并后返回给前端。
// 这样做避免浏览器直接请求 HTTP 的拨测接口时触发混合内容拦截，
// 前端只需调用本站同源的 /api/nodeprobe。
// 拨测目标由两台接口的白名单固定，本路由不接受任何用户指定目标。
const router = express.Router()

const PROBE_NODES = [
    {
        key: 'phoenix',
        label: '北美 · 凤凰城',
        url: process.env.PROBE_PHOENIX_URL || 'http://141.148.134.234:38087/'
    },
    {
        key: 'zurich',
        label: '欧洲 · 苏黎世',
        url: process.env.PROBE_ZURICH_URL || 'http://144.24.244.35:38087/'
    }
]

const FETCH_TIMEOUT_MS = 15000

async function fetchProbe(node) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    try {
        const res = await fetch(node.url, { signal: controller.signal })
        if (!res.ok) {
            return { key: node.key, label: node.label, url: node.url, ok: false, error: `HTTP ${res.status}` }
        }
        const data = await res.json()
        return { key: node.key, label: node.label, url: node.url, ok: true, ...data }
    } catch (err) {
        return {
            key: node.key,
            label: node.label,
            url: node.url,
            ok: false,
            error: err.name === 'AbortError' ? 'timeout' : (err.message || 'fetch failed')
        }
    } finally {
        clearTimeout(timer)
    }
}

router.get('/', async (req, res) => {
    const nodes = await Promise.all(PROBE_NODES.map(fetchProbe))
    res.json({
        timestamp: new Date().toISOString(),
        nodes
    })
})

export default router
