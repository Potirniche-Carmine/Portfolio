import { mkdir, copyFile, cp, readFile, rm, unlink } from 'node:fs/promises';
import path from 'node:path';

const pages = ['index.html', '404.html', 'robots.txt', 'sitemap.xml', '_headers', '_redirects'];

await mkdir('dist', { recursive: true });
for (const page of ['umbratic.html', 'updrafted.html', 'infernal.html', 'resume.html']) {
  await unlink(`dist/${page}`).catch(error => { if (error.code !== 'ENOENT') throw error; });
}
for (const page of pages) await copyFile(page, `dist/${page}`);

// Copy only public assets actually referenced by the site (excludes unused images and vendor scripts).
await rm('dist/assets', { recursive: true, force: true });
await mkdir('dist/assets/images', { recursive: true });

for (const file of ['apple-touch-icon.png', 'favicon-32.png', 'favicon.svg', 'mark.svg', 'site.css', 'site.js']) {
  await copyFile(`assets/${file}`, `dist/assets/${file}`);
}
await cp('assets/fonts', 'dist/assets/fonts', { recursive: true });
await cp('assets/film', 'dist/assets/film', { recursive: true });

const sources = await Promise.all([
  readFile('index.html', 'utf8'),
  readFile('404.html', 'utf8'),
  readFile('assets/site.css', 'utf8'),
]);
const referencedImages = new Set();
for (const text of sources) {
  for (const match of text.matchAll(/assets\/images\/([A-Za-z0-9._-]+)/g)) {
    referencedImages.add(match[1]);
  }
}
for (const img of referencedImages) {
  await copyFile(path.join('assets/images', img), path.join('dist/assets/images', img));
}

await mkdir('dist/resume', { recursive: true });
for (const file of ['Carmine-Potirniche-Resume.tex', 'content.json', 'template.tex', 'sources.md']) {
  await unlink(`dist/resume/${file}`).catch(error => { if (error.code !== 'ENOENT') throw error; });
}
await copyFile('resume/Carmine-Potirniche-Resume.pdf', 'dist/resume/Carmine-Potirniche-Resume.pdf');

console.log(`Static site built in dist/ (${referencedImages.size} referenced images copied). No runtime dependencies.`);
