# Ein kleiner Plan nur aus Linien, ohne Bild und ohne Schrift
s=b"1 0 0 RG 3 w 40 40 500 340 re S 0 0 1 RG 100 100 m 400 300 l S 0.2 0.6 0.3 rg 200 80 120 60 re f"
o=[b"<< /Type /Catalog /Pages 2 0 R >>",b"<< /Type /Pages /Count 1 /Kids [3 0 R] >>",b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 421] /Resources << >> /Contents 4 0 R >>",b"<< /Length %d >>\nstream\n"%len(s)+s+b"\nendstream"]
t=b"%PDF-1.4\n";orte=[]
for i,x in enumerate(o,1):orte.append(len(t));t+=b"%d 0 obj\n"%i+x+b"\nendobj\n"
ab=len(t);t+=b"xref\n0 %d\n0000000000 65535 f \n"%(len(o)+1)+b"".join(b"%010d 00000 n \n"%a for a in orte)+b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n"%(len(o)+1,ab)
open('probe/strich.pdf','wb').write(t)
