/**
 * Typorea — image resource organizer.
 *
 * Scans the active Markdown document for local image references, copies them
 * into the document's assets directory (relative path), rewrites the Markdown
 * links to those relative paths and reports missing / remote / unused files.
 *
 * The module is intentionally free of Electron / window dependencies: file I/O
 * is injected through `OrganizerFs` so the logic is fully unit-testable.
 */

export interface ImageReference {
  /** Alt text (may be empty). */
  alt: string
  /** Decoded destination without angle brackets. */
  src: string
  title: string | null
  /** Range of the whole `![alt](src "title")` token. */
  start: number
  end: number
  /** Range of the destination token (includes `< >` when angle-bracketed). */
  srcStart: number
  srcEnd: number
  angleBracketed: boolean
}

export interface OrganizerFs {
  sep: string
  isAbsolute(pathname: string): boolean
  dirname(pathname: string): string
  join(...paths: string[]): string
  basename(pathname: string): string
  extname(pathname: string): string
  normalize(pathname: string): string
  relative(from: string, to: string): string
  exists(pathname: string): Promise<boolean>
  ensureDir(pathname: string): Promise<void>
  copy(src: string, dest: string): Promise<void>
  readdir(pathname: string): Promise<string[]>
  isImage(pathname: string): Promise<boolean>
}

export interface OrganizeImagesOptions {
  markdown: string
  documentPath: string
  assetsDirName: string
  fs: OrganizerFs
}

export interface OrganizeImagesResult {
  markdown: string
  changed: boolean
  copied: string[]
  alreadyInAssets: number
  remote: number
  missing: string[]
  notImages: string[]
  unusedAssets: string[]
  assetsDir: string
  collisionsResolved: number
  edits: number
}

const IMAGE_EXTENSIONS = [
  'png',
  'jpg',
  'jpeg',
  'gif',
  'webp',
  'svg',
  'bmp',
  'ico',
  'tif',
  'tiff',
  'avif'
]

const IMAGE_EXT_SET = new Set(IMAGE_EXTENSIONS)

/** Match inline Markdown images: `![alt](src "title")`. */
const IMAGE_RE =
  /!\[([^\]]*)\]\(\s*(<[^>\n]+>|[^)\s]+)(?:\s+("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\([^)]*\)))?\s*\)/g

const isProtectedIndex = (index: number, ranges: Array<[number, number]>): boolean =>
  ranges.some(([start, end]) => index >= start && index < end)

/** Collect fenced-code-block and inline-code ranges so we never touch code examples. */
export const collectProtectedRanges = (markdown: string): Array<[number, number]> => {
  const ranges: Array<[number, number]> = []

  // Fenced code blocks (``` / ~~~)
  let fence: { char: string; length: number; start: number } | null = null
  let offset = 0
  const lines = markdown.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const lineStart = offset
    const lineEnd = offset + line.length
    const fm = /^\s{0,3}(`{3,}|~{3,})/.exec(line)
    if (fence) {
      if (fm && fm[1][0] === fence.char && fm[1].length >= fence.length) {
        ranges.push([fence.start, Math.min(lineEnd + 1, markdown.length)])
        fence = null
      }
    } else if (fm) {
      fence = { char: fm[1][0], length: fm[1].length, start: lineStart }
    }
    offset = lineEnd + 1
  }
  if (fence) ranges.push([fence.start, markdown.length])

  // Inline code spans outside fenced blocks
  const inlineRe = /(`+)([\s\S]*?)\1/g
  let im: RegExpExecArray | null
  while ((im = inlineRe.exec(markdown))) {
    const start = im.index
    const end = start + im[0].length
    if (!ranges.some(([a, b]) => start < b && end > a)) ranges.push([start, end])
  }

  return ranges
}

/** Find all inline Markdown image references outside code. */
export const findImageReferences = (markdown: string): ImageReference[] => {
  const protectedRanges = collectProtectedRanges(markdown)
  const results: ImageReference[] = []
  IMAGE_RE.lastIndex = 0
  let match: RegExpExecArray | null
  while ((match = IMAGE_RE.exec(markdown))) {
    const fullStart = match.index
    if (isProtectedIndex(fullStart, protectedRanges)) continue

    const raw = match[0]
    const destinationToken = match[2]
    const open = raw.indexOf('](')
    if (open < 0) continue
    let rawOffset = open + 2
    while (rawOffset < raw.length && /\s/.test(raw[rawOffset])) rawOffset++
    const srcStart = fullStart + rawOffset
    const srcEnd = srcStart + destinationToken.length

    const angleBracketed = destinationToken.startsWith('<') && destinationToken.endsWith('>')
    const src = angleBracketed ? destinationToken.slice(1, -1) : destinationToken
    const rawTitle = match[3] ?? null
    const title = rawTitle
      ? rawTitle.replace(/^["'(]/, '').replace(/["')]$/, '')
      : null

    results.push({
      alt: match[1] ?? '',
      src,
      title,
      start: fullStart,
      end: fullStart + raw.length,
      srcStart,
      srcEnd,
      angleBracketed
    })
  }
  return results
}

/** true for http(s):, data:, blob:, etc. — not local file paths. */
export const isRemoteOrDataSrc = (src: string): boolean => {
  if (!src) return false
  // Windows drive letter path is local despite the `C:` shape.
  if (/^[a-z]:[\\/]/i.test(src)) return false
  if (/^file:/i.test(src)) return false
  if (src.startsWith('//')) return true
  return /^[a-z][a-z0-9+.-]*:/i.test(src)
}

/** Convert `file:///C:/a b.png` into a local path. */
export const fileUrlToLocalPath = (url: string): string => {
  let value = url.replace(/^file:\/\//i, '')
  if (/^\/[a-z]:/i.test(value)) value = value.slice(1)
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** Decode a Markdown destination and strip its surrounding/style decorations. */
export const markdownSrcToPath = (src: string): string => {
  let value = src.trim()
  if (value.startsWith('<') && value.endsWith('>')) value = value.slice(1, -1)
  // Strip fragment/query only when it is not part of a Windows path.
  if (/^file:/i.test(value)) value = fileUrlToLocalPath(value)
  else {
    const cut = value.search(/[?#]/)
    if (cut > 0) value = value.slice(0, cut)
    try {
      value = decodeURIComponent(value)
    } catch {
      /* keep raw */
    }
  }
  return value
}

export const isImageFileName = (name: string): boolean => {
  const dot = name.lastIndexOf('.')
  if (dot <= 0) return false
  return IMAGE_EXT_SET.has(name.slice(dot + 1).toLowerCase())
}

const sanitizeSegment = (value: string): string =>
  value
    .normalize('NFC')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '')

/** Produce a Markdown-friendly file name without spaces or path-hostile chars. */
export const sanitizeAssetFileName = (src: string): string => {
  const slashNormalized = src.replace(/\\/g, '/')
  const rawBase = slashNormalized.slice(slashNormalized.lastIndexOf('/') + 1)
  const decoded = decodeMarkdownPath(rawBase)
  const ext = decoded.includes('.') ? decoded.slice(decoded.lastIndexOf('.')) : ''
  const stem = ext ? decoded.slice(0, decoded.length - ext.length) : decoded
  const safeStem = sanitizeSegment(stem) || 'image'
  const safeExt = ext ? `.${sanitizeSegment(ext.slice(1)).toLowerCase()}` : ''
  return `${safeStem}${safeExt}`
}

const decodeMarkdownPath = (value: string): string => {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

export const sanitizeAssetsDirName = (value: string): string => {
  const normalized = (value || '').trim().replace(/\\/g, '/').replace(/^\.\//, '')
  if (!normalized) return 'assets'
  const cleaned = normalized
    .split('/')
    .map((segment) => sanitizeSegment(segment))
    .filter((segment) => !!segment && segment !== '..')
  return cleaned.length ? cleaned.join('/') : 'assets'
}

const addSuffix = (fileName: string, suffix: number): string => {
  const dot = fileName.lastIndexOf('.')
  if (dot <= 0) return `${fileName}-${suffix}`
  return `${fileName.slice(0, dot)}-${suffix}${fileName.slice(dot)}`
}

/**
 * Copy local images referenced by the document into `assetsDirName` (relative
 * to the document) and rewrite links to relative paths. Never deletes files.
 */
export const organizeDocumentImages = async (
  options: OrganizeImagesOptions
): Promise<OrganizeImagesResult> => {
  const { markdown, documentPath, fs } = options
  const docDir = fs.dirname(documentPath)
  const assetsDirName = sanitizeAssetsDirName(options.assetsDirName)
  const assetsDir = fs.join(docDir, assetsDirName)
  const refs = findImageReferences(markdown)

  const groups = new Map<string, ImageReference[]>()
  for (const ref of refs) {
    const list = groups.get(ref.src)
    if (list) list.push(ref)
    else groups.set(ref.src, [ref])
  }

  const newSrcBySrc = new Map<string, string>()
  const copied: string[] = []
  const plans: Array<{ absSource: string; destPath: string }> = []
  const missing = new Set<string>()
  const notImages = new Set<string>()
  const usedNames = new Set<string>()
  let remote = 0
  let alreadyInAssets = 0
  let collisionsResolved = 0

  for (const [src, groupRefs] of groups) {
    if (!src || src.startsWith('#')) continue
    if (isRemoteOrDataSrc(src)) {
      remote += groupRefs.length
      continue
    }

    const localPath = markdownSrcToPath(src)
    if (!localPath) continue

    const absSource = fs.isAbsolute(localPath)
      ? fs.normalize(localPath)
      : fs.normalize(fs.join(docDir, localPath))

    if (!(await fs.exists(absSource))) {
      missing.add(src)
      continue
    }
    if (!(await fs.isImage(absSource))) {
      notImages.add(src)
      continue
    }

    const relToAssets = fs.relative(assetsDir, absSource)
    const insideAssets =
      !!relToAssets &&
      relToAssets !== '..' &&
      !relToAssets.startsWith(`..${fs.sep}`) &&
      !fs.isAbsolute(relToAssets)
    if (insideAssets) {
      alreadyInAssets += groupRefs.length
      continue
    }

    const baseName = sanitizeAssetFileName(src)
    let candidate = baseName
    let suffix = 1
    // Avoid clobbering an existing unrelated file or a name already planned in this run.
    while (
      usedNames.has(candidate.toLowerCase()) ||
      (await fs.exists(fs.join(assetsDir, candidate)))
    ) {
      candidate = addSuffix(baseName, suffix++)
      collisionsResolved++
    }
    usedNames.add(candidate.toLowerCase())

    const destPath = fs.join(assetsDir, candidate)
    plans.push({ absSource, destPath })
    newSrcBySrc.set(src, `${assetsDirName.replace(/\\/g, '/')}/${candidate}`)
  }

  if (plans.length > 0) {
    await fs.ensureDir(assetsDir)
    for (const plan of plans) {
      await fs.copy(plan.absSource, plan.destPath)
      copied.push(plan.destPath)
    }
  }

  const edits: Array<{ start: number; end: number; text: string }> = []
  for (const ref of refs) {
    const next = newSrcBySrc.get(ref.src)
    if (next) edits.push({ start: ref.srcStart, end: ref.srcEnd, text: next })
  }
  edits.sort((a, b) => b.start - a.start)
  let updated = markdown
  for (const edit of edits) {
    updated = updated.slice(0, edit.start) + edit.text + updated.slice(edit.end)
  }

  // Report image files in assets/ that are no longer referenced (not deleted).
  const unusedAssets: string[] = []
  try {
    if (await fs.exists(assetsDir)) {
      const referenced = new Set<string>()
      for (const ref of refs) {
        const mapped = newSrcBySrc.get(ref.src) ?? ref.src
        if (isRemoteOrDataSrc(mapped)) continue
        const base = markdownSrcToPath(mapped).replace(/\\/g, '/')
        const name = base.slice(base.lastIndexOf('/') + 1).toLowerCase()
        if (name) referenced.add(name)
      }
      const entries = await fs.readdir(assetsDir)
      for (const entry of entries) {
        if (isImageFileName(entry) && !referenced.has(entry.toLowerCase())) unusedAssets.push(entry)
      }
      unusedAssets.sort()
    }
  } catch {
    /* assets dir missing/unreadable: nothing to report */
  }

  return {
    markdown: updated,
    changed: updated !== markdown,
    copied,
    alreadyInAssets,
    remote,
    missing: [...missing],
    notImages: [...notImages],
    unusedAssets,
    assetsDir,
    collisionsResolved,
    edits: edits.length
  }
}
