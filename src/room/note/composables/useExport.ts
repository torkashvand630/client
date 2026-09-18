import type { Editor } from '@tiptap/vue-3'

export type ExportFormat = 'markdown' | 'html' | 'pdf'

/** Print-ready stylesheet embedded in the exported HTML / PDF document */
const DOCUMENT_CSS = `
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0; padding: 48px 24px;
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    font-size: 16px; line-height: 1.7; color: #18181b; background: #fff;
  }
  main { max-width: 760px; margin: 0 auto; }
  main > * + * { margin-top: 0.75em; }
  h1 { font-size: 2.25rem; font-weight: 800; line-height: 1.15; letter-spacing: -0.02em; margin: 1.5em 0 0; }
  h2 { font-size: 1.75rem; font-weight: 700; line-height: 1.25; letter-spacing: -0.015em; margin: 1.4em 0 0; }
  h3 { font-size: 1.375rem; font-weight: 600; line-height: 1.3; margin: 1.2em 0 0; }
  h1:first-child, h2:first-child, h3:first-child { margin-top: 0; }
  p { margin: 0; }
  ul, ol { padding-left: 1.5rem; margin: 0; }
  li > p { margin: 0.2em 0; }
  ul[data-type="taskList"] { list-style: none; padding-left: 0.25rem; }
  ul[data-type="taskList"] li { display: flex; align-items: flex-start; gap: 0.6rem; }
  ul[data-type="taskList"] li > label { flex: 0 0 auto; margin-top: 0.35rem; }
  ul[data-type="taskList"] li > label input { width: 1rem; height: 1rem; accent-color: #7c3aed; }
  ul[data-type="taskList"] li[data-checked="true"] > div { text-decoration: line-through; color: #71717a; }
  blockquote { border-left: 3px solid #7c3aed; padding-left: 1rem; margin: 0; color: #52525b; font-style: italic; }
  code { background: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 6px; padding: 0.15em 0.4em; font-size: 0.9em;
         font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  pre { background: #f4f4f5; border: 1px solid #e4e4e7; border-radius: 12px; padding: 1rem 1.25rem; overflow-x: auto;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 0.9rem; }
  pre code { background: none; border: 0; padding: 0; font-size: inherit; }
  hr { border: 0; border-top: 2px solid #e4e4e7; margin: 2rem 0; }
  mark { background: #fde68a; border-radius: 0.2em; padding: 0 0.15em; }
  a { color: #7c3aed; text-decoration: underline; text-underline-offset: 3px; }
  img { max-width: 100%; height: auto; border-radius: 12px; border: 1px solid #e4e4e7; display: block; margin: 1rem 0; }
  .tableWrapper { overflow-x: auto; margin: 1.25rem 0; }
  table { border-collapse: collapse; width: 100%; table-layout: fixed; }
  td, th { border: 1px solid #e4e4e7; padding: 0.5rem 0.75rem; vertical-align: top; text-align: left; }
  th { background: #f4f4f5; font-weight: 600; }
  td > *, th > * { margin: 0; }
  [data-type="emoji"] img { width: 1.15em; height: 1.15em; vertical-align: -0.2em; border: 0; border-radius: 0; margin: 0; display: inline-block; }
  footer.export-meta { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid #e4e4e7; font-size: 0.75rem; color: #a1a1aa; }
  @media print {
    body { padding: 0; }
    @page { margin: 20mm; }
    footer.export-meta { display: none; }
  }
`

function escapeHtml(input: string) {
  return input.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!)
}

/** Turn relative upload URLs (/uploads/x.png) into absolute ones so exports work outside the app */
function absolutizeUrls(html: string) {
  return html.replace(/(src|href)="(\/[^"]*)"/g, (_m, attr: string, path: string) => `${attr}="${location.origin}${path}"`)
}

/** Build a complete, self-contained HTML document from editor HTML */
export function buildHtmlDocument(editor: Editor, title: string) {
  const body = absolutizeUrls(editor.getHTML())
  const exported = new Date().toLocaleString()
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<meta name="generator" content="CollabDocs">
<style>${DOCUMENT_CSS}</style>
</head>
<body>
<main>
${body}
<footer class="export-meta">Exported from CollabDocs · ${escapeHtml(title)} · ${escapeHtml(exported)}</footer>
</main>
</body>
</html>
`
}

/** Convert the editor content to Markdown (requires the @tiptap/markdown extension) */
export function buildMarkdown(editor: Editor) {
  const md = editor.getMarkdown().replace(/\]\((\/uploads\/[^)]+)\)/g, (_m, path: string) => `](${location.origin}${path})`)
  return md.trimEnd() + '\n'
}

function safeFilename(name: string, ext: string) {
  const base = name
    .trim()
    .replace(/[^\w\- ]+/g, '')
    .replace(/\s+/g, '-')
    .slice(0, 60) || 'document'
  return `${base}.${ext}`
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.rel = 'noopener'
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Give the browser a tick to start the download before revoking
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/**
 * PDF export: render the standalone HTML document in a hidden iframe and open
 * the browser's print dialog (user chooses "Save as PDF"). This produces true
 * vector PDFs with selectable text, needs no heavy client libraries and works
 * offline in every modern browser.
 */
function printAsPdf(html: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const iframe = document.createElement('iframe')
    iframe.setAttribute('aria-hidden', 'true')
    iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;'
    document.body.appendChild(iframe)

    const cleanup = () => setTimeout(() => iframe.remove(), 500)

    iframe.onload = () => {
      const win = iframe.contentWindow
      if (!win) {
        cleanup()
        reject(new Error('Could not create print frame'))
        return
      }
      win.addEventListener('afterprint', cleanup, { once: true })
      // Wait one frame so fonts/layout settle before printing
      requestAnimationFrame(() => {
        try {
          win.focus()
          win.print()
          resolve()
        } catch (err) {
          cleanup()
          reject(err instanceof Error ? err : new Error(String(err)))
        }
      })
    }

    const doc = iframe.contentDocument
    if (!doc) {
      cleanup()
      reject(new Error('Could not access print frame'))
      return
    }
    doc.open()
    doc.write(html)
    doc.close()
  })
}

export function useExport() {
  async function exportDocument(editor: Editor, format: ExportFormat, title: string) {
    switch (format) {
      case 'markdown':
        downloadBlob(buildMarkdown(editor), safeFilename(title, 'md'), 'text/markdown;charset=utf-8')
        break
      case 'html':
        downloadBlob(buildHtmlDocument(editor, title), safeFilename(title, 'html'), 'text/html;charset=utf-8')
        break
      case 'pdf':
        await printAsPdf(buildHtmlDocument(editor, title))
        break
    }
  }

  async function copyAs(editor: Editor, format: Exclude<ExportFormat, 'pdf'>, title: string) {
    const text = format === 'markdown' ? buildMarkdown(editor) : buildHtmlDocument(editor, title)
    await navigator.clipboard.writeText(text)
  }

  return { exportDocument, copyAs }
}
