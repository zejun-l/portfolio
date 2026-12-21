"""Lift editable headings and ordinary prose out of nested block lists.
Usage: python scripts/simplify-cms-editor.py <slug> (after convert-case-study.py)
"""
from pathlib import Path
import json, re, sys
ROOT=Path(__file__).resolve().parent.parent
def read(p):return json.loads(p.read_text())
def write(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def simple(slug):
    path=ROOT/f'cms/case-studies/{slug}.json'; edpath=ROOT/f'cms/templates/{slug}.editor.json'; mdpath=ROOT/f'cms/templates/{slug}.layouts.json'
    data=read(path); editor=read(edpath); md=read(mdpath)
    if md.get('direct'):raise ValueError('Already simplified: '+slug)
    md['direct']={}
    definitions={b['name']:b for b in editor['fields'][1]['blocks']}
    for section in data['sections']:
        layout=section['_block']; definition=definitions[layout]; original_label=definition['label']
        oldfields=definition['fields']; fields=[]; first=True; rootfields=[]; rootvalues={}
        source=md['layouts'][layout]['html']; direct={}
        for f in oldfields:
            key=f['name']
            if f.get('component')!='cms_content' or not key.startswith('content'):
                fields.append(f);continue
            blocks=section.get(key,[])
            idx=next((i for i,b in enumerate(blocks) if b['_block'] in ('heading','subheading') and all(x['_block']=='label' for x in blocks[:i])),None)
            prefix_parts=[]; newfields=[]
            def lift(block,field,label,top=False):
                var=md['variants'][block['variant']]
                direct[field]={'kind':'text','html':var['html'],'prefix':var['prefix']}
                (rootvalues if top else section)[field]=block['text']
                (rootfields if top else newfields).append({'name':field,'type':'string','label':label,'description':'Leave blank to hide this text.'} if top else {'name':field,'type':'string','label':label})
                prefix_parts.append('%%CMS_DIRECT_'+field+'%%')
            if idx is not None:
                heading=blocks[idx]
                leading=blocks[:idx]
                # Preserve on-page order but expose the principal heading first in the form.
                for j,b in enumerate(leading):
                    lift(b,'sectionLabel' if first and j==0 else key+'Label'+str(j+1),'Section label (optional)',first)
                lift(heading,'name' if first else key+'Heading','Heading' if first else 'Subheading',first)
                first=False
                blocks=blocks[idx+1:]
            # Lift consecutive plain paragraphs into one direct rich-text writing area.
            ordinary=[]
            for b in blocks:
                var=md['variants'].get(b.get('variant'),{})
                if b['_block']!='paragraph' or var.get('html')!='<p>%%VALUE%%</p>':break
                ordinary.append(b)
            if ordinary:
                name=key+'Body'
                section[name]=''.join(md['variants'][b['variant']]['prefix']+b['body'] for b in ordinary)
                direct[name]={'kind':'rich'}
                newfields.append({'name':name,'component':'cms_writer','label':'Body'})
                prefix_parts.append('%%CMS_DIRECT_'+name+'%%')
                blocks=blocks[len(ordinary):]
            section[key]=blocks
            if prefix_parts:
                # Preserve existing extra blocks (quotes, styled elements, etc.) at this exact spot.
                source=source.replace('%%CMS_LIST_'+key+'%%',''.join(prefix_parts)+'%%CMS_LIST_'+key+'%%',1)
                fields.extend(newfields)
                fields.append({'name':key,'component':'cms_content','label':'Additional blocks'})
            else:
                fields.append({**f,'label':'Content blocks'})
        if 'name' not in rootvalues:
            rootvalues['name']=original_label
            rootfields.insert(0,{'name':'name','type':'string','label':'Section name','description':'For navigation in this editor only; this layout has no page heading.'})
        else:
            rootfields.sort(key=lambda f:0 if f['name']=='name' else 1)
        section.update(rootvalues)
        definition['fields']=rootfields+fields
        # Type labels refer to the retained layout; the live title is the summary field.
        definition['label']='Existing layout: '+original_label
        md['layouts'][layout]['html']=source
        md['direct'][layout]=direct
    editor['fields'][1]['list']['collapsible']['summary']='{name}'
    write(path,data);write(edpath,editor);write(mdpath,md)
    print(slug,len(data['sections']),'sections simplified')
for slug in sys.argv[1:]:simple(slug)
