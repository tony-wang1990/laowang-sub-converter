<template>
  <main class="page">
    <section class="page-shell stack">
      <header class="hero-surface">
        <div>
          <p class="section-label">DUAL-LINE NODE PROBE</p>
          <h1 class="title-xl">北美 + 欧洲双线节点检测</h1>
          <p class="subtitle">
            实时拨测凤凰城（北美）与苏黎世（欧洲）两台节点到常用目标的延迟，
            帮你判断哪条线路更快。数据由两台拨测接口实时返回。
          </p>
        </div>
        <Waypoints :size="34" />
      </header>

      <div class="actions">
        <button class="btn btn-primary" type="button" :disabled="loading" @click="load">
          <Loader2 v-if="loading" :size="18" class="spin" />
          <RefreshCw v-else :size="18" />
          <span>{{ loading ? '检测中…' : '重新检测' }}</span>
        </button>
        <span v-if="timestamp" class="timestamp">检测时间：{{ timestamp }}</span>
      </div>

      <p v-if="error" class="error">{{ error }}</p>

      <section v-for="node in nodes" :key="node.key" class="panel node-panel">
        <header class="node-head">
          <div>
            <h2>{{ node.label }}</h2>
            <p class="node-meta">{{ node.node || node.key }} · {{ node.region || '' }}</p>
          </div>
          <span :class="['status', node.ok ? 'ok' : 'bad']">{{ node.ok ? '在线' : '离线' }}</span>
        </header>
        <p v-if="!node.ok" class="error">拨测接口无响应：{{ node.error || '未知错误' }}</p>
        <table v-else class="probe-table">
          <thead>
            <tr><th>目标</th><th>解析 IP</th><th>延迟</th></tr>
          </thead>
          <tbody>
            <tr v-for="t in node.targets" :key="t.name">
              <td>{{ t.name }}<span class="host">{{ t.host }}</span></td>
              <td class="mono">{{ t.ip || '—' }}</td>
              <td>
                <strong v-if="t.ok" :class="latencyClass(t.latency_ms)">{{ t.latency_ms }} ms</strong>
                <span v-else class="bad">失败</span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <p class="note">
        延迟为 TCP 连接耗时（3 次取最小）。凤凰城与苏黎世各跑一个轻量拨测服务，
        目标固定为白名单（Cloudflare / Google DNS 与 199060.xyz 各站），不接受任意目标探测。
      </p>
    </section>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { Loader2, RefreshCw, Waypoints } from 'lucide-vue-next'

const nodes = ref([])
const timestamp = ref('')
const loading = ref(false)
const error = ref('')

function latencyClass(ms) {
  if (ms == null) return ''
  if (ms < 50) return 'good'
  if (ms < 200) return 'warn'
  return 'bad'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await fetch('/api/nodeprobe')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const data = await res.json()
    nodes.value = data.nodes || []
    timestamp.value = data.timestamp ? new Date(data.timestamp).toLocaleString() : ''
    if (!nodes.value.length) error.value = '未返回任何节点数据'
  } catch (e) {
    error.value = '检测失败：' + (e.message || '未知错误')
    nodes.value = []
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.timestamp {
  color: var(--muted, #888);
  font-size: 0.9rem;
}
.error {
  color: #d33;
}
.node-panel {
  padding: 18px 20px;
}
.node-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.node-head h2 {
  margin: 0;
  font-size: 1.15rem;
}
.node-meta {
  margin: 2px 0 0;
  color: var(--muted, #888);
  font-size: 0.85rem;
}
.status {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.85rem;
  background: #eee;
}
.status.ok {
  background: #dff3e4;
  color: #1c7c3a;
}
.status.bad {
  background: #fbe3e3;
  color: #b3261e;
}
.probe-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.95rem;
}
.probe-table th,
.probe-table td {
  text-align: left;
  padding: 8px 6px;
  border-bottom: 1px solid var(--border, #e5e5e5);
}
.probe-table th {
  color: var(--muted, #888);
  font-weight: 600;
}
.host {
  display: block;
  font-size: 0.8rem;
  color: var(--muted, #888);
}
.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.85rem;
}
.good {
  color: #1c7c3a;
}
.warn {
  color: #b26a00;
}
.bad {
  color: #b3261e;
}
.note {
  color: var(--muted, #888);
  font-size: 0.85rem;
}
.spin {
  animation: spin 1s linear infinite;
}
@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
