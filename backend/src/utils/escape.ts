// 安全工具：把不可信字符串插进 HTML/JS 上下文前做转义，杜绝 XSS
// 注意：这是“后端把用户数据嵌入 HTML 模板”专用；前端 React 默认会转义，一般不用额外处理。

export function escapeHtml(value: unknown): string {
  if (value == null) return ''
  const str = String(value)
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\//g, '&#47;')
    .replace(/`/g, '&#96;')
}

export function escapeAttr(value: unknown): string {
  return escapeHtml(value)
}

export function escapeJsStr(value: unknown): string {
  // 把任意值转义成可直接放进 '' / "" 字符串字面量里的内容
  if (value == null) return ''
  const str = String(value)
  return str
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t')
    .replace(/</g, '\\x3c')
    .replace(/>/g, '\\x3e')
    .replace(/&/g, '\\x26')
}
