import assert from 'node:assert/strict';
import { readFile,readdir } from 'node:fs/promises';
import { renderBlocks,renderTemplateFields,renderSections } from './render-cms.mjs';
const read = name=>readFile(new URL('../'+name,import.meta.url),'utf8');
const config = JSON.parse(await read('cms/config-base.json'));
function required(value) {
    if (!value || typeof value!=='object') return [];
    return [...(value.required===true?[value.name]:[]),...Object.values(value).flatMap(required)];
}
assert.deepEqual(required(config),['title']);
for (const file of (await readdir(new URL('../cms/templates/',import.meta.url))).filter(f=>f.endsWith('.editor.json'))) {
    assert.deepEqual(required(JSON.parse(await read('cms/templates/'+file))),[],file);
}
assert.equal(renderBlocks([{_block:'image',caption:'Old caption'}]),'');
assert.equal(renderBlocks([{_block:'gallery',images:[{caption:'Old caption'}]}]),'');
assert.equal(renderBlocks([{_block:'button',text:'Open link'}]),'');
assert.match(renderBlocks([{_block:'gallery',images:[{}, {image:'assets/images/example.png',alt:'Example',caption:'Visible caption'}]}]),/<figcaption>Visible caption<\/figcaption>/);
const original = '<details class="cr-mobile-detail"><summary>More images</summary><figure class="case-study-media"><img src="../%%CMS_field001%%" alt="%%CMS_field002%%"><figcaption>%%CMS_field003%%</figcaption></figure></details>';
const specs = {field001:'image',field002:'attribute',field003:'text'};
assert.equal(renderTemplateFields(original,{field003:'Old caption'},specs),'');
assert.match(renderTemplateFields(original,{field001:'assets/images/a.png',field002:'Description',field003:'Caption'},specs),/alt="Description"><figcaption>Caption/);
const deferred = '<figure class="case-study-media"><img src="data:image/gif;base64,placeholder" data-src="../%%CMS_field001%%" alt="%%CMS_field002%%"></figure>';
assert.equal(renderTemplateFields(deferred,{},specs),'');
assert.equal(renderTemplateFields('<div class="cr-system-pair">'+deferred+'</div>',{},specs),'');
const community=await read('projects/community-radio/index.html');
assert(!community.includes('type-scale-headings.webp'));
assert(!community.includes('See the remaining typography variables'));
assert(!community.includes('See the complete desktop type scale'));
assert(!community.includes('type-variables-source.png'));
const study=JSON.parse(await read('cms/case-studies/community-radio.json'));
assert(study.sections.every(section=>section._block==='section'));
assert.equal(study.sections.length,7);
for (const heading of ['Typography: balancing personality and readability','Color: making the brand part of the interaction','A homepage that invites exploration','Letting listeners preview music before buying']) assert(community.includes(heading));
console.log('PASS: optional image, gallery, link, cover and legacy fields; removed Community Radio media');

// Gallery rendering must use the same media class as an individually added image.
const gallery = renderBlocks([{_block:'gallery',images:[{image:'assets/images/one.png',alt:'One',caption:'First'},{image:'assets/images/two.png',alt:'Two',caption:'Second'}]}]);
assert.equal((gallery.match(/<figure class="case-study-media">/g)||[]).length,2);
assert.match(gallery,/alt="One"[\s\S]*?<figcaption>First<\/figcaption>[\s\S]*?alt="Two"[\s\S]*?<figcaption>Second<\/figcaption>/);
assert(!gallery.includes('class="0"') && !gallery.includes('class="1"'));
console.log('PASS: gallery figures retain shared sizing, captions and lightbox eligibility');

// CMS CTA buttons must use the same decorative arrow as existing prototype links.
const cta = renderBlocks([{_block:'button',text:'View interactive prototype',url:'https://example.com/prototype'}]);
assert.match(cta, /<a class="case-study-cta" href="https:\/\/example\.com\/prototype" target="_blank" rel="noopener">View interactive prototype<span class="material-symbols-outlined" aria-hidden="true">arrow_forward<\/span><\/a>/);
assert.equal((cta.match(/arrow_forward/g)||[]).length,1);
assert.equal(renderBlocks([{_block:'button',url:'https://example.com/prototype'}]),'');
console.log('PASS: shared CMS buttons render one accessible decorative arrow');
