import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderBlocks, renderSections } from './render-cms.mjs';

const config = JSON.parse(await readFile(new URL('../cms/config-base.json', import.meta.url), 'utf8'));
assert.ok(config.components.cms_content.blocks.some(b => b.name === 'card_grid' && b.component === 'cms_card_grid'));
const fields = config.components.cms_card_grid.fields;
assert.equal(fields.find(f => f.name === 'columns').default, '3');
assert.equal(fields.find(f => f.name === 'cards').list.collapsible.summary, '{title}');

const grid = {_block:'card_grid', columns:'4', cards:[
    {title:'Research & safety', icon:'shield', body:'<p>Test <strong>real</strong> needs.</p>'},
    {title:'Visual design', image:'assets/images/example.png', alt:'A sketch', icon:'palette', body:'<p>Example</p>', url:'https://example.com', linkText:'Read details'},
    {body:'<p>No heading or image.</p>', icon:'none'},
    {title:'<script>Not markup</script>'},
    {}
]};
const html = renderBlocks([grid]);
assert.match(html, /cms-card-grid--4/);
assert.equal((html.match(/role="listitem"/g) || []).length, 4);
assert.match(html, /Research &amp; safety/);
assert.match(html, /aria-hidden="true">shield/);
assert.match(html, /<strong>real<\/strong>/);
assert.match(html, /src="..\/assets\/images\/example.png" alt="A sketch"/);
assert.ok(!html.includes('>palette<'));
assert.match(html, /href="https:\/\/example.com">Read details/);
assert.ok(!html.includes('<script>'));
assert.match(html, /&lt;script&gt;Not markup/);
for (const columns of ['2','3','4']) assert.match(renderBlocks([{...grid,columns}]), new RegExp('cms-card-grid--' + columns));
assert.match(renderBlocks([{...grid, columns:'invalid'}]), /cms-card-grid--3/);
assert.equal(renderBlocks([{_block:'card_grid', cards:[]}]), '');
assert.throws(()=>renderBlocks([{...grid, cards:[{url:'javascript:alert(1)'}]}]));
assert.throws(()=>renderBlocks([{...grid, cards:[{image:'assets/images/../private.png'}]}]));
const section = {_block:'section', name:'Heading', body:'<p>Intro</p>', blocks:[grid,{_block:'paragraph',body:'<p>After</p>'}]};
const rendered = renderSections([section]);
assert.ok(rendered.indexOf('Intro') < rendered.indexOf('cms-card-grid') && rendered.indexOf('cms-card-grid') < rendered.indexOf('After'));
assert.ok(renderSections([{...section,blocks:[{_block:'paragraph',body:'<p>After</p>'},grid]}]).indexOf('After') < renderSections([{...section,blocks:[{_block:'paragraph',body:'<p>After</p>'},grid]}]).indexOf('cms-card-grid'));
assert.ok(!renderSections([{...section,blocks:[]}]).includes('cms-card-grid'));
const css = await readFile(new URL('../css/case-study.css', import.meta.url), 'utf8');
assert.match(css, /body\.dark-mode[^\n]*\.cms-feature-card/);
assert.match(css, /@container \(max-width: 480px\)/);
console.log('PASS: Card grid schema, editable ordering, safe rendering, images, icons, links, and responsive styles');

assert.equal(fields.find(f => f.name === 'numbered').default, false);
assert.ok(!html.includes('cms-feature-card-number'), 'Existing grids remain unnumbered');
const sequential = {...grid, numbered:true, cards:[grid.cards[0], {}, grid.cards[1], grid.cards[2]]};
const numbered = renderBlocks([sequential]);
assert.match(numbered, /cms-card-grid--numbered/);
const numbers = text => [...text.matchAll(/class="cms-feature-card-number">(\d+)<\/span>/g)].map(m=>m[1]);
assert.deepEqual(numbers(numbered), ['1', '2', '3']);
assert.match(numbered, /1<\/span>[\s\S]*?Research &amp; safety/);
const reordered = renderBlocks([{...sequential,cards:[grid.cards[1],grid.cards[0]]}]);
assert.deepEqual(numbers(reordered), ['1','2']);
assert.match(reordered, /1<\/span>[\s\S]*?Visual design/);
assert.equal(renderBlocks([{...sequential,cards:[{}]}]), '');
assert.ok(!renderBlocks([{...grid, numbered:false}]).includes('cms-feature-card-number'));
assert.match(css, /\.cms-feature-card-number\s*\{[\s\S]*?font-size: 28px;/);
console.log('PASS: optional MotiMuse-style card numbering, automatic order and empty card handling');
