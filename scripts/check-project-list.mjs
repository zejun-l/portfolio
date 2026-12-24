import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { newestProjectsFirst } from './project-order.mjs';

const root = new URL('../', import.meta.url);
const read = name => readFile(new URL(name, root), 'utf8');
const sample = [
    { title: 'Old', date: 'Mar 2025' },
    { title: 'New', date: 'Dec 2026' },
    { title: 'Undated', date: '' },
    { title: 'Same month', date: '2026-12' },
    { title: 'Earlier', date: 'Oct 2026' }
];
assert.deepEqual(newestProjectsFirst(sample).map(p => p.title),
    ['New', 'Same month', 'Earlier', 'Old', 'Undated']);

const script = await read('js/data.js');
const prefix = 'window.PORTFOLIO_DATA = ';
const projects = JSON.parse(script.slice(script.indexOf(prefix) + prefix.length).trim().replace(/;$/, '')).projects;
assert.deepEqual(projects, newestProjectsFirst(projects), 'Projects must be newest first');
const files = await readdir(new URL('cms/new-case-studies/', root)).catch(error => {
    if (error.code === 'ENOENT') return [];
    throw error;
});
for (const file of files.filter(name => name.endsWith('.json'))) {
    const entry = JSON.parse(await read('cms/new-case-studies/' + file));
    const route = 'projects/' + file.slice(0, -5) + '/';
    const card = projects.find(project => project.url === route);
    assert.equal(card?.title, entry.title, 'CMS entry must appear as a project: ' + file);
    assert.equal(card.description, entry.description??'', 'Card description must stay editable: ' + file);
    const html = await read(route + 'index.html');
    const hero = html.match(/<header class="case-study-hero">([\s\S]*?)<\/header>/)?.[1];
    assert.ok(hero, 'Case study header missing: ' + file);
    assert.ok(!hero.includes('case-study-deck'), 'Card description must not appear in the case study header: ' + file);
}
const version = createHash('sha256').update(script).digest('hex').slice(0, 16);
for (const route of ['', 'projects/', 'about/', 'resume/', ...projects.map(p => p.url)]) {
    const html = await read(route + 'index.html');
    assert.ok(html.includes('js/data.js?v=' + version + '"'), 'Outdated data URL: ' + route);
}
console.log('PASS: CMS project cards, newest-first ordering and cache versions on all routes');
