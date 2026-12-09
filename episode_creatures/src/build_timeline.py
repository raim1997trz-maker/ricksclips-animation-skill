import json
vo=json.load(open('vo.json'))
S=[
 ('s00',[('pad',1.0),('clip','01'),('pad',4.2)]),
 ('s01',[('pad',3.2),('clip','02'),('pad',1.0),('clip','03'),('pad',1.4)]),
 ('c1',[('pad',.6),('clip','1a'),('pad',1.6),('clip','1b'),('pad',1.4),('clip','1c'),('pad',.8),('clip','1d'),('pad',1.0),('clip','1e'),('pad',1.6)]),
 ('c2',[('pad',.6),('clip','2a'),('pad',1.6),('clip','2b'),('pad',.6),('clip','2c'),('pad',.6),('clip','2d'),('pad',.8),('clip','2e'),('pad',.7),('clip','2f'),('pad',.6),('clip','2g'),('pad',.8),('clip','2h'),('pad',1.4)]),
 ('c3',[('pad',.6),('clip','3a'),('pad',1.6),('clip','3b'),('pad',.6),('clip','3c'),('pad',.8),('clip','3d'),('pad',.8),('clip','3e'),('pad',1.6)]),
 ('c4',[('pad',.6),('clip','4a'),('pad',1.6),('clip','4b'),('pad',.8),('clip','4c'),('pad',.8),('clip','4d'),('pad',.8),('clip','4e'),('pad',1.4)]),
 ('c5',[('pad',.6),('clip','5a'),('pad',1.6),('clip','5b'),('pad',.8),('clip','5c'),('pad',.8),('clip','5d'),('pad',1.0),('clip','5e'),('pad',1.4)]),
 ('c6',[('pad',.6),('clip','6a'),('pad',1.6),('clip','6b'),('pad',1.2),('clip','6c'),('pad',1.0),('clip','6d'),('pad',1.4),('clip','6e'),('pad',1.6)]),
 ('c7',[('pad',.6),('clip','7a'),('pad',1.6),('clip','7b'),('pad',.8),('clip','7c'),('pad',.8),('clip','7d'),('pad',1.0),('clip','7e'),('pad',2.6)]),
 ('c8',[('pad',.6),('clip','8a'),('pad',1.6),('clip','8b'),('pad',.6),('clip','8c'),('pad',.6),('clip','8d'),('pad',.6),('clip','8e'),('pad',.6),('clip','8f'),('pad',1.2),('clip','8g'),('pad',1.8)]),
 ('s9',[('pad',1.2),('clip','9a'),('pad',.8),('clip','9b'),('pad',.8),('clip','9c'),('pad',1.0),('clip','9d'),('pad',3.6)]),
]
t=0;scenes=[];clips=[]
for sid,items in S:
    st=t;loc={}
    for kind,v in items:
        if kind=='pad':t+=v
        else:
            c=vo[v];clips.append({'id':v,'sp':c['sp'],'file':c['file'],'start':round(t,3),'dur':c['dur'],'words':c['words'],'sents':c['sents']})
            loc[v]=[round(t-st,3),round(c['dur'],3),[round(t-st+x,3) for x in c['sents']]];t+=c['dur']
    scenes.append({'id':sid,'start':round(st,3),'dur':round(t-st,3),'card':None,'clips':loc})
json.dump({'scenes':scenes,'clips':clips,'total':round(t,3)},open('timeline.json','w'))
for s in scenes:print(s['id'],s['start'],s['dur'],{k:[v[0],[round(x,2) for x in v[2]]] for k,v in s['clips'].items()})
print('TOTAL',round(t,1))
