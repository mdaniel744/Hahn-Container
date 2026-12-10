"""Read the necessary WordPress tables from a WPvivid snapshot without restoring the site."""
import io, zipfile, re
from pathlib import Path
from collections import defaultdict
from html import unescape

def tables(folder):
    archive = next(Path(folder).glob("hahncontainer*all.part001.zip"))
    with zipfile.ZipFile(archive) as outer:
        name=next(n for n in outer.namelist() if n.endswith("_db.zip"))
        with zipfile.ZipFile(io.BytesIO(outer.read(name))) as inner:
            sql=inner.read(next(n for n in inner.namelist() if n.endswith(".sql"))).decode("utf-8")
    names="posts|postmeta|terms|term_taxonomy|term_relationships|woocommerce_attribute_taxonomies|termmeta|comments|commentmeta"
    result=defaultdict(list)
    pattern=re.compile(r"^INSERT INTO \x60\w+?_(" + names + r")\x60 VALUES (.*);$",re.M)
    token=re.compile(r"'((?:\\.|''|[^'\\])*)'|([^(),]+)")
    chars={'n':'\n','r':'\r','t':'\t','0':'\0','Z':'\x1a'}
    for match in pattern.finditer(sql):
        name, values=match.groups()
        row=[]
        for m in token.finditer(values):
            quoted,num=m.groups()
            if quoted is not None:
                row.append(re.sub(r"\\(.)",lambda x:chars.get(x[1],x[1]),quoted).replace("''","'"))
            else:row.append(num.strip())
            if values[m.end():m.end()+1] == ')':
                result[name].append(row)
                row=[]
    return result

def php(raw):
    data=raw.encode('utf-8'); i=0
    def parse():
        nonlocal i
        typ=chr(data[i]);i+=2
        if typ=='N':return None
        if typ in ('b','i','d'):
            j=data.index(b';',i);v=data[i:j];i=j+1;return float(v) if typ=='d' else int(v)
        j=data.index(b':',i);length=int(data[i:j]);i=j+2
        if typ=='s':
            v=data[i:i+length].decode('utf-8');i+=length+2;return v
        if typ=='a':
            v={}
            for _ in range(length):
                k=parse();v[k]=parse()
            i+=1;return v
        raise ValueError(typ)
    return parse()
