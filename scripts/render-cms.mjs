// Shared rendering for editable case study sections. Existing layout variants
// retain the authored HTML and CSS; newly added components use standard styles.
export const escapeText = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const escapeAttr = value => escapeText(value).replace(/"/g, '&quot;');
const inner = value => String(value ?? '').replace(/^<p(?:\s[^>]*)?>/i,'').replace(/<\/p>\s*$/i,'').replace(/<\/p>\s*<p(?:\s[^>]*)?>/gi,'<br><br>');
const rich = value => String(value ?? '').replace(/<img\b[^>]*>/gi, tag => {
    const updated = tag.replace(/(\bsrc=["'])(\/?assets\/images\/[^"']+)(["'])/i, (_, before, path, after) => before + '../' + imagePath(path) + after);
    return /\bclass=/.test(updated) ? updated : updated.replace(/^<img/i,'<img class="cms-inline-image"');
});
// Ignore empty editor paragraphs, which otherwise create phantom spacing.
const flowRich = value => rich(value).replace(/<p>\s*(?:(?:<br\s*\/?>|&nbsp;)\s*)*<\/p>/gi, '');
function imagePath(value) {
    const path=String(value??'').trim().replace(/^\/+/, '');
    if(!path)return '';
    if(!path.startsWith('assets/images/') || /(?:^|\/)\.\.(?:\/|$)/.test(path)) throw new Error('Choose a valid portfolio image: '+path);
    return escapeAttr(path);
}
function link(value) {
    const raw=String(value??'').trim();
    if(!/^https?:\/\//i.test(raw) && !/^\//.test(raw) && !/^#/.test(raw)) throw new Error('Button requires an HTTPS, HTTP, or site link.');
    if(raw.startsWith('//')) throw new Error('Use a complete link.');
    return escapeAttr(raw);
}
function imageHTML(block, mediaClass = 'case-study-media') {
    if (!block?.image?.trim()) return '';
    return '<figure class="'+mediaClass+'"><img src="../'+imagePath(block.image)+'" alt="'+escapeAttr(block.alt)+'" loading="lazy" decoding="async">'+(block.caption?'<figcaption>'+escapeText(block.caption)+'</figcaption>':'')+'</figure>';
}
// A single movable block keeps an optional heading, formatted text and image together.
function textImageHTML(block, depth) {
    const heading = String(block.name ?? '').trim();
    const body = flowRich(block.body).trim();
    const media = imageHTML(block);
    if (!heading && !body) return media;
    const tag = depth > 0 ? 'h4' : 'h3';
    const title = heading ? '<'+tag+'>'+escapeText(heading)+'</'+tag+'>' : '';
    if (!media) return title+body;
    const position = block.position === 'left' ? 'left' : 'right';
    const size = ['compact','balanced','wide'].includes(block.size) ? block.size : 'balanced';
    return '<div class="cms-text-image cms-text-image--'+position+' cms-text-image--'+size+'">'+
        '<div class="cms-text-image-copy">'+title+body+'</div>'+media+'</div>';
}
// Gallery-sized paired images with optional labels and captions.
function comparisonHTML(block) {
    const panels = [block.left, block.right].map(panel => ({
        label: String(panel?.label ?? '').trim(),
        image: String(panel?.image ?? '').trim(),
        alt: panel?.alt,
        caption: String(panel?.caption ?? '').trim(),
        title: String(panel?.title ?? '').trim(),
        body: flowRich(panel?.body).trim()
    }));
    const populated = panel => panel.label || panel.image || panel.title || panel.body;
    // An unfinished empty panel should not create a blank grid column.
    const visible = panels.filter(populated);
    if (!visible.length) return '';
    // Shared rows align both panels' labels, images and text even when one
    // screenshot is taller. Missing optional fields leave only their own slot.
    const rows = ['label','image','title','body'].filter(key => visible.some(panel => panel[key]));
    const titleTag = block.title ? 'h4' : 'h3';
    const renderRow = (panel, key) => {
        if (!panel[key]) return '<div class="cms-comparison-empty" aria-hidden="true"></div>';
        if (key === 'label') return '<p class="cms-comparison-label">'+escapeText(panel.label)+'</p>';
        if (key === 'image') return imageHTML(panel);
        if (key === 'title') return '<'+titleTag+' class="cms-comparison-panel-title">'+escapeText(panel.title)+'</'+titleTag+'>';
        return '<div class="cms-comparison-text">'+panel.body+'</div>';
    };
    return '<div class="cms-comparison">'+
        (block.title ? '<h3 class="cms-comparison-title">'+escapeText(block.title)+'</h3>' : '')+
        '<div class="cms-comparison-grid'+(visible.length === 1 ? ' cms-comparison-grid--single' : '')+'" style="--cms-comparison-rows:'+rows.length+'">'+
        visible.map(panel => '<div class="cms-comparison-panel">'+rows.map(key => renderRow(panel,key)).join('')+'</div>').join('')+
        '</div>'+(block.caption ? '<p class="cms-comparison-caption">'+escapeText(block.caption)+'</p>' : '')+'</div>';
}
// A flat editorial grid: full-width images above independent headings and copy.
function imageTextGridHTML(block, depth) {
    const items = block.items ?? [];
    if (!Array.isArray(items)) throw new Error('Image + text grid items must be a list.');
    const columns = ['2','3','4'].includes(String(block.columns)) ? String(block.columns) : '3';
    const fit = block.imageFit === 'natural' ? 'natural' : 'uniform';
    const heading = String(block.title ?? '').trim();
    const gridTag = depth > 0 ? 'h4' : 'h3';
    const itemTag = heading ? (depth > 0 ? 'h5' : 'h4') : gridTag;
    const cards = items.map(item => ({
        // Use a static figure; the shared lightbox targets .case-study-media only.
        media: imageHTML(item, 'cms-image-text-media'),
        title: String(item.title ?? '').trim(),
        body: flowRich(item.body).trim()
    })).filter(item => item.media || item.title || item.body);
    if (!cards.length) return '';
    const title = heading ? '<'+gridTag+' class="cms-image-text-grid-title">'+escapeText(heading)+'</'+gridTag+'>' : '';
    return '<div class="cms-image-text-grid-wrap">'+title+
        '<div class="cms-image-text-grid cms-image-text-grid--'+columns+' cms-image-text-grid--'+fit+'" role="list">'+
        cards.map(item => '<div class="cms-image-text-item" role="listitem">'+item.media+
            (item.title ? '<'+itemTag+' class="cms-image-text-item-title">'+escapeText(item.title)+'</'+itemTag+'>' : '')+
            (item.body ? '<div class="cms-image-text-item-body">'+item.body+'</div>' : '')+'</div>').join('')+
        '</div></div>';
}
// A grid is independent of the surrounding section layout. Omit empty cards and
// use the same image/link validation as the other reusable blocks.
function cardGridHTML(block) {
    if (block.cards == null) return '';
    if (!Array.isArray(block.cards)) throw new Error('Card grid cards must be a list.');
    const columns = ['2','3','4'].includes(String(block.columns)) ? String(block.columns) : '3';
    const cards = block.cards.map(card => {
        const icon = String(card.icon ?? '');
        const media = card.image
            ? '<img class="cms-feature-card-image" src="../'+imagePath(card.image)+'" alt="'+escapeAttr(card.alt)+'" loading="lazy" decoding="async">'
            : icon !== 'none' && /^[a-z][a-z0-9_]*$/.test(icon)
                ? '<span class="material-symbols-outlined cms-feature-card-icon" aria-hidden="true">'+escapeText(icon)+'</span>' : '';
        const title = card.title ? '<h3>'+escapeText(card.title)+'</h3>' : '';
        const body = card.body ? '<div class="cms-feature-card-body">'+rich(card.body)+'</div>' : '';
        const label = String(card.linkText ?? '').trim() || (card.title ? 'Learn more about '+card.title : 'Learn more');
        const anchor = card.url?.trim() ? '<a class="cms-feature-card-link" href="'+link(card.url)+'">'+escapeText(label)+' <span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></a>' : '';
        return media || title || body || anchor ? media+title+body+anchor : '';
    }).filter(Boolean);
    const numbered = block.numbered === true;
    const items = cards.map((card, index) => '<div class="cms-feature-card" role="listitem">'+
        (numbered ? '<span class="cms-feature-card-number">'+(index+1)+'</span>' : '')+card+'</div>');
    return items.length ? '<div class="cms-card-grid-wrap"><div class="cms-card-grid cms-card-grid--'+columns+
        (numbered ? ' cms-card-grid--numbered' : '')+'" role="list">'+items.join('')+'</div></div>' : '';
}
export function renderField(value,kind,key) {
    if(kind==='image')return imagePath(value);
    if(kind==='rich')return inner(value);
    return (kind==='attribute'?escapeAttr:escapeText)(value);
}
export function renderBlocks(blocks,variants={},depth=0) {
    if(blocks==null)return '';
    if(!Array.isArray(blocks))throw new Error('Content blocks must be a list.');
    return blocks.map(b=>{
        const v=b.variant && variants[b.variant];
        if(v) {
            // Preserve original opening/closing tag and spacing, including CSS classes.
            if (b._block==='paragraph') {
                const body=rich(b.body);
                // A single paragraph retains its original styled element. Multiple
                // paragraphs/headings/lists remain real sibling elements instead of
                // becoming invalid nested block markup inside an original <p>.
                const single=body.match(/^<p(?:\s[^>]*)?>([\s\S]*?)<\/p>$/i);
                if (!single || /<(?:p|h[1-6]|ul|ol|blockquote|div|hr|figure|table|pre)\b/i.test(single[1])) {
                    return v.prefix+body;
                }
                return v.prefix+v.html.replace('%%VALUE%%',()=>single[1]);
            }
            const text=['label','heading','subheading'].includes(b._block)?escapeText(b.text):inner(b.body);
            return v.prefix+v.html.replace('%%VALUE%%',()=>text);
        }
        switch(b._block) {
            case 'label':return '<p class="case-study-kicker">'+escapeText(b.text)+'</p>';
            case 'heading':return '<h2>'+escapeText(b.text)+'</h2>';
            case 'subheading':return '<h3>'+escapeText(b.text)+'</h3>';
            case 'paragraph':return flowRich(b.body);
            case 'subsection':return '<section class="cms-subsection">'+
                (b.sectionLabel?'<p class="case-study-kicker">'+escapeText(b.sectionLabel)+'</p>':'')+
                (b.name?'<h3>'+escapeText(b.name)+'</h3>':'')+
                flowRich(b.body)+renderBlocks(b.blocks,variants,depth+1)+'</section>';
            case 'quote':return '<blockquote class="cms-quote">'+rich(b.body)+'</blockquote>';
            case 'callout':return '<aside class="cms-callout">'+(b.title?'<h3>'+escapeText(b.title)+'</h3>':'')+rich(b.body)+'</aside>';
            case 'card_grid':return cardGridHTML(b);
            case 'image_text_grid':return imageTextGridHTML(b,depth);
            case 'image':return imageHTML(b);
            case 'text_image':return textImageHTML(b,depth);
            case 'comparison':return comparisonHTML(b);
            case 'gallery': {
                const images=(b.images||[]).map(image => imageHTML(image)).join('');
                return images?'<div class="cms-gallery">'+images+'</div>':'';
            }
            case 'button':return !b.url?.trim() || !b.text?.trim() ? '' : '<p><a class="case-study-cta" href="'+link(b.url)+'" target="_blank" rel="noopener">'+escapeText(b.text)+'<span class="material-symbols-outlined" aria-hidden="true">arrow_forward</span></a></p>';
            case 'caption':return '<p class="cms-caption">'+escapeText(b.text)+'</p>';
            case 'divider':return '<hr class="cms-divider">';
            default:throw new Error('Unknown content block: '+b._block);
        }
    }).join('');
}
// Legacy layouts have authored figure slots with field tokens. Remove the
// entire figure (including its caption) if its image was cleared in the CMS.
export function renderTemplateFields(html, fields, specs) {
    let result = html.replace(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi, figure => {
        const image = figure.match(/<img\b[^>]*\b(?:data-)?src="(?:\.\.\/)?%%CMS_(field\d+)%%"/i);
        return image && specs[image[1]] === 'image' && !String(fields?.[image[1]] ?? '').trim() ? '' : figure;
    });
    result = result.replace(/<details\b[^>]*>\s*<summary>[\s\S]*?<\/summary>\s*<\/details>/gi, '');
    // Empty image-only grids must not leave a full section's worth of whitespace.
    result = result.replace(/<div class="(?:case-study-desktop-grid|case-study-screen-grid|case-study-final-views|case-study-mockup-grid|stardew-timing-row|stardew-context-images|stardew-research-docs|cr-system-pair|cr-responsive-pair|motimuse-phone-pair|motimuse-wireframes|motimuse-phone-single|snap-screen-pair)"[^>]*>\s*<\/div>/gi, '');
    return result.replace(/%%CMS_(field\d+)%%/g, (_, key) => renderField(fields?.[key], specs[key], key));
}
export function renderSections(sections,metadata={layouts:{},variants:{}},specs={}) {
    if(sections==null)return '';
    if(!Array.isArray(sections))throw new Error('Case study sections must be a list.');
    return sections.map(section=>{
        if(section._block==='section')return '<section class="case-study-section cms-extra-section">'+
            (section.sectionLabel?'<p class="case-study-kicker">'+escapeText(section.sectionLabel)+'</p>':'')+
            (section.name?'<h2>'+escapeText(section.name)+'</h2>':'')+
            flowRich(section.body)+renderBlocks(section.blocks,metadata.variants)+'</section>';
        const layout=metadata.layouts[section._block];
        if(!layout)throw new Error('Unknown case study section: '+section._block);
        const direct=metadata.direct?.[section._block]||{};
        const layoutHtml=layout.html.replace(/%%CMS_DIRECT_([a-zA-Z0-9]+)%%/g,(_,key)=>{
            const field=direct[key];
            if(!field)throw new Error('Missing direct field mapping: '+key);
            if(field.kind==='rich')return rich(section[key]);
            return section[key]?field.prefix+field.html.replace('%%VALUE%%',()=>escapeText(section[key])):'';
        }).replace(/%%CMS_LIST_(content\d+)%%/g,(_,key)=>renderBlocks(section[key],metadata.variants));
        return renderTemplateFields(layoutHtml,section,specs);
    }).join('');
}
