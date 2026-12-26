"""Record local command resources including reaped child processes."""
import argparse
from datetime import datetime, timezone
import json
from pathlib import Path
import resource
import subprocess
import time


def main():
    p=argparse.ArgumentParser();p.add_argument('--receipt',required=True);p.add_argument('command',nargs=argparse.REMAINDER)
    a=p.parse_args();command=a.command[1:] if a.command[:1]==['--'] else a.command
    if not command:p.error('command required')
    path=Path(a.receipt).resolve();path.parent.mkdir(parents=True,exist_ok=True)
    started_path=path.with_suffix('.started.json')
    stdout_path=path.with_suffix('.stdout');stderr_path=path.with_suffix('.stderr')
    # An incomplete attempt owns its receipt stem too. Never replace its evidence.
    if any(p.exists() for p in (path,started_path,stdout_path,stderr_path)):
        raise FileExistsError('NEW_RESOURCE_RECEIPT_REQUIRED')
    started=datetime.now(timezone.utc).isoformat();wall=time.monotonic()
    with started_path.open('x') as marker:
        marker.write(json.dumps({'command':command,'started_utc':started,'status':'STARTED_FINAL_RECEIPT_REQUIRED'},sort_keys=True)+'\n')
    before=resource.getrusage(resource.RUSAGE_CHILDREN)
    with stdout_path.open('x') as out,stderr_path.open('x') as err:
        completed=subprocess.run(command,stdout=out,stderr=err)
    after=resource.getrusage(resource.RUSAGE_CHILDREN)
    receipt={'schema':'agi-alpha/overnight022-command-resource/v1','command':command,'started_utc':started,'finished_utc':datetime.now(timezone.utc).isoformat(),'exit_code':completed.returncode,'wall_seconds':time.monotonic()-wall,'children_user_cpu_seconds':after.ru_utime-before.ru_utime,'children_system_cpu_seconds':after.ru_stime-before.ru_stime,'total_measured_command_cpu_seconds':after.ru_utime+after.ru_stime-before.ru_utime-before.ru_stime,'maximum_child_rss_KiB':after.ru_maxrss,'scope':'Reaped local command and descendants; excludes assistant inference, tool transport, external CI, preceding clone/review and unmeasured host billing. Maximum RSS is a kernel high-water mark, not concurrent aggregate memory. No allocation or quota is created by this receipt.'}
    with path.open('x') as final:
        final.write(json.dumps(receipt,indent=2,sort_keys=True)+'\n')
    print(json.dumps(receipt,sort_keys=True));return completed.returncode


if __name__=='__main__':raise SystemExit(main())
