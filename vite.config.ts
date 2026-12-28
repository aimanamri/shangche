import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

const root = import.meta.dirname;
const { version, homepage } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as { version: string; homepage: string };

/** Only files from this site can run. YouTube can open in a frame, and only after a tap. */
const CSP = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "font-src 'self'", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'",
  "img-src 'self' data: blob:", "media-src 'self' blob:", 'frame-src https://www.youtube-nocookie.com', "base-uri 'self'", "form-action 'none'",
].join('; ');

const filesOf = (dir: string): string[] => readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name));

/** Adds the site address and the security rules to the pages, and writes the offline worker. */
function site(): Plugin {
  let out = '', build = false;
  return {
    name: 'shangche-site',
    configResolved(config) { out = config.build.outDir; build = config.command === 'build'; },
    transformIndexHtml(html) {
      const text = html.replaceAll('%SITE%', homepage);
      // The development server needs inline code, so the rules are only in the build.
      return build ? text.replace('<meta charset="utf-8">', `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${CSP}">`) : text;
    },
    closeBundle() {
      if (!build) return;
      const dist = join(root, out);
      for (const name of ['sitemap.xml', 'robots.txt', 'llms.txt']) writeFileSync(join(dist, name), readFileSync(join(dist, name), 'utf8').replaceAll('%SITE%', homepage));
      // The app downloads the audio packs by itself. Search engines and social sites use the others, but the app does not.
      const skip = /\.bin$|^(sw\.js|sitemap\.xml|robots\.txt|llms\.txt|icons\/og\.png)$|^licences\//;
      const list = filesOf(dist).map((f) => [relative(dist, f), f] as const).filter(([name]) => !skip.test(name)).sort(([a], [b]) => (a < b ? -1 : 1));
      const files = Object.fromEntries(list.map(([name, f]) => [name, createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 16)]));
      writeFileSync(join(dist, 'sw.js'), readFileSync(join(root, 'src/sw.js'), 'utf8').replace('self.__FILES__', JSON.stringify(files)));
    },
  };
}

export default defineConfig({
  base: './',
  define: { __VERSION__: JSON.stringify(version), __SITE__: JSON.stringify(homepage) },
  plugins: [site()],
  build: {
    target: ['es2022', 'safari16.4'],
    modulePreload: { polyfill: false },
    assetsInlineLimit: 0,
    rollupOptions: { input: { main: join(root, 'index.html'), disclaimer: join(root, 'disclaimer.html') } },
  },
});
