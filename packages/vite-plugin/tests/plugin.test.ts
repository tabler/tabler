import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { build, type InlineConfig, type Rollup } from 'vite'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import tabler, { type TablerPluginOptions } from '../src/index.js'

const CSS = ['.btn{color:red}', '.btn-primary{color:blue}', '.card{margin:0}', '.modal{display:none}', '.modal.show{display:block}', '.modal-backdrop{position:fixed}', '.tooltip-inner{padding:4px}', '[data-bs-theme=dark] .btn{color:white}'].join('\n')

const MANIFEST = {
  version: 1,
  states: ['show'],
  skip: ['tabler-vendors'],
  components: {
    modal: { triggers: ['modal'], classes: ['modal', 'modal-backdrop'] },
    tooltip: { triggers: ['tooltip'], classes: ['tooltip-inner'] },
  },
}

let root: string

function write(file: string, content: string): void {
  const path = join(root, file)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
}

/** Builds the project in `root` in memory and returns the CSS it emits. */
async function buildCss(options?: TablerPluginOptions, config: InlineConfig = {}): Promise<string> {
  const result = (await build({
    root,
    configFile: false,
    logLevel: 'silent',
    ...config,
    plugins: [tabler(options)],
    build: { write: false, cssMinify: false },
  })) as Rollup.RollupOutput
  return result.output
    .filter((chunk): chunk is Rollup.OutputAsset => chunk.type === 'asset' && chunk.fileName.endsWith('.css'))
    .map((asset) => String(asset.source))
    .join('\n')
}

beforeEach(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'tabler-vite-')))
  write('package.json', '{ "name": "app", "type": "module" }')
  write('node_modules/@tabler/core/package.json', '{ "name": "@tabler/core", "version": "0.0.0" }')
  write('node_modules/@tabler/core/dist/css/tabler.min.css', CSS)
  write('node_modules/@tabler/core/dist/css/tabler-vendors.min.css', '.ts-control{color:red}')
  write('node_modules/@tabler/core/dist/purge-manifest.json', JSON.stringify(MANIFEST))
  write('index.html', '<!doctype html><html><body><div id="app"></div><script type="module" src="/src/main.js"></script></body></html>')
  write('src/main.js', `import '@tabler/core/dist/css/tabler.min.css'\nimport './app.css'\ndocument.body.innerHTML = '<a class="btn">Save</a>'\n`)
  write('src/app.css', '.app-unused{color:green}')
})
afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('tabler()', () => {
  it('keeps the rules of the classes in the sources and removes the rest', async () => {
    const css = await buildCss()
    expect(css).toContain('.btn{')
    expect(css).toContain('[data-bs-theme=dark] .btn')
    expect(css).not.toContain('.btn-primary')
    expect(css).not.toContain('.card')
    expect(css).not.toContain('.modal')
    expect(css).not.toContain('.tooltip-inner')
  })

  it('leaves the stylesheets of the project alone', async () => {
    expect(await buildCss()).toContain('.app-unused')
  })

  it('keeps the runtime classes of a component the sources use', async () => {
    write('src/page.html', '<button data-bs-toggle="modal" data-bs-target="#m">Open</button>')
    const css = await buildCss()
    expect(css).toContain('.modal.show')
    expect(css).toContain('.modal-backdrop')
    expect(css).not.toContain('.tooltip-inner')
  })

  it('keeps what the safelist names', async () => {
    const css = await buildCss({ safelist: ['card', /^btn-/] })
    expect(css).toContain('.card{')
    expect(css).toContain('.btn-primary')
  })

  it('keeps every match of a safelist pattern with the `g` or `y` flag', async () => {
    for (const pattern of [/btn-primary|card|tooltip-inner/g, /btn-primary|card|tooltip-inner/y]) {
      const css = await buildCss({ safelist: [pattern] })
      expect(css).toContain('.btn-primary')
      expect(css).toContain('.card{')
      expect(css).toContain('.tooltip-inner')
    }
  })

  it('turns on a component named in `components`', async () => {
    expect(await buildCss({ components: ['tooltip'] })).toContain('.tooltip-inner')
  })

  it('reads the files of `content` instead of the default ones', async () => {
    write('views/page.php', '<div class="card"></div>')
    const css = await buildCss({ content: ['views/**/*.php'] })
    expect(css).toContain('.card{')
    expect(css).not.toContain('.btn{')
  })

  it('does not touch a stylesheet the manifest skips', async () => {
    write('src/main.js', `import '@tabler/core/dist/css/tabler-vendors.min.css'\n`)
    expect(await buildCss()).toContain('.ts-control')
  })

  it('builds a project that imports the stylesheet as text or as a URL', async () => {
    write('src/main.js', `import text from '@tabler/core/dist/css/tabler.min.css?raw'\nimport url from '@tabler/core/dist/css/tabler.min.css?url'\ndocument.title = text + url + '<a class="btn">'\n`)
    const css = await buildCss(undefined, { build: { write: false, cssMinify: false, assetsInlineLimit: 0 } })
    expect(css).toContain('.btn{')
    expect(css).not.toContain('.card{')
  })

  describe('with Tabler imported from a stylesheet', () => {
    beforeEach(() => {
      write('src/main.js', `import './app.css'\ndocument.body.innerHTML = '<a class="btn">Save</a>'\n`)
      write('src/app.css', `@import '@tabler/core/dist/css/tabler.min.css';\n.app-unused{color:green}`)
    })

    const expectPurged = (css: string) => {
      expect(css).toContain('.btn{')
      expect(css).toContain('.app-unused{')
      expect(css).not.toContain('.card{')
    }

    it('removes the unused rules of Tabler and none of the project', async () => {
      expectPurged(await buildCss())
    })

    it('follows an import inside an import, with a layer', async () => {
      write('src/vendor.css', `@import '@tabler/core/dist/css/tabler.min.css' layer(tabler);`)
      write('src/app.css', `@import './vendor.css';\n.app-unused{color:green}`)
      const css = await buildCss()
      expectPurged(css)
      expect(css).toContain('@layer tabler')
    })

    it('leaves a skipped bundle alone', async () => {
      write('src/app.css', `@import '@tabler/core/dist/css/tabler-vendors.min.css';`)
      expect(await buildCss()).toContain('.ts-control')
    })

    const addColor = { postcssPlugin: 'add-color', Declaration: { color: (decl: { value: string }) => void (decl.value === 'green' && (decl.value = 'teal')) } }

    it('keeps the PostCSS plugins of the Vite config', async () => {
      const css = await buildCss(undefined, { css: { postcss: { plugins: [addColor] } } })
      expectPurged(css)
      expect(css).toContain('teal')
    })

    it('keeps the PostCSS config file of the project', async () => {
      write('postcss.config.js', `export default { plugins: [{ postcssPlugin: 'x', Declaration(decl) { if (decl.value === 'green') decl.value = 'teal' } }] }`)
      const css = await buildCss()
      expectPurged(css)
      expect(css).toContain('teal')
    })

    it('reports a broken PostCSS config file', async () => {
      write('postcss.config.js', `throw new Error('broken config')`)
      await expect(buildCss()).rejects.toThrow('broken config')
    })
  })

  it('leaves the CSS as it is when the core has no manifest', async () => {
    rmSync(join(root, 'node_modules/@tabler/core/dist/purge-manifest.json'))
    expect(await buildCss()).toContain('.card{')
  })

  it('leaves the CSS as it is when the manifest is cut off or is not a manifest', async () => {
    for (const content of ['{"version":1,"states":[', 'null']) {
      write('node_modules/@tabler/core/dist/purge-manifest.json', content)
      expect(await buildCss()).toContain('.card{')
    }
  })

  it('leaves the CSS as it is when no source file matches', async () => {
    expect(await buildCss({ content: ['nothing/**/*.html'] })).toContain('.card{')
  })
})
