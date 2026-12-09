import json
vo=json.load(open('vo.json'))
S=[
 ('s00',None,[('pad',8.0)]),
 ('s01',None,[('pad',1.2),('clip','01'),('pad',4.2)]),
 ('s02',None,[('pad',5.0),('clip','02'),('pad',2.5)]),
 ('s03',None,[('pad',2.0),('clip','03'),('pad',2.8)]),
 ('s04',None,[('pad',3.0),('clip','04'),('pad',3.0)]),
 ('s05',None,[('pad',2.0),('clip','05'),('pad',2.0)]),
 ('s06','12 HOURS LEFT',[('pad',3.4),('pad',6.5),('clip','06'),('pad',2.2)]),
 ('s07',None,[('pad',2.6),('clip','07a'),('pad',.8),('clip','07b'),('pad',.8),('clip','07c'),('pad',1.4)]),
 ('s08',None,[('pad',.8),('clip','08a'),('pad',.6),('clip','08b'),('pad',.7),('clip','08c'),('pad',1.6)]),
 ('s09',None,[('pad',2.0),('clip','09'),('pad',2.6)]),
 ('s10','2 HOURS LEFT',[('pad',3.4),('pad',1.5),('clip','10a'),('pad',.8),('clip','10b'),('pad',2.8)]),
 ('s11',None,[('pad',3.5),('clip','11'),('pad',2.6)]),
 ('s12','10 MINUTES LEFT',[('pad',3.4),('pad',1.5),('clip','12a'),('pad',1.4),('clip','12b'),('pad',1.2),('clip','12c'),('pad',1.4)]),
 ('s13',None,[('pad',.8),('clip','13a'),('pad',.7),('clip','13b'),('pad',1.1),('clip','13c'),('pad',1.8)]),
 ('s14',None,[('pad',.8),('clip','14a'),('pad',2.8),('clip','14b'),('pad',1.4),('clip','14c'),('pad',3.0)]),
 ('s15',None,[('pad',.8),('clip','15'),('pad',4.5)]),
]
t=0;scenes=[];clips=[]
for sid,card,items in S:
    st=t;loc={}
    for kind,v in items:
        if kind=='pad':t+=v
        else:
            c=vo[v];clips.append({'id':v,'sp':c['sp'],'file':c['file'],'start':round(t,3),'dur':c['dur'],'words':c['words'],'sents':c['sents']})
            loc[v]=[round(t-st,3),round(c['dur'],3),[round(t-st+x,3) for x in c['sents']]];t+=c['dur']
    scenes.append({'id':sid,'start':round(st,3),'dur':round(t-st,3),'card':card,'clips':loc})
json.dump({'scenes':scenes,'clips':clips,'total':round(t,3)},open('timeline.json','w'))
for s in scenes:print(s['id'],s['start'],s['dur'])
print('TOTAL',round(t,1))
