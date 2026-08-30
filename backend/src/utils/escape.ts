// XSS 逃逸工具：把用户输入放到 HTML 正文 / 属性 / JS 字符串前都要先走一遍
const HTML_RE = /[&<>"'`\/]/g
const HTML_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '`': '&#96;',
  '/': '&#x2F;',
}
export function escapeHtml(raw: unknown): string {
  if (raw == null) return ''
  return String(raw).replace(HTML_RE, (c) => HTML_MAP[c] || c)
}

const ATTR_RE = /[^a-zA-Z0-9_.,\-~]/g
export function escapeAttr(raw: unknown): string {
  if (raw == null) return ''
  return String(raw).replace(ATTR_RE, (c) => '&#x' + c.codePointAt(0)!.toString(16).toUpperCase().padStart(2, '0') + ';')
}

const JS_RE = /[^a-zA-Z0-9_]/g
export function escapeJs(raw: unknown): string {
  if (raw == null) return ''
  return String(raw).replace(JS_RE, (c) => {
    const cp = c.codePointAt(0)!
    if (cp < 0x10000) return '\\u' + cp.toString(16).padStart(4, '0')
    cp -= 0x10000
    const hi = 0xD800 + (cp >> 10)
    const lo = 0xDC00 + (cp & 0x3FF)
    return '\\u' + hi.toString(16).padStart(4, '0') + '\\u' + lo.toString(16).padStart(4, '0')
  })
}
