import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { renderBlocks, renderSections } from './render-cms.mjs';

const block = {_block:'quote',body:'<p>A <strong>formatted</strong> quotation.</p><p>Second paragraph.</p>'};
const html = renderBlocks([block]);
assert.equal(html, '<blockquote class="cms-quote"><p>A <strong>formatted</strong> quotation.</p><p>Second paragraph.</p></blockquote>');
assert.ok(renderSections([{_block:'section', name:'Question', blocks:[block]}]).includes(html));
const legacy = renderBlocks([{...block, variant:'field017', body:'<p>Legacy quotation.</p>'}],
    {field017:{prefix:'',html:'<blockquote class="cr-question">%%VALUE%%</blockquote>'}});
assert.equal(legacy,'<blockquote class="cr-question">Legacy quotation.</blockquote>');

const css = await readFile(new URL('../css/case-study.css',import.meta.url),'utf8');
assert.match(css, /:is\(\.cms-quote, \.cr-question\)\s*\{[\s\S]*?font-size: 23px;/);
assert.match(css, /body\.dark-mode \.case-study-content :is\(\.cms-quote, \.cr-question\) \{[\s\S]*?background: var\(--drive-blue-dark-container\)/);
assert.match(css, /@media \(max-width: 700px\) \{\s*\.case-study-content :is\(\.cms-quote, \.cr-question\) \{ font-size: 20px;/);
assert.match(css, /:is\(\.cms-quote, \.cr-question\) p \{[\s\S]*?font-size: inherit;/);
console.log('PASS: shared quote styles, legacy formatting, rich text and responsive themes');
