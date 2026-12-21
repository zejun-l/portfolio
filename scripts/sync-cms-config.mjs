// Generates the editable sidebar from each project's individual editor schema.
import { readFile, writeFile } from 'node:fs/promises';
const readJSON = async path => JSON.parse(await readFile(new URL('../' + path, import.meta.url), 'utf8'));
const data = await readJSON('data.json');
const config = await readJSON('cms/config-base.json');
const items = [];
for (const project of data.projects) {
    const slug = project.url.split('/').filter(Boolean).pop();
    const editor = await readJSON('cms/templates/' + slug + '.editor.json');
    items.push({...editor, label: project.title});
}
const create = config.content.find(item => item.name === 'new-case-studies');
config.content = config.content.filter(item => item !== create);
config.content.push({name: 'case-studies', label: 'Case studies', type: 'group', items: [...items, ...(create ? [create] : [])]});
// JSON is valid YAML, but emit readable YAML for the CMS configuration editor.
function yaml(value, indent = 0) {
    const pad = ' '.repeat(indent);
    if (Array.isArray(value)) return value.map(v => typeof v === 'object' && v !== null ? pad + '- ' + yaml(v, indent + 2).trimStart() : pad + '- ' + JSON.stringify(v) + '\n').join('');
    return Object.entries(value).map(([k, v]) => typeof v === 'object' && v !== null ? pad + k + ':\n' + yaml(v, indent + 2) : pad + k + ': ' + JSON.stringify(v) + '\n').join('');
}
const output = yaml(config);
const path = new URL('../.pages.yml', import.meta.url);
if (process.argv.includes('--check')) {
    if ((await readFile(path, 'utf8')) !== output) throw new Error('Run node scripts/sync-cms-config.mjs');
} else await writeFile(path, output);
