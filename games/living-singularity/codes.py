import json,sys
from pathlib import Path
from reportlab.graphics.barcode import qrencoder as qr
for lang in ('EN','FR'):
    q=qr.QRCode(None,qr.QRErrorCorrectLevel.M)
    q.addData('https://montrealai.github.io/AGI-Alpha-Invention-Flywheel-Lab/infinite-evolution/living-singularity/index.html?lang='+lang.lower()+'&film=1')
    q.make()
    n=q.getModuleCount()
    matrix=[[int(q.isDark(i,j)) for j in range(n)] for i in range(n)]
    (Path(sys.argv[1])/('qr-'+lang+'.json')).write_text(json.dumps(matrix))
