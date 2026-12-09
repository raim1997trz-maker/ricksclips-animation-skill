import json
vo=json.load(open('vo.json'))
S=[
 ('s00',[('pad',.8),('clip','01'),('pad',.4),('pad',4.6)]),
 ('s01',[('pad',4.5),('clip','02'),('pad',2.0),('clip','03'),('pad',2.6)]),
 ('s02',[('pad',3.6),('clip','04'),('pad',1.6),('clip','05'),('pad',1.2),('clip','06'),('pad',1.4),('clip','07'),('pad',2.4),('clip','08'),('pad',.8),('clip','08b'),('pad',.6),('clip','08c'),('pad',2.2)]),
 ('s03',[('pad',3.4),('clip','09'),('pad',1.2),('clip','09b'),('pad',1.6),('clip','10'),('pad',2.6),('clip','11'),('pad',1.0),('clip','11b'),('pad',1.2),('clip','12'),('pad',.6),('clip','13'),('pad',.8),('clip','14'),('pad',1.4),('clip','15'),('pad',2.0)]),
 ('s04',[('pad',2.6),('clip','16'),('pad',1.2),('clip','17'),('pad',1.4),('clip','18'),('pad',1.0),('clip','18b'),('pad',2.0),('clip','19'),('pad',.6),('clip','20'),('pad',1.0),('clip','20b'),('pad',4.0)]),
 ('s05',[('pad',2.4),('clip','21'),('pad',.8),('clip','22'),('pad',.8),('clip','23'),('pad',2.2)]),
 ('s06',[('pad',1.6),('clip','24'),('pad',1.6),('clip','25'),('pad',2.2)]),
 ('s07',[('pad',.5),('clip','26'),('pad',4.0)]),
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
