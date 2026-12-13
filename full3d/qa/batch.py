"""Import factual metadata from pinned upstream snapshots. Never copy artwork, effect prose or code into the public tree."""
from pathlib import Path
sources={"babel":"https://raw.githubusercontent.com/ProjectIgnis/BabelCDB/59c0a67a6b774af3bd43e506d31ab6946c01124e/cards.cdb","scripts":"https://codeload.github.com/ProjectIgnis/CardScripts/tar.gz/35c181d29d86d0cb9b457069ba466c88dab3d20f","pool":"https://dawnbrandbots.github.io/yaml-yugi/cards.json","list":"https://dawnbrandbots.github.io/yaml-yugi-limit-regulation/master-duel/current.vector.json","yaml":"https://raw.githubusercontent.com/DawnbrandBots/yaml-yugi/aggregate/cards.json"}
import tarfile,json,sys,sqlite3,hashlib,re
root=Path(sys.argv[1])
dst=Path('dist/core/data')
def sha(path):
 return hashlib.sha256(path.read_bytes()).hexdigest()
expected={'babel.src':'5f140d33a3bdab654b7c8e9764d9c05e4eeba2aa51a692f823655e467edac5c8','pool.src':'fa630e448ea4a7e015c499d30b581981cf64c61bc16f9f51a845a03bbf120f54','list.src':'8555c4e81e4642fcb140c9777731fce8e793f3bf2fe8d66902a09d2ff937f7a9','scripts.src':'a20165957f1f4694718a293db1d0476528502d1c5264b6462a3affb42e4d877d'}
for f,s in expected.items():
 if sha(root/f)!=s:raise ValueError('Review upstream revision '+f)
c=sqlite3.connect('file:'+str((root/'babel.src').resolve())+'?mode=ro',uri=True)
assert c.execute('pragma quick_check').fetchone()[0]=='ok'
md={}
for x in json.loads((root/'pool.src').read_bytes()):
 if x.get('password') and x.get('konami_id'):md[x['password']]=[x['konami_id'],x.get('master_duel_rarity'),x.get('series') or []]
files={}
archive=tarfile.open(root/'scripts.src')
for entry in archive:
 if not re.search(r'/official/c[0-9]+[.]lua$',entry.name):continue
 b=archive.extractfile(entry).read()
 files[int(Path(entry.name).stem[1:])]=hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
rows=[]
for id_,ot,alias,sets,ty,atk,def_,lv,race,attr,cat,name,desc in c.execute('select d.*,t.name,t.desc from datas d join texts t on t.id=d.id order by d.id'):
 if not id_ or not name:raise ValueError(id_)
 codes=[(sets>>(16*i))&65535 for i in range(4)]
 rows.append([id_,name,ot,alias,[v for v in codes if v],ty,atk,def_,lv,race,attr,cat,*md.get(id_,[None,None,[]]),files.get(id_),' '.join(sorted(set(re.findall(r"[a-z0-9]{3,}",desc.lower())) - {'and','this','the','you','your','can','that','from','for','then','its','are','has','with','into','but'}))])
assert len(set(r[0] for r in rows))==len(rows)
def put(file,body):
 tmp=dst/(file+'.tmp');tmp.write_text(body);tmp.replace(dst/file)
put('catalog.mjs','export default [\n'+',\n'.join(json.dumps(r,ensure_ascii=False,separators=(',',':')) for r in rows)+'\n]\n')
put('sources.json',json.dumps(dict(checksums=expected,babel='59c0a67a6b774af3bd43e506d31ab6946c01124e',lua='35c181d29d86d0cb9b457069ba466c88dab3d20f',list=json.loads((root/'list.src').read_bytes())['date']),indent=2))
print('Babel',len(rows),'YAML',len(md),'scripts',sum(bool(r[15]) for r in rows),'rarity',sum(bool(r[13]) for r in rows))
