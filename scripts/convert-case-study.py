"""Convert a registered case study to flexible blocks without changing its layout.

Run from any directory: python scripts/convert-case-study.py <slug>
The input is the grouped content created by add-case-study.mjs; no dependencies.
Then run node scripts/sync-cms-config.mjs and node scripts/build-data.mjs.
"""
from pathlib import Path
from html.parser import HTMLParser
import json, re, html, sys

ROOT=Path(__file__).resolve().parent.parent
TOKEN=re.compile(r'%%CMS_(field\d+)%%')
VOID={'img','input','br','hr','meta','link','source','wbr','area','base','col','embed','param','track'}
class Node:
    def __init__(self, tag, attrs, start, open_end):
        self.tag,self.attrs,self.start,self.open_end=tag,dict(attrs),start,open_end
        self.end=self.close_start=open_end;self.children=[]
class Parser(HTMLParser):
    def __init__(self,src):
        super().__init__(convert_charrefs=False)
        self.src=src;self.lines=[0]
        for m in re.finditer('\n',src): self.lines.append(m.end())
        self.root=Node('root',[],0,0);self.stack=[self.root]
        self.feed(src)
    def position(self):
        line,col=self.getpos();return self.lines[line-1]+col
    def handle_starttag(self,tag,attrs):
        i=self.position(); n=Node(tag,attrs,i,i+len(self.get_starttag_text()))
        self.stack[-1].children.append(n)
        if tag not in VOID:self.stack.append(n)
    def handle_startendtag(self,tag,attrs):
        i=self.position(); self.stack[-1].children.append(Node(tag,attrs,i,i+len(self.get_starttag_text())))
    def handle_endtag(self,tag):
        for j in range(len(self.stack)-1,0,-1):
            if self.stack[j].tag==tag:
                n=self.stack[j];n.close_start=self.position();n.end=self.src.index('>',n.close_start)+1
                self.stack=self.stack[:j];break

def walk(node):
    for child in node.children:
        yield child
        yield from walk(child)
def dump(path,val):path.write_text(json.dumps(val,ensure_ascii=False,indent=2)+'\n')
def short(val):return ' '.join(html.unescape(re.sub(r'<[^>]+>','',val)).split())[:100]
def list_field(name,label,description=None,blocks=None):
    if blocks is None:return {'name':name,'label':label,'component':'cms_content'}
    f={'name':name,'label':label,'type':'block','list':{'collapsible':{'collapsed':True}},'blocks':blocks}
    if description:f['description']=description
    return f
def standard_blocks():
    return [{'name':key,'component':'cms_'+key} for key in ['label','heading','subheading','paragraph','image','gallery','quote','callout','button','caption','divider']]
def convert(slug):
    content=ROOT/f'cms/case-studies/{slug}.json'; editor=ROOT/f'cms/templates/{slug}.editor.json'; spec=ROOT/f'cms/templates/{slug}.fields.json'; template=ROOT/f'cms/templates/{slug}.html.txt'
    old=json.loads(content.read_text()); old_editor=json.loads(editor.read_text()); old_specs=json.loads(spec.read_text())
    if 'sections' in old:raise ValueError(f'{slug} is already flexible')
    values={k:v for arr in old.values() for k,v in arr[0].items()}
    defs={f['name']:f for group in old_editor['fields'] for f in group['fields']}
    # Read with newline normalization; the build already normalizes output.
    src=template.read_text(); parser=Parser(src)
    container=next(n for n in walk(parser.root) if 'case-study-content' in n.attrs.get('class','').split())
    variants={}; layouts={}; section_data=[];section_blocks=[]
    def label_for(n):
        descendants=[n,*walk(n)]
        for x in descendants:
            if x.tag in ('h2','h3','h4'):
                match=TOKEN.search(src[x.open_end:x.close_start])
                if match:return short(values[match[1]])
        for x in descendants:
            if x.tag=='img':
                match=TOKEN.search(x.attrs.get('alt',''))
                if match:return short(values[match[1]])
        return n.attrs.get('class','').replace('-',' ').strip().capitalize() or 'Content'
    def eligible(n):
        if n.tag not in ('p','h2','h3','h4','blockquote'):return None
        m=TOKEN.fullmatch(src[n.open_end:n.close_start])
        if not m:return None
        key=m[1]
        if n.tag=='p':
            if 'case-study-kicker' in n.attrs.get('class','').split():kind='label'
            else:kind='paragraph'
        elif n.tag=='blockquote':kind='quote'
        else:kind='heading' if n.tag=='h2' else 'subheading'
        return key,kind
    def make_layout(n, number, prefix):
        layout=f'layout{number:02d}'; edits=[]; used=set(); items={}; field_schema=[];counter=0
        def recurse(parent):
            nonlocal counter
            children=parent.children
            i=0
            while i<len(children):
                child=children[i]
                if not eligible(child):
                    recurse(child);i+=1;continue
                run=[child];j=i+1
                while j<len(children) and eligible(children[j]) and not src[run[-1].end:children[j].start].strip():
                    run.append(children[j]);j+=1
                counter+=1; name=f'content{counter:02d}'
                blocks=[];prev=run[0].start
                for element in run:
                    key,kind=eligible(element);used.add(key)
                    variant=key
                    variants[variant]={'html':src[element.start:element.open_end]+'%%VALUE%%'+src[element.close_start:element.end],'kind':old_specs[key],'prefix':src[prev:element.start]}
                    value=values[key]
                    if kind in ('heading','subheading','label'):
                        if old_specs[key]=='rich':value=html.unescape(re.sub(r'</?p(?:\s[^>]*)?>','',value))
                        block={'_block':kind,'text':value,'variant':variant}
                    else:
                        block={'_block':kind,'body':value if old_specs[key]=='rich' else '<p>'+html.escape(value,quote=False)+'</p>','variant':variant}
                    blocks.append(block);prev=element.end
                items[name]=blocks
                heading=next((b['text'] for b in blocks if b['_block'] in ('heading','subheading')),None)
                field_schema.append((run[0].start,list_field(name,short(heading) if heading else 'Content blocks','Add, remove or drag content blocks to change this part of the layout.')))
                edits.append((run[0].start,run[-1].end,'%%CMS_LIST_'+name+'%%'));i=j
        # Do not recurse into the region itself if it is an eligible node.
        # Existing direct content regions are normally section/div/figure.
        if eligible(n):
            temp=Node('wrapper',[],n.start,n.start);temp.children=[n];recurse(temp)
        else:recurse(n)
        for m in TOKEN.finditer(src[n.start:n.end]):
            key=m[1]
            if key not in used:
                items[key]=values[key];f=defs[key].copy()
                # More concise image and caption labels; the original image preview is visible.
                f['label']=f['label'][:125]
                if f['type']=='image':f.update({'description':'Choose or upload a portfolio image.','required':True})
                if f['label'].startswith('Image description'):f['description']='Describe what the image shows for accessibility.'
                field_schema.append((n.start+m.start(),f))
        raw=src[n.start:n.end]
        for start,end,repl in sorted(edits,reverse=True): raw=raw[:start-n.start]+repl+raw[end-n.start:]
        layouts[layout]={'html':prefix+raw}
        section_data.append({'_block':layout,**items})
        section_blocks.append({'name':layout,'label':label_for(n),'fields':[f for _,f in sorted(field_schema,key=lambda x:x[0])]})
    prev=container.open_end
    for i,child in enumerate(container.children,1):
        if src[prev:child.start].strip():raise ValueError('Unwrapped text in case-study-content')
        make_layout(child,i,src[prev:child.start]);prev=child.end
    # Keep trailing whitespace and exact original wrappers (including protected gate).
    page=src[:container.open_end]+'%%CMS_SECTIONS%%'+src[prev:]
    overview_keys=TOKEN.findall(page); overview={k:values[k] for k in overview_keys}
    consumed=set(overview_keys)|set(variants)
    for l in layouts.values():consumed.update(TOKEN.findall(l['html']))
    assert consumed==set(values),(slug,set(values)-consumed)
    for k in overview_keys:
        f=defs[k]
        if k=='field001':f['label']='Case study title'
    new_editor={'name':slug,'label':old_editor['label'],'type':'file','path':old_editor['path'],'fields':[
        {'name':'overview','label':'Project overview','type':'object','fields':[defs[k] for k in overview_keys]},
        list_field('sections','Case study sections','Drag sections to reorder; add a new section with its own content blocks. Existing layouts retain their custom styling.',[{'name':'section','component':'cms_section'},*section_blocks])]}
    dump(content,{'overview':overview,'sections':section_data})
    dump(editor,new_editor)
    dump(ROOT/f'cms/templates/{slug}.layouts.json',{'layouts':layouts,'variants':variants})
    template.write_text(page)
    print(slug, len(section_data),'movable sections',len(variants),'flexible original text blocks',len(values),'original editable values retained')
if __name__=='__main__':
    for slug in sys.argv[1:]:
        if not re.fullmatch('[a-z0-9-]+',slug):raise ValueError('Invalid slug')
        convert(slug)
