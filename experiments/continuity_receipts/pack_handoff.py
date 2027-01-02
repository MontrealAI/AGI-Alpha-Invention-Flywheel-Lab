"""Build two reproducible handoff packages. Never recurse into a case directory."""
from io import BytesIO
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZipInfo
from blind import ROOT, ASSET, TEMPLATE, TERMS, init, require, sha
from build import build


def archive(files):
    manifest=''.join(sha(files[k])+'  '+k+'\n' for k in sorted(files)).encode()
    data=BytesIO()
    with ZipFile(data,'w') as z:
        for k,raw in sorted({**files,'SHA256SUMS':manifest}.items()):
            info=ZipInfo(k)
            info.create_system=3
            info.external_attr=0o100600<<16
            z.writestr(info,raw)
    return data.getvalue()


def pack(out):
    template=ROOT/'template.html'
    content=build(template)
    require(sha(content)==ASSET and sha(template.read_bytes())==TEMPLATE
            and sha((ROOT/'TERMS.md').read_bytes())==TERMS,'different asset')
    with TemporaryDirectory() as tmp:
        directory=Path(tmp)/'blank'
        init(directory)
        form=(directory/'report.json').read_bytes()
    operator={'verify.html':content,'START-ICI.txt':(ROOT/'OPERATOR.md').read_bytes(),'report.json':form}
    admin={k:(ROOT/k).read_bytes() for k in ('blind.py','native_readback.py','field.py','OPERATOR.md',
          'HANDOFF.md','TERMS.md','template.html','build.py','reader.html','pack_handoff.py')}
    admin['verify.html']=content
    admin['START-ICI.txt']=('Coordinator only • Coordination seulement\n\n'
        'Read HANDOFF.md before case selection. Keep the private answer key separate.\n'
        'Lire HANDOFF.md avant de choisir les cas. Garder le corrigé à part.\n'
        'No case, reference, acceptance or authority is included.\n'
        'Aucun cas, référence, accord ou pouvoir inclus.\n').encode()
    out.mkdir()
    for role,files in [('Operator',operator),('Coordinator',admin)]:
        path=out/f'SOVEREIGN-TEST-{role}-v1.zip'
        raw=archive(files)
        path.write_bytes(raw)
        print(sha(raw),path.name)


if __name__=='__main__':
    pack(Path(sys.argv[1]))
