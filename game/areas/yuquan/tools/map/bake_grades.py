"""Reconstruct local grades over the original SRTM relief, from game/.

python -m pip install numpy scipy shapely
python areas/yuquan/tools/map/bake_grades.py
No network requests. Input relief.json comes from bake_relief.py. xy here
are horizontal coordinates in metres (game X,Z). Offsets relative to the
low north-east corner, not surveyed elevations or construction drawings.
"""
from pathlib import Path
import json, base64
import numpy as np
import shapely as sh
from scipy import ndimage as ndi, sparse as sp
from scipy.sparse.linalg import spsolve

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'src/data'
features = json.loads((DATA/'yuquan.json').read_text(encoding='utf8'))
terrain = json.loads((DATA/'relief.json').read_text(encoding='utf8'))
step = 3
x0, x1, z0, z1 = -552, 972, -702, 222
xs, zs = np.arange(x0,x1+1,step), np.arange(z0,z1+1,step)
X,Z = np.meshgrid(xs,zs)
h,w = X.shape
row = np.arange(w*h, dtype=np.int32).reshape(h,w)
west_offset = 17.4

# Estimated road and plaza heights. Broad intervals follow the lower
# neighbourhood of the radar surface. Narrow changes (e.g. stairs) are
# controlled separately to avoid washing them out with 30 m measurements.
control = [
    # East entrance and the two flanks of the main lawn.
    (0,27,2.05), (0,-21,2.05), (0,-75,3.05), (0,-117,4.04),
    (0,-179,5.68), (0,-244,7.42), (0,-278,8.09),
    (0,-322,9.33), (0,-379,11.29), (0,-449,12.86),
    (0,-498,14.18), (0,-574,15.32), (0,-638,16.19),
    (113,-529,15.27), (86,-655,17.26),
    # Across the campus from the north gate to the south gate.
    (847,-401,.49),(784,-404,1.36),(708,-404,2.22),(637,-397,3.52),
    (540,-394,5.27),(455,-389,6.12),(385,-386,7.48),(311,-381,8.72),
    (164,-380,10.02), (60,-380,10.93),(-105,-382,12.11),(-243,-382,13.58),
    (-340,-382,14.41),(-415,-381,14.74),
    # Level sports facilities, dorms and the climb from Shuren Road.
    (463,12,.68),(462,-100,1.23),(461,-134,1.76),(462,-200,2.41),
    (460,-265,3.17),(457,-312,4.35),
    (455,-430,7.68),(455,-443,7.68),(451,-467,11.76),
    (615,-447,6.28),(619,-526,10.69),(695,-528,7.04),
    (337,-437,10.46),(335,-511,14.56),(346,-563,16.49),
    (606,-293,2.58),(706,-292,1.75),(317,-242,3.94),(390,-263,3.49),
    (194,-177,4.55),(176,-268,5.75),(260,-352,7.93),
    (212,-41,1.46),(301,10,1.07),(70,46,1.83),(213,38,1.36),
    # South and western edge. The mountain relief continues on this datum.
    (-392,-28,4.02),(-365,-122,6.12),(-350,-242,9.51),(-263,-244,9.33),
    (-148,-238,8.67),(-167,-115,5.07),(-248,-536,16.43),
    (-198,-589,17.12),(-411,-470,16.16),(-100,-578,16.04),
    (90,-720,west_offset),(815,22,.44),(815,-151,.54),(882,-549,.33)
]
def prior():
    raw=np.asarray(terrain['samples'],float).reshape(terrain['depth'],terrain['width'])
    p=ndi.map_coordinates(raw,[(Z-terrain['z'])/terrain['step'],(X-terrain['x'])/terrain['step']],order=1)
    # Suppress short canopy / rooftop spikes and cap the background contribution
    # where the mountain surface in relief.ts starts to come into play.
    q=ndi.percentile_filter(p,26,size=15)
    q=ndi.gaussian_filter(q,10)
    base=np.clip(q-11.6,.52,west_offset)
    # The foothill datum stays low in the far north by Xixi Road.
    west=np.clip((-Z-559)/135,0,1)
    left=np.clip((874-X)/179,0,1)
    base=base*(1-west)+np.maximum(.48,left*west_offset)*west
    return base

# Keep buildings, sports fields, water and monumental stairs level. Cells
# touched by the same slab share one unknown, never an independently
# rounded offset per vertex. A narrow lane can still run between two slabs.
def pads():
    for b in features['buildings']:
        if b['id']==555050871: continue
        poly=sh.make_valid(sh.Polygon(b['p']))
        if poly.is_empty or poly.bounds[1] < -684: continue
        yield str(b['id']),poly.buffer(.58)
    sites=features['sites']
    for name in ('court','swim','track','shuren','tennis','xishan','basketball',
                 'southTennis','dormPitch','westPond','poolIsland',
                 'libraryNorth','librarySouth','gateSquare','adjacentTrack'):
        yield name,sh.Polygon(sites[name]['p']).buffer(.81)
    for name,x,z,u,v in [
        ('west_lab',-226,-701,-58,-635),
        ('qingzhiwu_e',-439,-380,-414,-334),('qingzhiwu_m',-444.3,-399,-427,-385),
        ('qingzhiwu_w',-448,-447,-421,-401),('qingzhiwu_end',-431,-478,-417,-451),
        ('qingzhiwu_corner',-445,-335,-429,-319.6),
        ('dorm_8_landing',417,-472,488,-461.95),
        ('main_gate',-25,-16,25,21),('flag',-6,-130,6,-122),
        ('terrace',-18,-290,19,-259),('bronze',-5,-455,7,-444),
        ('library',-36,-516,39,-497),('short_pool',187,-29,282,-4),
        ('clinic_lobby',589,-307,628,-296),('market',596,-437,682.7,-407.5),
        ('courier',685,-427,726,-411.5),('qiyuan',382,-262,400,-243),
        ('pavilion',87,-556,108,-534),('summer',225,-368,236,-357),
        ('gym',233,-356,282,-342),('track_stand',168,-248,216,-223),
        ('swing',-108,-487,-102,-475),('qiushi',-344,-251,-322,-238),
        ('huanggong',50,53,173,103),('crossing',445,-6,483,15),
        ('small_bridge',292,-7,313,13),('north_gate',824,-411,846,-395),
        ('south_gate',-424,-394,-398,-372),('west_gate',-207,-602,-189,-584)
    ]:
        yield name,sh.box(x,z,u,v)

def constraints():
    links=[]
    indices={}
    for label,poly in pads():
        a,b,c,d=poly.bounds
        i,j=max(0,int((a-x0)//3)),max(0,int((b-z0)//3))
        m,n=min(w-1,int((c-x0)//3)+1),min(h-1,int((d-z0)//3)+1)
        if m<=i or n<=j: continue
        x,z=X[j:n,i:m].ravel(),Z[j:n,i:m].ravel()
        ids=row[j:n,i:m].ravel()
        sh.prepare(poly)
        ids=ids[sh.intersects(poly,sh.box(x,z,x+step,z+step))]
        if not len(ids): continue
        all_ids=np.unique((ids[:,None]+[0,1,w,w+1]).ravel())
        links.append(np.array([np.full_like(all_ids,all_ids[0]),all_ids]))
        indices[label]=all_ids[0]
    a,b=np.hstack(links)
    graph=sp.csr_matrix((np.ones(len(a)),(a,b)),shape=(h*w,h*w))
    count,group=sp.csgraph.connected_components(graph,directed=False)
    return group.reshape(h,w),count,{k:group[i] for k,i in indices.items()}

def road_weights():
    mask=np.zeros_like(X,dtype=bool)
    for r in features['roads']:
        if r['w']<4 or len(r['p'])<2: continue
        line=sh.LineString(r['p']).buffer(r['w']*.5+.89)
        a,b,c,d=line.bounds
        i,j=max(0,int((a-x0)//3)),max(0,int((b-z0)//3))
        m,n=min(w,int((c-x0)//3)+1),min(h,int((d-z0)//3)+1)
        if i>=m or j>=n: continue
        mask[j:n,i:m]|=sh.contains_xy(line,X[j:n,i:m],Z[j:n,i:m])
    return ndi.gaussian_filter(mask.astype(float),1.07)

def road_sections(group, count):
    # Fit a gently cambered cross-section to through streets. The centre
    # line is allowed to climb while the opposing verges stay close in
    # height, even between buildings on different terraces.
    left=[];right=[];weight=[]
    for r in features['roads']:
        if r['w']<4.48: continue
        for a,b in zip(r['p'],r['p'][1:]):
            a,b=np.array(a),np.array(b)
            length=np.linalg.norm(b-a)
            if length<.1: continue
            major=r['w']>=8 or r['name']=='智泉路'
            shift=np.array([b[1]-a[1],a[0]-b[0]])/length*(r['w']*.41 if r['id']!=340656385 else 2.31)
            for t in np.arange(0,length,2.5):
                p=a+(b-a)*(t/length)
                if not(x0+13<p[0]<x1-13 and z0+11<p[1]<z1-13):continue
                for s in (-1,1):
                    left.append(p)
                    right.append(p+shift*s)
                    weight.append(12 if major else 5)
    for i,j in [(468226927,468226928),(554475690,554475693),(523957347,554475700)]:
        a,b=[sh.LineString(next(r['p'] for r in features['roads'] if r['id']==k)) for k in (i,j)]
        for d in np.arange(2,a.length,2.7):
            u=a.interpolate(d)
            v=b.interpolate(b.project(u))
            if u.distance(v)<25:
                left.append([u.x,u.y]);right.append([v.x,v.y]);weight.append(11)
    def sample(pts):
        pts=(np.array(pts)-[x0,z0])/step
        i,j=pts.astype(int).T
        a,b=pts.T-[i,j]
        k=np.stack([group[j,i],group[j+1,i+1],group[j,i+1],group[j+1,i]])
        basis=np.stack([1-np.maximum(a,b),np.minimum(a,b),np.maximum(a-b,0),np.maximum(b-a,0)])
        return sp.coo_matrix(((basis*weight).ravel(),(np.tile(np.arange(len(pts)),4),k.ravel())),
            shape=(len(pts),count)).tocsr()
    return sample(left)-sample(right)

def solve():
    group,count,labels=constraints()
    weights=road_weights()
    bg=prior()
    # Minimise surface bending + local slope + departure from the radar
    # prior. Penalise bending / crossfall more along rideable roads.
    cols=np.arange(h*w)
    pick=sp.csr_matrix((np.ones(h*w),(cols,group.ravel())),shape=(h*w,count))
    def op(keys,coeff,scale):
        ids=np.array([group[s].ravel() for s in keys])
        return sp.coo_matrix((np.multiply.outer(coeff,np.asarray(scale).ravel()).ravel(),
            (np.tile(np.arange(ids.shape[1]),len(coeff)),ids.ravel())),shape=(ids.shape[1],count)).tocsr()
    dx,dz=np.s_[:,1:],np.s_[1:,:]
    reg=1.37+weights*1.24
    matrices=[road_sections(group,count),op([dx,np.s_[:,:-1]],[1,-1],reg[dx]),
        op([dz,np.s_[:-1,:]],[1,-1],reg[dz]),
        op([np.s_[:,2:],np.s_[:,1:-1],np.s_[:,:-2]],[1,-2,1],4.1+8*weights[:,1:-1]),
        op([np.s_[2:,:],np.s_[1:-1,:],np.s_[:-2,:]],[1,-2,1],4.1+8*weights[1:-1,:]),
        op([np.s_[1:,1:],np.s_[1:,:-1],np.s_[:-1,1:],np.s_[:-1,:-1]],
            [1,-1,-1,1],5.8+8*weights[1:,1:])]
    fit=np.full(h*w,.0026)
    rhs=bg.ravel()*fit
    for x,z,y in control:
        i=int(round((x-x0)/3));j=max(0,int(round((z-z0)/3)))
        k=j*w+i
        alpha=4800. if (x,z) in ((451,-467),(455,-443)) else 112.
        fit[k]+=alpha
        rhs[k]+=alpha*y
    cross=sorted([(x,y) for x,z,y in control if -405<=z<=-380 and x!=0])
    for r in features['roads']:
        if r['name'] not in ('智泉路','树人路'): continue
        line=sh.LineString(r['p'])
        for s in np.arange(0,line.length,4.5):
            u=line.interpolate(s)
            k=round((u.y-z0)/step)*w+round((u.x-x0)/step)
            if r['name']=='智泉路':
                val=np.interp(u.x,*zip(*cross))
            else:
                val=.9-.00715*u.y
            fit[k]+=6.9
            rhs[k]+=6.9*val
    fit[:w]+=115
    rhs[:w]+=115*bg[0]
    D=sp.vstack(matrices,format='csr')
    A=D.T@D+pick.T@sp.diags(fit)@pick
    result=spsolve(A.tocsc(),pick.T@rhs)
    grid=result[group]
    for _ in range(3):
        # Local reweighting spreads abrupt ramps partly into their
        # approaches. Keep the grass bank by dormitory 8 deliberately steep.
        terms=[]
        for s,t in [(dx,np.s_[:,:-1]),(dz,np.s_[:-1,:])]:
            strength=np.clip(weights*2.1-.12,0,1)
            target=.163-.098*strength
            strength[(Z<-443)&(Z>-464)&(X>410)&(X<490)]=0
            jump=np.abs(grid[s]-grid[t])/step
            strength=strength[s]*(np.maximum(0,jump/target[s]-1)**.6)*8.2
            active=strength>.01
            a,b=group[s][active],group[t][active]
            weights_now=strength[active]
            terms.append(sp.csr_matrix((np.r_[weights_now,-weights_now],
                (np.tile(np.arange(len(a)),2),np.r_[a,b])),shape=(len(a),count)))
        penalty=sp.vstack(terms)
        A=A+penalty.T@penalty
        result=spsolve(A.tocsc(),pick.T@rhs)
        grid=result[group]
    grid[:1,:]=bg[:1,:]
    # Snap complete pad groups where the coarser hillside grid begins.
    west=group[(Z<=-633)&(X>=-228)&(X<=-54)]
    grid[np.isin(group,np.unique(west))]=west_offset
    # Cut the shallow trench occupied by the straight flight from the
    # basketball court to dorm 8. Keep the two adjoining level pads intact.
    L = (456-x0)//step
    yb,yt = grid[(-447-z0)//step,L],grid[(-459-z0)//step,L]
    for z in (-456,-453,-450):
        row=grid[(z-z0)//step,L-1:L+2]
        np.minimum(row,yb+(yt-yb)*(-447-z)/11.4-.09,out=row)
    # The aerial outline of the table tennis hall extends towards the canal
    # beyond the old 15 m map rectangle. Keep only the extra apron level
    # with the existing slab and retain the fall of the path to the gate.
    strip=(X>=495)&(X<=582)&(Z==3)
    grid[strip]=grid[(-6-z0)//step,(537-x0)//step]
    # The small projection at the back of the Zhiquan gallery is outside
    # the original OSM polygon. Match the slab at both corners of each
    # affected terrain triangle. Blend the bank back to the unmodified road
    # at z=-522 instead of changing the campus-wide elevation constraints.
    level = grid[(-501-z0)//step,(168-x0)//step]
    road = grid[(-522-z0)//step,:]
    blend = np.clip(np.minimum(xs-147,189-xs)/9,0.,1.)
    for z in range(-519,-506,step):
        slope = level + (road-level)*max(0,(-510-z)/12)
        strip = grid[(z-z0)//step,:]
        strip += (slope-strip)*blend
    # Only level the three-storey optical works' gallery and the return
    # landings beside it. The back wall is cut into the slope. Preserve
    # Chongde Road and the long downhill alley along the factory exactly.
    def apron(axis,lo,hi,fall):
        return np.clip(1-np.maximum(0,np.maximum(lo-axis,axis-hi))/fall,0.,1.)
    landing = grid[(-87-z0)//step,(-210-x0)//step]
    weight = apron(X,-222,-195,18)*apron(Z,-96,-87,15)
    grid += (landing-grid)*weight
    return grid,labels,group

def write(grid):
    # Integer 5 mm units keep neighbouring stripes coincident. Precision
    # here is for the renderer only, not the accuracy of the DEM.
    raw=np.rint(grid*200).astype('<i2')
    encoded=base64.b64encode(raw.tobytes()).decode('ascii')
    payload=dict(x=x0,z=z0,step=step,width=w,depth=h,scale=.005,west=west_offset,heights=encoded)
    (DATA/'levels.json').write_text(json.dumps(payload,separators=(',',':')),encoding='utf8')

if __name__=='__main__':
    grid,labels,group=solve()
    write(grid)
    print('offset range',round(grid.min(),3),round(grid.max(),3))
    for key in sorted(set(labels.values())):
        names=[name for name,v in labels.items() if v==key]
        if len(names)>=4: print('pad',round(grid[group==key][0],2),*names)
    for x,z,target in control:
        actual=grid[max(0,round((z-z0)/3)),round((x-x0)/3)]
        if abs(actual-target)>.66: print('adjusted',x,z,round(actual,2),target)
    print('8th dorm and court',[(z,round(grid[(z-z0)//3,(456-x0)//3],2)) for z in range(-471,-435,3)])
