import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { newestProjectsFirst } from './project-order.mjs';

import { escapeText, escapeAttr, renderField, renderSections, renderTemplateFields } from './render-cms.mjs';

const source = new URL('../data.json', import.meta.url);
const target = new URL('../js/data.js', import.meta.url);
const data = JSON.parse(await readFile(source, 'utf8'));
const tackleBox = JSON.parse(await readFile(new URL('../cms/tackle-box.json', import.meta.url), 'utf8'));
if (!Array.isArray(tackleBox.items ?? [])) throw new Error('Tackle Box items must be a list.');
for (const item of tackleBox.items ?? []) renderField(item.image ?? '', 'image', 'Tackle Box image');
data.tackleBox = tackleBox;
const originalProjects = [...data.projects];
const newCases = [];
const casesDir = new URL('../cms/new-case-studies/', import.meta.url);
const entries = await readdir(casesDir).catch(error => { if(error.code==='ENOENT')return []; throw error; });
const slugs = new Set(originalProjects.map(p=>p.url.split('/').filter(Boolean).pop()));
const ids = new Set(originalProjects.map(p=>p.id));
for (const file of entries.filter(name => name.endsWith('.json')).sort()) {
    const slug=file.slice(0,-5);
    if(!/^[a-z0-9-]+$/.test(slug) || slugs.has(slug))throw new Error('Duplicate or invalid case study URL: '+slug);
    slugs.add(slug);
    const study=JSON.parse(await readFile(new URL(file,casesDir),'utf8'));
    if(!study.title?.trim())throw new Error('New case studies need a title: '+slug);
    const description=study.description??'';
    const cover=String(study.cover??'').trim().replace(/^\/+/, '');
    renderField(cover,'image','cover');
    let id=100000+Array.from(slug).reduce((acc,c)=>(Math.imul(acc,31)+c.charCodeAt(0))>>>0,0);
    if(ids.has(id))throw new Error('Project ID collision: '+slug);
    ids.add(id);
    const project={id,title:study.title,url:'projects/'+slug+'/',description,date:study.date||'',status:study.status||'Completed',featured:study.featured===true,tags:study.tags||[],role:study.role||'',teamSize:study.teamSize||'',timeline:study.timeline||'',image:cover,fullDescription:description,searchKeywords:[study.title,description,...(study.tags||[])].join(' '),suggestionOrder:Math.max(0,...data.projects.map(p=>p.suggestionOrder||0))+1};
    data.projects.push(project);newCases.push({slug,study,project});
}
// Prefer newly created entries over existing entries when their dates tie.
data.projects = newestProjectsFirst([...newCases.map(({project}) => project), ...originalProjects]);
const output = '// Generated from data.json by scripts/build-data.mjs. Do not edit directly.\nwindow.PORTFOLIO_DATA = ' + JSON.stringify(data) + ';\n';
// Each changed data payload gets a new URL, including on direct case study routes.
const version = createHash('sha256').update(output).digest('hex').slice(0, 16);
const versionDataScript = html => html.replace(/(src="(?:\.\.\/)*js\/data\.js)(?:\?[^"]*)?"/g, `$1?v=${version}"`);
// Shared case-study CSS is fingerprinted so newly published block styles cannot
// be hidden behind an older cached stylesheet.
const cssVersions = new Map(await Promise.all(['case-study.css', 'community-radio.css'].map(async name => [
    name, createHash('sha256').update(await readFile(new URL('../css/' + name, import.meta.url))).digest('hex').slice(0, 16)
])));
const caseStudyScriptVersion = createHash('sha256').update(await readFile(new URL('../js/case-study.js', import.meta.url))).digest('hex').slice(0, 16);
// Case-study pages resolve assets from one level below the portfolio root.
const loaderVersion = createHash('sha256').update(await readFile(new URL('../js/page-loader.js', import.meta.url))).digest('hex').slice(0, 16);
const analyticsVersion = createHash('sha256').update(await readFile(new URL('../js/analytics.js', import.meta.url))).digest('hex').slice(0, 16);
const analyticsTag = '<script src="../js/analytics.js?v=' + analyticsVersion + '" defer></script>';
const versionCaseStudy = (html, slug) => versionDataScript(html)
    .replace('</title>', slug === 'snap-finance' ? '</title>' : '</title>\n    ' + analyticsTag)
    .replace('</title>', '</title>\n    <script src="../js/page-loader.js?v=' + loaderVersion + '"></script>')
    .replace('</title>', '</title>\n    <link rel="icon" type="image/x-icon" href="../favicon.ico?v=3">\n    <link id="portfolio-favicon" rel="icon" type="image/png" sizes="128x128" href="../assets/images/favicon-blue-v3.png">')
    .replace(/(<a class="top-bar-branding"[^>]*>)Zejun Li(<\/a>)/g, '$1<img class="top-bar-logo" src="../assets/images/trout-brand.webp?v=20261225-2" alt="" width="256" height="109"><span class="top-bar-brand-name">Zejun Li</span>$2')
    .replace(/(src="(?:\.\.\/)*js\/case-study\.js)(?:\?[^"]*)?"/g, '$1?v=' + caseStudyScriptVersion + '"')
    .replace(/(href="(?:\.\.\/)*css\/(case-study\.css|community-radio\.css))(?:\?[^"]*)?"/g,
    (_, prefix, name) => prefix + '?v=' + cssVersions.get(name) + '"');
const indexFile = new URL('../index.html', import.meta.url);
const index = versionDataScript((await readFile(indexFile, 'utf8')).replace(/\r\n/g, '\n'))
    .replace(/(src="js\/analytics\.js)(?:\?[^"]*)?"/g, '$1?v=' + analyticsVersion + '"')
    .replace(/(src="js\/page-loader\.js)(?:\?[^"]*)?"/g, '$1?v=' + loaderVersion + '"');
const outputs = new Map([[target, output], [indexFile, index]]);
for (const route of ['projects', 'tackle-box', 'about', 'resume']) {
    outputs.set(new URL(`../${route}/index.html`, import.meta.url), index.replace('<head>', '<head>\n    <base href="../">'));
}
for (const project of originalProjects) {
    const slug = project.url.split('/').filter(Boolean).pop();
    const template = new URL('../cms/templates/' + slug + '.html.txt', import.meta.url);
    const fieldSpec = new URL('../cms/templates/' + slug + '.fields.json', import.meta.url);
    const contentFile = new URL('../cms/case-studies/' + slug + '.json', import.meta.url);
    const sections = JSON.parse(await readFile(contentFile, 'utf8'));
    const specs = JSON.parse(await readFile(fieldSpec, 'utf8'));
    const page = await readFile(template, 'utf8');
    const layoutFile = new URL('../cms/templates/' + slug + '.layouts.json', import.meta.url);
    const metadata = JSON.parse(await readFile(layoutFile, 'utf8'));
    const html = renderTemplateFields(page.replace(/%%CMS_SECTIONS%%/g, () => renderSections(sections.sections, metadata, specs)), sections.overview, specs);
    outputs.set(new URL('../' + project.url + 'index.html', import.meta.url), versionCaseStudy(html.replace(/\r\n/g, '\n'), slug));
}
for (const {slug,study,project} of newCases) {
    const template = await readFile(new URL('../cms/templates/new-case-study.html.txt', import.meta.url),'utf8');
    const meta = [['Role',study.role],['Team Size',study.teamSize],['Timeline',study.timeline]].filter(([,v])=>v);
    const replacements = {
        TITLE: escapeText(study.title), COVER_FIGURE: project.image ? '<figure class="case-study-cover case-study-cover-image"><img src="../'+renderField(project.image,'image','cover')+'" alt="'+escapeAttr(study.coverAlt||study.title)+'" loading="eager" decoding="async" fetchpriority="high"></figure>' : '',
        META: meta.length?'<dl class="case-study-meta">'+meta.map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+escapeText(value)+'</dd></div>').join('')+'</dl>':'',
        SECTIONS: renderSections(study.sections)
    };
    const html=template.replace(/%%(TITLE|COVER_FIGURE|META|SECTIONS)%%/g,(_,key)=>replacements[key]);
    outputs.set(new URL('../projects/'+slug+'/index.html',import.meta.url),versionCaseStudy(html.replace(/\r\n/g,'\n')));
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
