"""Exact-source operator-only package input acquisition qualification.
No credentials or owner account are read. All markers are authored nonsecrets.
The baseline negative verdict is retained separately from repair qualification.
"""
import hashlib
import json
import os
from pathlib import Path
import resource
import shutil
import subprocess
import sys
import tempfile
import time
from zipfile import ZipFile

PIN = "1ba94fa6607a92cf1b1206134604539ebbd4ad7e"
OLD = """                if p.stat().st_nlink != 1:raise ValueError('PUBLIC_PACKAGE_LINKED_FILE_REFUSED')
                z.write(p,p.relative_to(output).as_posix())
"""
NEW = """                # Acquire the exact checked object, not a second pathname open.
                import stat
                before=p.lstat()
                if not stat.S_ISREG(before.st_mode) or before.st_nlink!=1:
                    raise ValueError('PUBLIC_PACKAGE_LINKED_FILE_REFUSED')
                fd=os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK)
                with os.fdopen(fd,'rb') as stream:
                    acquired=os.fstat(stream.fileno())
                    fingerprint=lambda s:(s.st_dev,s.st_ino,s.st_mode,s.st_nlink,s.st_size,s.st_mtime_ns,s.st_ctime_ns)
                    if fingerprint(acquired)!=fingerprint(before):
                        raise ValueError('PUBLIC_PACKAGE_INPUT_CHANGED')
                    info=zipfile.ZipInfo(p.relative_to(output).as_posix())
                    info.compress_type=zipfile.ZIP_DEFLATED
                    info.external_attr=0o100600<<16
                    with z.open(info,'w',force_zip64=True) as member:
                        shutil.copyfileobj(stream,member,1024*1024)
                    if fingerprint(os.fstat(stream.fileno()))!=fingerprint(acquired):
                        raise ValueError('PUBLIC_PACKAGE_INPUT_CHANGED')
"""
# The hook targets only the authored marker, directly before native byte
# acquisition; it never reads a key or modifies the financial verifier.
DRIVER = r'''
import os, sys, zipfile
from pathlib import Path
sys.path.insert(0,sys.argv[1])
from connected_enterprise import runner
root, archive, kind = Path(sys.argv[2]),Path(sys.argv[3]),sys.argv[4]
marker=root/'authored-public-marker.txt'
excluded=root/'authored-excluded-marker.sqlite'
swapped=False
def replace(path):
    global swapped
    if not swapped and Path(path)==marker:
        swapped=True
        marker.unlink()
        if kind=='symlink':
            marker.symlink_to(excluded)
        else:
            os.link(excluded,marker)
        print('AUTHORED_MARKER_REPLACED',file=sys.stderr,flush=True)
original_write=zipfile.ZipFile.write
def write(self,filename,*args,**kwargs):
    replace(filename)
    return original_write(self,filename,*args,**kwargs)
original_open=os.open
def acquire(path,*args,**kwargs):
    if not isinstance(path,int):
        replace(path)
    return original_open(path,*args,**kwargs)
zipfile.ZipFile.write=write
os.open=acquire
try:
    result=runner.package(root,archive)
    print(__import__('json').dumps(result))
finally:
    if not swapped: raise AssertionError('REGISTERED_ACQUISITION_SEAM_NOT_EXERCISED')
'''
sha=lambda b:hashlib.sha256(b).hexdigest()
blob=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()

def main():
    root=Path(sys.argv[1]).resolve()
    runner=root/'connected_enterprise/runner.py'
    original=runner.read_bytes()
    assert blob(original)==PIN
    source=original.decode()
    assert source.count(OLD)==1
    corrected=source.replace(OLD,NEW,1)
    assert corrected.replace(NEW,OLD,1)==source
    report={'schema':'agi-alpha/operator324-package-acquisition/v1',
            'candidate_commit':'53c31df89c57741b315c2d102b18f0e1e9094434',
            'original_blob':PIN,'corrected_sha256':sha(corrected.encode()),
            'cases':[],'actual_billing':None,'accepted':False}
    start=time.monotonic(); cpu=time.process_time()
    initial=resource.getrusage(resource.RUSAGE_CHILDREN)
    def invoke(label,argv,cwd):
        t=time.monotonic(); b=resource.getrusage(resource.RUSAGE_CHILDREN)
        p=subprocess.run(argv,cwd=cwd,capture_output=True,
            env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
        a=resource.getrusage(resource.RUSAGE_CHILDREN)
        row={'label':label,'exit':p.returncode,'stdout_sha256':sha(p.stdout),
            'stderr_sha256':sha(p.stderr),'wall_seconds':time.monotonic()-t,
            'waited_child_cpu_seconds':a.ru_utime+a.ru_stime-b.ru_utime-b.ru_stime}
        report['cases'].append(row)
        print(json.dumps(row,sort_keys=True),flush=True)
        return p,row
    def cli(label,*args,cwd=root):
        p,row=invoke(label,[sys.executable,'-B','-m','connected_enterprise',*map(str,args)],cwd)
        if p.returncode:
            raise AssertionError(label+' exit '+str(p.returncode))
        return json.loads(p.stdout)
    try:
        with tempfile.TemporaryDirectory(prefix='operator324-') as td:
            temp=Path(td)
            for phase in ('original','corrected'):
                if phase=='corrected':
                    runner.write_bytes(corrected.encode())
                private=temp/(phase+'-fixture')
                archive=temp/(phase+'-ordinary.zip')
                public=temp/(phase+'-public')
                cli(phase+'-native-smoke','run','--smoke','--output',private)
                cli(phase+'-ordinary-package','package','--output',private,'--archive',archive)
                with ZipFile(archive) as z:
                    assert z.testzip() is None
                    assert not any('.sqlite' in n or n.endswith('.adaptive-simulation-key') for n in z.namelist())
                    z.extractall(public)
                assert cli(phase+'-independent-audit','audit','--output',public,cwd=public/'source')['accepted']
                # Further work is exclusively on already-public copies.
                for kind in ('symlink','hardlink'):
                    dest=temp/(phase+'-'+kind)
                    shutil.copytree(public,dest)
                    (dest/'authored-public-marker.txt').write_bytes(b'AUTHORED_PUBLIC_NONSECRET')
                    excluded=b'AUTHORED_EXCLUDED_NONSECRET'
                    (dest/'authored-excluded-marker.sqlite').write_bytes(excluded)
                    out=temp/(phase+'-'+kind+'.zip')
                    p,row=invoke(phase+'-'+kind,[sys.executable,'-I','-B','-c',DRIVER,
                              str(root),str(dest),str(out),kind],root)
                    assert b'AUTHORED_MARKER_REPLACED' in p.stderr
                    if phase=='original':
                        # Preserve the observed actual baseline verdict, including
                        # a legitimate refusal if the suspected weakness is absent.
                        if p.returncode==0:
                            with ZipFile(out) as z:
                                exposed=z.read('authored-public-marker.txt')==excluded
                            row['privacy_verdict']='FAILED' if exposed else 'PASS'
                            row['excluded_marker_published']=exposed
                        else:
                            assert not out.exists()
                            row['privacy_verdict']='PASS'
                    else:
                        row['privacy_verdict']='PASS' if p.returncode!=0 and not out.exists() else 'FAILED'
                        assert row['privacy_verdict']=='PASS'
                        assert not list(temp.glob('.connected-package-*'))
            report['accepted']=True
    finally:
        runner.write_bytes(original)
        assert runner.read_bytes()==original
        a=resource.getrusage(resource.RUSAGE_CHILDREN)
        report.update(wall_seconds=time.monotonic()-start,self_cpu_seconds=time.process_time()-cpu,
                      waited_child_cpu_seconds=a.ru_utime+a.ru_stime-initial.ru_utime-initial.ru_stime)
        print(json.dumps(report,sort_keys=True),flush=True)

if __name__=='__main__':
    main()
