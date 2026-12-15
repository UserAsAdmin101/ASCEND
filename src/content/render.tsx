import type { ReactNode } from 'react'

/**
 * Renders the small Markdown subset a lesson body may use: paragraphs, `**bold**`,
 * inline code, bullet lists, `##`/`###` headings and fenced code blocks. The text
 * becomes React nodes, never HTML, so nothing in a lesson can inject markup.
 */
function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let last = 0
  let index = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) out.push(text.slice(last, match.index))
    const token = match[0]
    if (token.startsWith('**')) {
      out.push(<strong key={`${key}-b${index}`}>{token.slice(2, -2)}</strong>)
    } else {
      out.push(
        <code key={`${key}-c${index}`} className="mono rounded bg-elevated px-1 text-[12px]">
          {token.slice(1, -1)}
        </code>,
      )
    }
    index++
    last = match.index + token.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

export function renderBody(body: string): ReactNode[] {
  const lines = body.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let paragraph: string[] = []
  let bullets: string[] = []
  let code: string[] | null = null
  let key = 0

  const flushParagraph = () => {
    if (!paragraph.length) return
    const k = key++
    blocks.push(<p key={`p${k}`}>{inline(paragraph.join(' '), `p${k}`)}</p>)
    paragraph = []
  }
  const flushBullets = () => {
    if (!bullets.length) return
    const k = key++
    blocks.push(
      <ul key={`ul${k}`} className="list-disc space-y-1 pl-5">
        {bullets.map((item, j) => (
          <li key={j}>{inline(item, `li${k}-${j}`)}</li>
        ))}
      </ul>,
    )
    bullets = []
  }
  const flushCode = () => {
    if (code === null) return
    const k = key++
    blocks.push(
      <pre key={`pre${k}`} className="mono overflow-x-auto border border-line bg-elevated p-3 text-[12px]">
        <code>{code.join('\n')}</code>
      </pre>,
    )
    code = null
  }

  for (const raw of lines) {
    const line = raw.trimEnd()
    if (code !== null) {
      if (line.trim() === '```') flushCode()
      else code.push(raw)
      continue
    }
    if (line.trim() === '```') {
      flushParagraph()
      flushBullets()
      code = []
      continue
    }
    if (!line.trim()) {
      flushParagraph()
      flushBullets()
      continue
    }
    const heading = /^(#{2,3})\s+(.*)$/.exec(line)
    if (heading) {
      flushParagraph()
      flushBullets()
      const k = key++
      const text = heading[2] ?? ''
      blocks.push(
        heading[1] === '##' ? (
          <h4 key={`h${k}`} className="font-semibold">
            {inline(text, `h${k}`)}
          </h4>
        ) : (
          <h5 key={`h${k}`} className="font-semibold">
            {inline(text, `h${k}`)}
          </h5>
        ),
      )
      continue
    }
    const bullet = /^[-*]\s+(.*)$/.exec(line)
    if (bullet) {
      flushParagraph()
      bullets.push(bullet[1] ?? '')
      continue
    }
    flushBullets()
    paragraph.push(line.trim())
  }
  flushParagraph()
  flushBullets()
  flushCode()
  return blocks
}
