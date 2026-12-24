import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderSections } from './render-cms.mjs';
const {components} = JSON.parse(await readFile(new URL('../cms/config-base.json', import.meta.url), 'utf8'));
assert(components.cms_content.blocks.some(b => b.name === 'subsection'));
assert(!components.cms_subsection_content.blocks.some(b => b.name === 'subsection'));
const html = renderSections([{_block:'section',name:'Discovery',body:'<p>Introduction</p><p><br></p>',blocks:[
    {_block:'subsection',name:'Competitive analysis',body:'<p>Findings</p>',blocks:[
        {_block:'image',image:'assets/images/example.png',alt:'Example',caption:'Caption'},
        {_block:'paragraph',body:'<p>Takeaways</p><p></p>'},
        {_block:'card_grid',numbered:true,cards:[{title:'Finding',body:'<p>Details</p>'}]}
    ]}
]}]);
assert.equal((html.match(/<h2>/g)||[]).length,1);
assert.match(html, /<h2>Discovery<\/h2><p>Introduction<\/p><section class="cms-subsection"><h3>Competitive analysis<\/h3><p>Findings<\/p><figure/);
assert.match(html, /<figcaption>Caption<\/figcaption><\/figure><p>Takeaways<\/p><div class="cms-card-grid-wrap">/);
assert.match(html, /cms-feature-card-number">1<\/span>/);
assert(!html.includes('<p></p>'));
console.log('PASS: nested subsection and content block flow');

// The larger subsection gap must explicitly skip headings paired with a label.
const css = await readFile(new URL('../css/case-study.css', import.meta.url), 'utf8');
assert.ok(css.includes(':is(h2,h3,.cms-subsection):not(:first-child):not(:where(:is(.case-study-kicker,.cms-section-label) + :is(h2,h3)))'));
assert.ok(css.includes(':is(.case-study-section,.cms-subsection) > :is(.case-study-kicker,.cms-section-label) + :is(h2,h3) { margin-block-start: 0; }'));
console.log('PASS: shared label and heading spacing rules');

assert.match(css, /padding-inline-start: 1\.25em;\s*list-style-position: outside;/);
console.log("PASS: shared rich-text lists reserve marker space inside the reading column");
