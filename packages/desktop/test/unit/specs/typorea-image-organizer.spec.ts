import { describe, expect, it } from 'vitest'
import {
  findImageReferences,
  organizeDocumentImages,
  sanitizeAssetFileName,
  sanitizeAssetsDirName,
  type OrganizerFs
} from '@/util/imageOrganizer'

const normalize = (p: string): string => {
  const parts: string[] = []
  for (const seg of p.replace(/\\/g, '/').split('/')) {
    if (!seg || seg === '.') continue
    if (seg === '..') parts.pop()
    else parts.push(seg)
  }
  return '/' + parts.join('/')
}

const createMemoryFs = (initialFiles: string[] = [], directories: string[] = []) => {
  const files = new Set<string>(initialFiles.map(normalize))
  const dirs = new Set<string>(directories.map(normalize))
  const copies: Array<{ src: string; dest: string }> = []

  const fs: OrganizerFs = {
    sep: '/',
    isAbsolute: (p) => p.startsWith('/'),
    dirname: (p) => {
      const n = normalize(p)
      const i = n.lastIndexOf('/')
      return i <= 0 ? '/' : n.slice(0, i)
    },
    join: (...parts) => normalize(parts.join('/')),
    basename: (p) => normalize(p).split('/').pop() ?? '',
    extname: (p) => {
      const base = normalize(p).split('/').pop() ?? ''
      const dot = base.lastIndexOf('.')
      return dot <= 0 ? '' : base.slice(dot)
    },
    normalize,
    relative: (from, to) => {
      const a = normalize(from).split('/').filter(Boolean)
      const b = normalize(to).split('/').filter(Boolean)
      let i = 0
      while (i < a.length && i < b.length && a[i] === b[i]) i++
      const up = new Array(a.length - i).fill('..')
      return [...up, ...b.slice(i)].join('/')
    },
    exists: async (p) => files.has(normalize(p)) || dirs.has(normalize(p)),
    ensureDir: async (p) => {
      dirs.add(normalize(p))
    },
    copy: async (src, dest) => {
      const s = normalize(src)
      const d = normalize(dest)
      if (!files.has(s)) throw new Error(`copy: missing source ${s}`)
      const dir = d.slice(0, d.lastIndexOf('/'))
      dirs.add(dir || '/')
      files.add(d)
      copies.push({ src: s, dest: d })
    },
    readdir: async (p) => {
      const dir = normalize(p)
      const prefix = dir === '/' ? '/' : dir + '/'
      return [...files]
        .filter((f) => f.startsWith(prefix) && !f.slice(prefix.length).includes('/'))
        .map((f) => f.slice(prefix.length))
    },
    isImage: async (p) => /\.(png|jpe?g|gif|webp|svg|bmp|ico|tiff?|avif)$/i.test(p)
  }
  return { fs, files, dirs, copies }
}

describe('Typorea image organizer', () => {
  describe('findImageReferences', () => {
    it('finds inline images with title, angle brackets and alt text', () => {
      const md = [
        '![local](images/a.png "Title")',
        '![space](<images/b b.png>)',
        '![abs](/pics/c.png)'
      ].join('\n\n')
      const refs = findImageReferences(md)
      expect(refs).toHaveLength(3)
      expect(refs[0]).toMatchObject({ alt: 'local', src: 'images/a.png', title: 'Title' })
      expect(refs[1]).toMatchObject({ alt: 'space', src: 'images/b b.png', angleBracketed: true })
      expect(refs[2]).toMatchObject({ alt: 'abs', src: '/pics/c.png' })
      expect(md.slice(refs[0].srcStart, refs[0].srcEnd)).toBe('images/a.png')
      expect(md.slice(refs[1].srcStart, refs[1].srcEnd)).toBe('<images/b b.png>')
    })

    it('ignores images inside fenced code blocks and inline code', () => {
      const md = [
        '```md',
        '![inside fence](images/fence.png)',
        '```',
        'Inline `![inside code](images/code.png)` is ignored.',
        '![real](images/real.png)'
      ].join('\n')
      const refs = findImageReferences(md)
      expect(refs).toHaveLength(1)
      expect(refs[0].src).toBe('images/real.png')
    })
  })

  describe('file name helpers', () => {
    it('sanitizes spaces and path-hostile chars', () => {
      expect(sanitizeAssetFileName('C:\\pics\\a b:c.png')).toBe('a-b-c.png')
      expect(sanitizeAssetFileName('images/截图 01.JPG')).toBe('截图-01.jpg')
      expect(sanitizeAssetFileName('images/___.png')).toBe('___.png')
      expect(sanitizeAssetFileName('')).toBe('image')
    })

    it('normalizes the assets directory name', () => {
      expect(sanitizeAssetsDirName('')).toBe('assets')
      expect(sanitizeAssetsDirName('  ./my images/ ')).toBe('my-images')
      expect(sanitizeAssetsDirName('../..')).toBe('assets')
    })
  })

  describe('organizeDocumentImages', () => {
    it('copies local images into assets and rewrites links, skipping remote/missing/code', async () => {
      const { fs, files, copies } = createMemoryFs(
        [
          '/docs/images/a.png',
          '/docs/images/b.png',
          '/docs/images/x.png',
          '/docs/other/x.png',
          '/pics/c.png',
          '/docs/assets/already.png',
          '/docs/assets/unused.png'
        ]
      )

      const markdown = [
        '![local](images/a.png "Title")',
        '![space](<images/b.png>)',
        '![abs](/pics/c.png)',
        '![remote](https://example.com/remote.png)',
        '![missing](images/missing.png)',
        '![already](assets/already.png)',
        '![dup1](images/x.png)',
        '![dup2](other/x.png)',
        '`![inline](images/a.png)`',
        '```md',
        '![fence](images/a.png)',
        '```'
      ].join('\n\n')

      const result = await organizeDocumentImages({
        markdown,
        documentPath: '/docs/note.md',
        assetsDirName: 'assets',
        fs
      })

      expect(result.changed).toBe(true)
      // copied: a, b, c, x, x-1
      expect(result.copied).toHaveLength(5)
      expect(copies.map((c) => c.dest)).toEqual(
        expect.arrayContaining([
          '/docs/assets/a.png',
          '/docs/assets/b.png',
          '/docs/assets/c.png',
          '/docs/assets/x.png',
          '/docs/assets/x-1.png'
        ])
      )
      expect(result.remote).toBe(1)
      expect(result.missing).toEqual(['images/missing.png'])
      expect(result.alreadyInAssets).toBe(1)
      expect(result.collisionsResolved).toBe(1)
      expect(result.edits).toBe(5)

      // rewritten refs
      expect(result.markdown).toContain('![local](assets/a.png "Title")')
      expect(result.markdown).toContain('![space](assets/b.png)')
      expect(result.markdown).toContain('![abs](assets/c.png)')
      expect(result.markdown).toContain('![dup1](assets/x.png)')
      expect(result.markdown).toContain('![dup2](assets/x-1.png)')
      // untouched
      expect(result.markdown).toContain('![remote](https://example.com/remote.png)')
      expect(result.markdown).toContain('![missing](images/missing.png)')
      expect(result.markdown).toContain('![already](assets/already.png)')
      expect(result.markdown).toContain('`![inline](images/a.png)`')
      expect(result.markdown).toContain('![fence](images/a.png)')

      // unreferenced asset reported but never deleted
      expect(result.unusedAssets).toEqual(['unused.png'])
      expect(files.has('/docs/assets/unused.png')).toBe(true)
    })

    it('does not rewrite anything when there are no local images', async () => {
      const { fs } = createMemoryFs([])
      const markdown = '![remote](https://example.com/a.png)\n\n`![code](images/x.png)`'
      const result = await organizeDocumentImages({
        markdown,
        documentPath: '/docs/note.md',
        assetsDirName: 'assets',
        fs
      })
      expect(result.changed).toBe(false)
      expect(result.markdown).toBe(markdown)
      expect(result.copied).toHaveLength(0)
    })

    it('treats file:// URLs as local images', async () => {
      const { fs } = createMemoryFs(['/pics/c.png'])
      const markdown = '![abs](file:///pics/c.png)'
      const result = await organizeDocumentImages({
        markdown,
        documentPath: '/docs/note.md',
        assetsDirName: 'assets',
        fs
      })
      expect(result.copied).toEqual(['/docs/assets/c.png'])
      expect(result.markdown).toBe('![abs](assets/c.png)')
    })
  })
})
