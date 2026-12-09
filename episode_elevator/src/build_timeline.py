import json
vo=json.load(open('vo.json'))
S=[
 ('s00',[('pad',.8),('clip','01'),('pad',.4),('pad',4.6)]),
 ('s01',[('pad',4.5),('clip','02'),('pad',.8),('clip','03a'),('pad',.6),('clip','03b'),('pad',.6),('clip','03c'),('pad',1.2),('clip','03d'),('pad',.7),('clip','03e'),('pad',2.4)]),
 ('s02',[('pad',4.0),('clip','04a'),('pad',2.4),('clip','04b'),('pad',1.0),('clip','04c'),('pad',2.0)]),
 ('s03',[('pad',3.2),('clip','05a'),('pad',1.4),('clip','05b'),('pad',1.2),('clip','05c'),('pad',5.5),('clip','05d'),('pad',2.0)]),
 ('sB',[('pad',4.0),('clip','BA'),('pad',3.0),('clip','BB'),('pad',3.5),('clip','BC'),('pad',6.0)]),
 ('s04',[('pad',3.2),('clip','06a'),('pad',3.0),('clip','06b'),('pad',5.0)]),
 ('s05',[('pad',3.0),('clip','07a'),('pad',2.0),('clip','07b'),('pad',1.2),('clip','07e'),('pad',.8),('clip','07f'),('pad',1.6),('clip','07c'),('pad',3.4),('clip','07d'),('pad',2.0)]),
 ('s06',[('pad',2.0),('clip','08a'),('pad',.8),('clip','08b'),('pad',1.0),('clip','08d'),('pad',1.4),('clip','08e'),('pad',1.6),('clip','08c'),('pad',2.0)]),
 ('s07',[('pad',2.0),('clip','09a'),('pad',2.0),('clip','09b'),('pad',1.6),('clip','09c'),('pad',3.0)]),
 ('s08',[('pad',.5),('clip','10'),('pad',4.0)]),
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
