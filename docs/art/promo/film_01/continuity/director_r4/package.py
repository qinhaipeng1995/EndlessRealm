from pathlib import Path
from zipfile import ZipFile,ZIP_STORED,ZIP_DEFLATED
from pypdf import PdfReader
import re,hashlib
p=Path('director_r4')
root=p/'还我星杖_R4'
pages=PdfReader(root/'导演分镜册.pdf').pages
assert len(pages)==37
assert all(len(i.extract_text())>150 for i in pages)
for g in (root/'七段制作').iterdir():
    files={x.name for x in (g/'仅上传这里').glob('*.png')}
    for t in g.rglob('*.txt'):
        refs=re.findall('@(.*?png)',t.read_text('utf8'))
        assert set(refs)<=files and len(refs)==len(set(refs))
        if t.parent==g:assert set(refs)==files
for x in root.rglob('*.png'):
    assert x.read_bytes()[:4]==b'\x89PNG'
def package(folder,out):
    files=sorted(x for x in folder.rglob('*') if x.is_file())
    with ZipFile(out,'w') as z:
        for x in files:z.write(x,x.relative_to(folder.parent).as_posix(),compress_type=ZIP_STORED if x.suffix in ('.png','.pdf') else ZIP_DEFLATED)
    with ZipFile(out) as z:
        assert len(z.namelist())==len(files)
        for x in files: assert z.read(x.relative_to(folder.parent).as_posix())==x.read_bytes()
    print(out.name,len(files),round(out.stat().st_size/1048576,1))
package(root,p/'PROMO_F01_R4.zip')
for g in (root/'七段制作').iterdir():
    package(g,p/(g.name+'_R4.zip'))
