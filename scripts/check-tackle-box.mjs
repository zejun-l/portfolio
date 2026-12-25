import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const box = JSON.parse(await read('cms/tackle-box.json'));
const config = JSON.parse(await read('cms/config-base.json'));
assert.ok(config.content.some(entry => entry.name === 'tackle-box' && entry.path === 'cms/tackle-box.json'));
const script = await read('js/data.js');
const data = JSON.parse(script.slice(script.indexOf('window.PORTFOLIO_DATA = ') + 'window.PORTFOLIO_DATA = '.length).trim().replace(/;$/, ''));
assert.deepEqual(data.tackleBox, box);
const index = data.navigationItems.findIndex(item => item.id === 'tackle-box');
assert.equal(data.navigationItems[index - 1]?.id, 'projects');
assert.ok(data.searchPages.some(page => page.pageId === 'tackle-box'));
const html = await read('tackle-box/index.html');
assert.ok(html.includes('<base href="../">') && html.includes('id="page-tackle-box"'));
for (const item of box.items ?? []) {
    const path = String(item.image ?? '').trim().replace(/^\/+/, '');
    if (path) assert.ok((await stat(new URL(path, root))).isFile(), 'Missing Tackle Box image: ' + path);
}
console.log('PASS: Tackle Box CMS data, sidebar order, search and direct page route');
