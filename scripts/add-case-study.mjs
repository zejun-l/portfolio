// Register a newly designed custom HTML case study with Pages CMS.
// Usage: node scripts/add-case-study.mjs <slug>
// First add the case study's entry to data.json and create projects/<slug>/index.html.
import { readFile, writeFile, access, mkdir } from 'node:fs/promises';
const slug = process.argv[2];
if (!slug || !/^[a-z0-9-]+$/.test(slug)) throw new Error('Provide a case study slug (lowercase letters, numbers, hyphens).');
const root = new URL('../', import.meta.url);
const url = path => new URL(path, root);
const data = JSON.parse(await readFile(url('data.json'), 'utf8'));
const project = data.projects.find(p => p.url === 'projects/' + slug + '/');
if (!project) throw new Error('Register this project in data.json first.');
const base = 'cms/templates/' + slug;
if (await access(url(base + '.html.txt')).then(() => true, () => false)) throw new Error('Already registered. Edit the existing CMS template and data instead.');
const original = await readFile(url(project.url + 'index.html'), 'utf8');
const article = original.match(/<article\b[\s\S]*?<\/article>/i)?.[0];
if (!article) throw new Error('Wrap case study content in an article element.');
const values = {}, specs = {}, defs = {};
let count = 0;
const decode = s => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|rsquo|lsquo|mdash|ndash);/gi,(m,x)=>x.startsWith('#')?String.fromCodePoint(x[1].toLowerCase()==='x'?parseInt(x.slice(2),16):Number(x.slice(1))):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',rsquo:'’',lsquo:'‘',mdash:'—',ndash:'–'})[x.toLowerCase()]||m);
const short = s => decode(s.replace(/<[^>]*>/g,'')).replace(/\s+/g,' ').trim().slice(0,115);
function field(label, value, kind) {
    const key = 'field' + String(++count).padStart(3,'0');
    values[key]=value; specs[key]=kind;
    defs[key]={name:key,label,type:kind==='rich'?'rich-text':kind==='image'?'image':'string',...(kind==='rich'?{options:{format:'html',media:false}}:kind==='image'?{options:{media:'images'}}:{})};
    return '%%CMS_' + key + '%%';
}
let template = article.replace(/<(h[1-4]|p|figcaption|li|blockquote|dt|dd)\b([^>]*)>([\s\S]*?)<\/\1>/gi,(all,tag,attr,inner)=>{
    if (!inner.trim() || /<(?:img|svg|div|ul|ol|figure|video|iframe|button|p|li|h[1-4])\b/i.test(inner) || /<a\b[^>]*class=|<span\b[^>]*class=/i.test(inner)) return all;
    const rich = tag.toLowerCase()==='p' || /<[a-z]/i.test(inner);
    const label = /^h/i.test(tag)?'Heading':tag==='figcaption'?'Caption':attr.includes('kicker')?'Section label':tag==='p'?'Paragraph':tag;
    const token=field(label, rich?'<p>'+inner+'</p>':decode(inner),rich?'rich':'text');
    return '<'+tag+attr+'>'+token+'</'+tag+'>';
});
template=template.replace(/<img\b[^>]*>/gi,tag=>{
    const alt=tag.match(/\balt="([^"]*)"/)?.[1]||'Image';
    return tag.replace(/(\b(?:src|data-src)=")(\.\.\/assets\/images\/[^"]+)(")/g,(_,pre,path,post)=>pre+'../'+field('Image — '+short(alt),path.slice(3),'image')+post)
              .replace(/(\balt=")([^"]*)(")/g,(_,pre,alt,post)=>pre+field('Image description — '+short(alt),decode(alt),'attribute')+post);
});
const groups=[{label:'Project overview',ids:[]}];
let current=groups[0];
for (const m of template.matchAll(/<(h[23])\b[^>]*>\s*%%CMS_(field\d+)%%\s*<\/\1>|%%CMS_(field\d+)%%/gi)) {
    const key=m[2]||m[3];
    if (m[2]) {
        let label=short(values[key]);
        const ids=[];
        if (defs[current.ids.at(-1)]?.label==='Section label') {
            const kicker=current.ids.pop(); ids.push(kicker);
            const k=short(values[kicker]); if (k && !label.toLowerCase().includes(k.toLowerCase())) label=k+' — '+label;
        }
        if (!current.ids.length) groups.pop();
        current={label,ids:[...ids,key]}; groups.push(current);
    } else current.ids.push(key);
}
if (groups.flatMap(g=>g.ids).length!==Object.keys(values).length) throw new Error('Some editor fields are missing from the template.');
const nested={}, fields=[];
for (const [index, group] of groups.entries()) {
    const name='section'+String(index+1).padStart(2,'0'); let para=0;
    nested[name]=[Object.fromEntries(group.ids.map(id=>[id,values[id]]))];
    fields.push({name,label:group.label,type:'object',required:true,list:{min:1,max:1,collapsible:{collapsed:true,summary:'Edit section'}},fields:group.ids.map(id=>({...defs[id],label:defs[id].label==='Paragraph'?'Paragraph '+(++para):defs[id].label}))});
}
const entry={name:slug,label:project.title,type:'file',path:'cms/case-studies/'+slug+'.json',fields};
const json=x=>JSON.stringify(x,null,2)+'\n';
await mkdir(url('cms/templates/'),{recursive:true}); await mkdir(url('cms/case-studies/'),{recursive:true});
await writeFile(url(base+'.html.txt'),original.replace(article,template));
await writeFile(url(base+'.fields.json'),json(specs));
await writeFile(url(base+'.editor.json'),json(entry));
await writeFile(url(entry.path),json(nested));
await import('./sync-cms-config.mjs');
console.log('Registered '+project.title+' with '+groups.length+' sections and '+count+' fields.');
