import json
vo=json.load(open('vo.json'))
S=[
 ('s0',[('pad',2.5),('clip','01'),('pad',1.2),('clip','02'),('pad',2.0)]),
 ('s1',[('pad',1.0),('clip','03'),('pad',2.0)]),
 ('s2',[('pad',1.0),('clip','04'),('pad',2.2)]),
 ('s3',[('pad',1.0),('clip','05'),('pad',2.0)]),
 ('s4',[('pad',1.0),('clip','06'),('pad',2.4)]),
 ('s5',[('pad',1.0),('clip','07'),('pad',1.8)]),
 ('s6',[('pad',1.0),('clip','08'),('pad',2.2)]),
 ('s7',[('pad',1.0),('clip','09'),('pad',1.4),('clip','10'),('pad',.7),('clip','11'),('pad',.8),('clip','12'),('pad',1.8)]),
 ('s8',[('pad',1.0),('clip','13'),('pad',1.2),('clip','14'),('pad',2.0)]),
 ('s9',[('pad',.8),('clip','15'),('pad',1.6)]),
 ('s10',[('pad',1.5),('clip','16'),('pad',1.6),('clip','17'),('pad',1.0),('clip','18'),('pad',2.0)]),
 ('s11',[('pad',.6),('clip','19'),('pad',3.5)]),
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
