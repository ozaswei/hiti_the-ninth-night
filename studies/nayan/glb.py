"""Compile export.cpp, then run python3 glb.py Nayan.glb to export a single frame."""
import json
import struct
import subprocess
import sys
import numpy as np
buf = subprocess.check_output(["./export"] + sys.argv[2:3])
count, = struct.unpack_from("<I", buf)
verts = np.frombuffer(buf[4:4+36*count], "<f4").reshape(3,count,3)
tris = np.frombuffer(buf[4+36*count:], "<i4").reshape(-1,4)
assert np.isfinite(verts).all()
assert np.allclose(np.linalg.norm(verts[1],axis=1),1)
assert int(tris[:,1:].max()) < count
data = bytearray()
views,access,materials,groups = [],[],[],[]
def add(a, indices=False):
    index=len(views)
    views.append(dict(buffer=0, byteOffset=len(data),byteLength=a.nbytes,target=34963 if indices else 34962))
    data.extend(a.tobytes())
    rec=dict(bufferView=index,componentType=5125 if indices else 5126,count=len(a),type="SCALAR" if indices else "VEC3")
    if index==0:
        rec.update(min=a.min(axis=0).tolist(),max=a.max(axis=0).tolist())
    access.append(rec)
    return index
for x in verts: add(x)
for i,name in enumerate(["Cotton","Skin","Metalwork","Hair","Eyes","Light","Stone","Leather","Hemp","Velvet"]):
    sel=tris[tris[:,0]==i,1:].astype("<u4").ravel()
    if not len(sel): continue
    groups.append(dict(attributes=dict(POSITION=0,NORMAL=1,COLOR_0=2),indices=add(sel,True),material=len(materials)))
    metal=name=="Metalwork"
    mat=dict(name=name,doubleSided=True,pbrMetallicRoughness=dict(metallicFactor=.62 if metal else 0.,roughnessFactor=.33 if metal else .73))
    if name=="Light": mat.update(emissiveFactor=[.38,.18,.038])
    materials.append(mat)
obj=dict(asset=dict(version="2.0",generator="HITI - Nayan character study"),scene=0,scenes=[dict(nodes=[0])],nodes=[dict(mesh=0,name="Nayan Tamrakar",rotation=[0,-.3746065934,0,.9271838546])],meshes=[dict(name="Lamp inspection",primitives=groups)],buffers=[dict(byteLength=len(data))],bufferViews=views,accessors=access,materials=materials)
cfg=json.dumps(obj,separators=(',',':')).encode()
cfg+=b' '*(-len(cfg)%4)
with open(sys.argv[1],"wb") as out:
    out.write(struct.pack("<4s4I",b"glTF",2,28+len(data)+len(cfg),len(cfg),0x4E4F534A))
    out.write(cfg)
    out.write(struct.pack("<2I",len(data),0x004E4942))
    out.write(data)
print(count,"vertices,",len(tris),"triangles")
