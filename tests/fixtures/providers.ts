/** Helpers that build the HTML envelopes YouTube and YouTube Music serve. */

function escapeJsSingleQuoted(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export function youtubeHtml(data: unknown, style: 'var' | 'window' = 'var', trailing = ''): string {
  const json = JSON.stringify(data)
  if (style === 'window') {
    return `<html><body><script>window["ytInitialData"] = ${json};${trailing}</script></body></html>`
  }
  return `<html><body><script>var ytInitialData = ${json};${trailing}</script></body></html>`
}

export function musicHtml(data: unknown, path = '/search'): string {
  const pathLiteral = escapeJsSingleQuoted(path).replace(/\//g, '\\/')
  const dataLiteral = escapeJsSingleQuoted(JSON.stringify(data))
  return (
    '<html><body><script>' +
    `initialData.push({path: '${pathLiteral}', params: JSON.parse('\\x7b\\x7d'), ` +
    `data: '${dataLiteral}'});` +
    '</script></body></html>'
  )
}
