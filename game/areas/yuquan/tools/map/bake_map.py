"""Turn two public OSM map extracts into the offline campus mesh input.

Run from game/. No dependency outside the Python standard library.
Node metadata, users, addresses and non-geometric objects aren't retained.
"""
from pathlib import Path
import xml.etree.ElementTree as ET
import math, json
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parents[2]
DATA = ROOT / 'src/data'
REF = ROOT.parents[1] / 'reference'
ORIGIN = (120.120742, 30.2636136)
METRES = (96221, 110862)
AXIS = math.radians(20.1)
# Local axes follow the two long sides of the teaching lawn.
def project(node):
    e = (float(node.get('lon'))-ORIGIN[0])*METRES[0]
    n = (float(node.get('lat'))-ORIGIN[1])*METRES[1]
    a = AXIS
    return [round(e*math.sin(a)+n*math.cos(a),1),round(e*math.cos(a)-n*math.sin(a),1)]

def inside(x,z,poly):
    odd = False
    for (a,b),(c,d) in zip(poly,poly[1:]):
        if (b>z)!=(d>z) and x<(c-a)*(z-b)/(d-b)+a:
            odd = not odd
    return odd

# Explicit, stable identities for detached campus artwork and landscaped grounds.
# Keep source identifiers to distinguish surveyed geometry from artistic detail.
SITE_NODES = dict(zhu=14144103785, qiushi=14144103786, unity=14144103787,
    ascent=14144103788, westward=13236576316, family=13256116090,
    infinity=13256116091, xinqiao=5356012204, xiaoqiao=5356012208,
    south=5356012213, west=5356012214, north=5139884937,
    gateIn=5356012209, gateSide=5356012210, gateOut=5356012211,
    bridgeIn=5356012205, bridgeOut=5356012206,
    trailHead=3474898384, ridge=1519535880, qin=4943748103,
    laoheshan=5580634140, qinPeak=6021185475, yanqing=14058584573,
    cedar=14144012858, tenA=14236063350, tenB=14236063351, tenC=14236063352,
    tenD=14236063353, tenE=14236063354, tenF=14236063355,
    eastSport=14236063349,fieldEastA=14236063356,fieldEastB=14236063357,
    foodFour=13236599179,xiaolehui=5447849913,club=12989707911,
    coffee=13303018113,lecture=13303018119,trailGate=5122377022,
    oneTea=5980820076,fruit=5980820335,tmarket=5980820336,sashimi=5980820338,pharmacy=5980820332)
SITE_WAYS = dict(gate=529027093, monument=681615266, fountain=529027100,
    fei=1393249571, court=252081367, swim=340279991, track=554475695,
    field=494814572, shuren=515866870, tennis=526831022, xishan=529027107,
    basketball=529027114, southTennis=529027111, dormPitch=529027096,
    libraryCourt=494814575, theatreCourt=529020724, stands=555050871,
    libraryNorth=494814576, librarySouth=494814577, westPond=525375063,
    entranceLawn=529027101, eastLawn=494814573, westLawn=526831016,
    poolIsland=526831015, libraryLawn=526831014, qiushiLawn=529027104,
    garden=529027106, northLawn=526831009, hill=494814579,
    lanePark=467557378, dormPark=529027108, gateSquare=1558879148,
    adjacentSchool=526834641, adjacentTrack=591296350, adjacentField=591296349, clinic=252081342)
anchors = {}

def centroid(p):
    # Signed-area centroid. The last vertex repeats the first in a closed OSM way.
    assert p[0] == p[-1]
    area = cx = cz = 0
    for (x,z),(u,v) in zip(p,p[1:]):
        cross = x*v-z*u
        cx += (x+u)*cross
        cz += (z+v)*cross
        area += cross
    return round(cx/(3*area),2),round(cz/(3*area),2)

def sites(ways):
    out = {}
    for slug,key in SITE_NODES.items():
        x,z,name = anchors[key]
        out[slug] = dict(source='node/'+str(key),x=x,z=z,name=name,p=[])
    for slug,key in SITE_WAYS.items():
        tags,p = ways[key]
        x,z = centroid(p)
        out[slug] = dict(source='way/'+str(key),x=x,z=z,name=tags.get('name',''),p=p[:-1])
    return out

def read():
    REF.mkdir(exist_ok=True)
    ways = {}
    for name,bbox in [('yuquan','120.1135,30.2553,120.1320,30.2699'),('north','120.1105,30.2635,120.1280,30.2741')]:
        path = REF/(name+'.osm')
        if not path.exists():
            url = 'https://api.openstreetmap.org/api/0.6/map?bbox='+bbox
            path.write_bytes(urlopen(Request(url,headers={'User-Agent':'Yuquan campus game reference/1.0'})).read())
        doc = ET.parse(path).getroot()
        nodes = {n.get('id'):project(n) for n in doc.findall('node')}
        for n in doc.findall('node'):
            key = int(n.get('id'))
            if key in SITE_NODES.values():
                name = next((t.get('v') for t in n.findall('tag') if t.get('k')=='name'),'')
                anchors[key] = (*nodes[str(key)],name)
        for w in doc.findall('way'):
            t = {a.get('k'):a.get('v') for a in w.findall('tag')}
            p = [nodes[n.get('ref')] for n in w.findall('nd')]
            ways[int(w.get('id'))] = t, [v for j,v in enumerate(p) if not j or p[j-1]!=v]
    return ways

def build(ways):
    features = {'credit':'© OpenStreetMap contributors · https://www.openstreetmap.org/copyright',
        'license':'https://opendatacommons.org/licenses/odbl/1-0/','buildings':[], 'roads':[], 'water':[],
        'boundary':ways[28907128][1], 'sites':sites(ways), 'stream':ways[30411665][1],
        'walls':[dict(id=key,p=ways[key][1]) for key in (1551732329,1551732328,1551732327,1551732326,1551732325)]}
    # Include the signed walk from the west end of campus to the ridge, plus its branches.
    ridge_paths = (587415790,587423837,603888830,1125229043,1125854257,1024575721,1024575722)
    for key,(t,p) in sorted(ways.items()):
        if key in ridge_paths:
            section = [q for q in p if -1104 < q[1] and -460 < q[0] < 900]
            if len(section)>1:
                features['roads'].append(dict(id=key,name=t.get('name',''),kind=t['highway'],p=section,w=2.1 if key==587415790 else 1.67))
            continue
        if not any(-540<x<943 and -836<z<195 for x,z in p) or len(p)<2:continue
        x=sum(v[0] for v in p)/len(p)
        z=sum(v[1] for v in p)/len(p)
        campus=inside(x,z,features['boundary'])
        name = t.get('name','').split('（')[0] if campus else ''
        # 46 in the ZJU plan. The OSM polygon is the entire site, not a block.
        # Fit the open court and wings approximately inside that boundary.
        if key==252081342:
            assert campus and p[0]==p[-1] and len(p)==5
            def clinic(u,d):
                return [round((1-d)*((1-u)*a+u*b)+d*((1-u)*c+u*e),2)
                    for a,b,c,e in zip(p[2],p[1],p[3],p[0])]
            walls=[(.02,.99),(.82,.99),(.82,.81),(.925,.81),(.925,.425),(.99,.425),(.99,.013),
                (.702,.013),(.702,.781),(.208,.781),(.208,.352),(.353,.352),(.353,.462),(.607,.462),
                (.607,.008),(.211,.008),(.211,.153),(.021,.153)]
            features['buildings'].append(dict(id=key,name='玉泉校医院',p=[clinic(*q) for q in walls],
                source='ZJU Yuquan plan #46 inside way/252081342',levels=3,campus=True,kind='clinic'))
            continue
        if key==196956259:
            # The school plan (#44) shows the central service courtyard.
            hole=[[601.5,-263.7],[602.1,-246.1],[620.6,-246.8],[620.1,-264.3]]
            assert all(inside(x,z,p) for x,z in hole)
            features['buildings'].append(dict(id=key,name='四食堂',p=p[:-1],
                source='way/196956259 + estimated court (plan #44)',courtyard=hole,
                levels=2,campus=True,kind='canteen'))
            continue
        # Campus Logistics Guide, shop and post. Retain the original way IDs.
        if key==529015032:name='求是生活启园店'
        if key==541829401:name='浙江大学邮递服务站'
        if key==529027115:name='求是生活玉泉店'
        if key==541829403:name='瑞幸咖啡'
        if key==255607737:name='第八教学大楼'
        if key==255607738:name='图书馆'
        if key==30411681:name='第十八教学楼'
        # Unnamed OSM footprints matched to nos. 28 and 29 in the ZJU Yuquan plan.
        if key in (526831006,526831007,526831008,526831010,526831013):name='智泉大楼'
        if key==526831011:name='科工楼'
        # The logistics building is an OSM multipolygon (relation 57184).
        # Its untagged outer and inner members used to be discarded as empty land.
        if key==28907122:
            inner=ways[28907123][1]
            assert campus and p[0]==p[-1] and inner[0]==inner[-1] and len(p)==len(inner)==5
            assert all(inside(x,z,p) for x,z in inner)
            features['buildings'].append(dict(id=key,name='浙大后勤集团',p=p[:-1],
                courtyard=[inner[0],*inner[-2:0:-1]],source='relation/57184',
                levels=0,campus=True,kind='office'))
            continue
        if t.get('building','no') not in ['no','construction','stadium'] and p[0]==p[-1] and len(p)>3:
            if key in (970028320,526834642,1393249571,970028318):continue
            if not campus and not(-470<x<970 and -750<z<159):continue
            if x>=885 and (t['building']!='apartments' and key not in (1010987046,633586843)):continue
            if key==633586843:name='庆丰公寓沿街商铺'
            if key==1010987046:name='古荡站 C 口'
            if key in (633586839,633586841):name='庆丰公寓'
            if x>620 and z>5 and z<60:continue
            floors = int(t['building:levels']) if t.get('building:levels','').isdigit() else 0
            features['buildings'].append(dict(id=key,name=name,p=p[:-1],levels=floors,campus=campus,kind=t['building']))
        elif key in (494814576,494814577,525375063):
            features['water'].append(p[:-1])
        elif 'highway' in t and t.get('area')!='yes' and key not in (494814575,529020724):
            if not any(-490<i<939 and -760<j<140 for i,j in p):continue
            if key==1071399150:continue  # Stairs within the station pavilion.
            if t.get('tunnel')=='yes':continue
            kind=t.get('highway')
            width={'service':5.6,'residential':8.4,'unclassified':6.8,'secondary':14,'primary':17,'tertiary':13,
                   'footway':2.8,'path':2.2,'pedestrian':4.2,'steps':2.8,'cycleway':3}.get(kind)
            if not width:continue
            if key==138576175:width=2.39
            if key in [468226927,468226928]:width=6.5
            if key in [468226915,468226916,255607735,468226921,468226923,554475680,581615327,555050873,555050874,468226925]:width=9
            if key in [554475690,554475693,523957347,554475700]:width=4.7
            if key in [468226917,468226919,468226920,1408201220,1408201221]:width=8
            if key in [529027102,529027103]:width=3.8
            features['roads'].append(dict(id=key,name=t.get('name',''),kind=kind,p=p,w=width))
    return features

if __name__=='__main__':
    data=build(read())
    DATA.mkdir(parents=True,exist_ok=True)
    (DATA/'yuquan.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(len(data['buildings']),'building footprints,',len(data['roads']),'ways,',len(data['sites']),'georeferenced features')
