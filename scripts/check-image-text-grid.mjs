import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderBlocks, renderSections } from './render-cms.mjs';
const {components} = JSON.parse(await readFile(new URL('../cms/config-base.json',import.meta.url),'utf8'));
for (const component of ['cms_content','cms_subsection_content']) {
    assert(components[component].blocks.some(b=>b.name==='image_text_grid'&&b.component==='cms_image_text_grid'));
}
const fields=components.cms_image_text_grid.fields;
assert.equal(fields.find(f=>f.name==='columns').default,'3');
assert.equal(fields.find(f=>f.name==='imageFit').default,'uniform');
assert.equal(fields.find(f=>f.name==='items').list.collapsible.summary,'{title}');
assert(fields.every(f=>!f.required));
assert(fields.find(f=>f.name==='items').fields.every(f=>!f.required));
const items=[
    {image:'assets/images/example-one.png',alt:'A & B',title:'Geometry',body:'<p>Angular <strong>forms</strong>.</p>'},
    {image:'assets/images/example-two.png',alt:'Controls',title:'Analog',body:'<p>Functional controls.</p>'},
    {title:'Adventure',body:'<p>Outdoors.</p>'},
    {body:'<p><br></p>'},
    {}
];
const block={_block:'image_text_grid',title:'Visual inspiration',columns:'3',items};
const html=renderBlocks([block]);
assert.match(html,/<h3 class="cms-image-text-grid-title">Visual inspiration<\/h3>/);
assert.match(html,/cms-image-text-grid--3 cms-image-text-grid--uniform/);
assert.equal((html.match(/role="listitem"/g)||[]).length,3);
assert.equal((html.match(/<figure class="cms-image-text-media">/g)||[]).length,2);
assert(!html.includes('class="case-study-media"'), 'Static grid images must not match the shared lightbox selector');
assert.match(renderBlocks([{_block:'image', image:items[0].image}]), /<figure class="case-study-media">/);
assert.match(html,/alt="A &amp; B"/);
assert.match(html,/<h4 class="cms-image-text-item-title">Geometry<\/h4>/);
assert.match(html,/<strong>forms<\/strong>/);
assert.match(html,/Adventure/);
assert(!html.includes('<p><br></p>'));
for(const columns of ['2','3','4']) assert.match(renderBlocks([{...block,columns,imageFit:'natural'}]),new RegExp('cms-image-text-grid--'+columns+' cms-image-text-grid--natural'));
assert.equal(renderBlocks([{...block,items:[]}]),'');
assert.equal(renderBlocks([{...block,items:[{}]}]),'');
assert.throws(()=>renderBlocks([{...block,items:[{image:'assets/images/../private.png'}]}]));
assert.match(renderBlocks([{...block,items:[{title:'<test>'}]}]),/&lt;test&gt;/);
const nested={_block:'subsection',name:'Parent',blocks:[block]};
assert.match(renderBlocks([nested]),/<h4 class="cms-image-text-grid-title">Visual inspiration<\/h4>/);
assert.match(renderBlocks([nested]),/<h5 class="cms-image-text-item-title">Geometry<\/h5>/);
const ordered=renderBlocks([{...block,items:[items[2],items[0]]}]);
assert(ordered.indexOf('Adventure')<ordered.indexOf('Geometry'));
assert(!ordered.includes('Analog'));
assert.match(renderSections([{_block:'section',blocks:[block,{_block:'paragraph',body:'<p>Next</p>'}]}]),/cms-image-text-grid-wrap[\s\S]*<p>Next<\/p>/);
const css=await readFile(new URL('../css/case-study.css',import.meta.url),'utf8');
assert.match(css,/aspect-ratio: 4 \/ 3; object-fit: cover/);
assert.match(css,/@container \(max-width: 480px\) \{ \.cms-image-text-grid \{ grid-template-columns: minmax\(0, 1fr\)/);
console.log('PASS: Image + text grid schema, optional fields, image paths, content ordering, nested headings, and responsive styles');
