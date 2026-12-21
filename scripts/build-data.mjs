import { readFile, writeFile } from 'node:fs/promises';

const escapeText = value => String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escapeAttr = value => escapeText(value).replace(/"/g, '&quot;');
function renderField(value, kind, key) {
    if (typeof value !== 'string') throw new Error('Missing or invalid CMS field: ' + key);
    if (kind === 'rich') {
        // The visual editor returns HTML paragraphs. Keep the original element
        // and only replace its content; extra paragraphs become line breaks.
        return value.replace(/^<p(?:\s[^>]*)?>/i, '').replace(/<\/p>\s*$/i, '').replace(/<\/p>\s*<p(?:\s[^>]*)?>/gi, '<br><br>');
    }
    if (kind === 'image') {
        const path = value.replace(/^\/+/, '');
        if (!path.startsWith('assets/images/') || /(?:^|\/)\.\.(?:\/|$)/.test(path)) throw new Error('Invalid image path: ' + key);
        return escapeAttr(path);
    }
    return (kind === 'attribute' ? escapeAttr : escapeText)(value);
}

const source = new URL('../data.json', import.meta.url);
const target = new URL('../js/data.js', import.meta.url);
const data = JSON.parse(await readFile(source, 'utf8'));
const output = '// Generated from data.json by scripts/build-data.mjs. Do not edit directly.\nwindow.PORTFOLIO_DATA = ' + JSON.stringify(data) + ';\n';
const index = (await readFile(new URL('../index.html', import.meta.url), 'utf8')).replace(/\r\n/g, '\n');
const outputs = new Map([[target, output]]);
for (const route of ['projects', 'about', 'resume']) {
    outputs.set(new URL(`../${route}/index.html`, import.meta.url), index.replace('<head>', '<head>\n    <base href="../">'));
}
for (const project of data.projects) {
    const slug = project.url.split('/').filter(Boolean).pop();
    const template = new URL('../cms/templates/' + slug + '.html.txt', import.meta.url);
    const fieldSpec = new URL('../cms/templates/' + slug + '.fields.json', import.meta.url);
    const contentFile = new URL('../cms/case-studies/' + slug + '.json', import.meta.url);
    const sections = JSON.parse(await readFile(contentFile, 'utf8'));
    const values = {};
    for (const [section, items] of Object.entries(sections)) {
        if (!Array.isArray(items) || items.length !== 1 || !items[0] || typeof items[0] !== 'object') throw new Error('Invalid case study section: ' + slug + '/' + section);
        for (const [key, value] of Object.entries(items[0])) {
            if (Object.hasOwn(values, key)) throw new Error('Duplicate field: ' + slug + '/' + key);
            values[key] = value;
        }
    }
    const specs = JSON.parse(await readFile(fieldSpec, 'utf8'));
    const html = (await readFile(template, 'utf8')).replace(/%%CMS_(field\d+)%%/g, (_, id) => renderField(values[id], specs[id], id));
    outputs.set(new URL('../' + project.url + 'index.html', import.meta.url), html.replace(/\r\n/g, '\n'));
}
for (const [file, content] of outputs) {
    if (process.argv.includes('--check')) {
        if ((await readFile(file, 'utf8')).replace(/\r\n/g, '\n') !== content) throw new Error(`Run node scripts/build-data.mjs to update ${file.pathname}.`);
    } else {
        const { mkdir } = await import('node:fs/promises');
        await mkdir(new URL('./', file), {recursive: true});
        await writeFile(file, content);
    }
}
if (process.argv.includes('--check')) console.log('Portfolio data and route pages are up to date.');
