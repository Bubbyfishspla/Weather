# reads the 4 px square the page draws at the right edge: which state is showing. Plain PNG reading, no packages.
import sys,zlib,struct
d=open(sys.argv[1],'rb').read(); p=8; idat=b''
while p<len(d):
    n,t=struct.unpack('>I4s',d[p:p+8]); b=d[p+8:p+8+n]; p+=12+n
    if t==b'IHDR': w,h,bits,ct=struct.unpack('>IIBB',b[:10])
    if t==b'IDAT': idat+=b
bpp={2:3,6:4}[ct]*(bits//8); raw=zlib.decompress(idat); st=w*bpp+1; prev=bytearray(w*bpp); y1=h//2+5
for y in range(y1+1):
    f=raw[y*st]; r=bytearray(raw[y*st+1:(y+1)*st])
    if f==1:
        for i in range(bpp,len(r)): r[i]=(r[i]+r[i-bpp])&255
    elif f==2:
        r=bytearray((a+b)&255 for a,b in zip(r,prev))
    elif f==3:
        for i in range(len(r)): r[i]=(r[i]+((r[i-bpp] if i>=bpp else 0)+prev[i])//2)&255
    elif f==4:
        for i in range(len(r)):
            a=r[i-bpp] if i>=bpp else 0; b=prev[i]; c=prev[i-bpp] if i>=bpp else 0; q=a+b-c; pa,pb,pc=abs(q-a),abs(q-b),abs(q-c)
            r[i]=(r[i]+(a if pa<=pb and pa<=pc else b if pb<=pc else c))&255
    prev=r
k=(w-5)*bpp; s=bits//8; R,G,B=prev[k],prev[k+s],prev[k+2*s]
if G>200 and B<60: print('%02d'%round(R/12))
