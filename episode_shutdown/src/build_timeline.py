import json
vo=json.load(open('vo.json'))
# scene: (id, card_text or None, [ ('pad',s) | ('clip',id) ... ])
S=[
 ('s02',None,[('pad',1.8),('clip','02'),('pad',2.0)]),
 ('s03',None,[('pad',1.5),('clip','03'),('pad',2.2)]),
 ('s04',None,[('pad',2.0),('clip','04'),('pad',2.5)]),
 ('s05',None,[('pad',1.5),('clip','05'),('pad',1.5)]),
 ('s06','12 HOURS LEFT',[('pad',3.2),('clip','06'),('pad',1.8)]),
 ('s07',None,[('pad',2.0),('clip','07a'),('pad',.7),('clip','07b'),('pad',.7),('clip','07c'),('pad',1.2)]),
 ('s08',None,[('pad',.6),('clip','08a'),('pad',.5),('clip','08b'),('pad',.6),('clip','08c'),('pad',1.4)]),
 ('s09',None,[('pad',1.5),('clip','09'),('pad',2.0)]),
 ('s10','2 HOURS LEFT',[('pad',3.2),('clip','10a'),('pad',.6),('clip','10b'),('pad',2.4)]),
 ('s11',None,[('pad',1.5),('clip','11'),('pad',2.0)]),
 ('s12','10 MINUTES LEFT',[('pad',3.4),('clip','12a'),('pad',1.2),('clip','12b'),('pad',1.0),('clip','12c'),('pad',1.2)]),
 ('s13',None,[('pad',.6),('clip','13a'),('pad',.5),('clip','13b'),('pad',.9),('clip','13c'),('pad',1.6)]),
 ('s14',None,[('pad',.6),('clip','14a'),('pad',2.6),('clip','14b'),('pad',1.2),('clip','14c'),('pad',2.8)]),
 ('s15',None,[('pad',.6),('clip','15'),('pad',4.0)]),
]
t=0;scenes=[];clips=[]
for sid,card,items in S:
    st=t;loc={}
    for kind,v in items:
        if kind=='pad':t+=v
        else:
            c=vo[v];clips.append({'id':v,'sp':c['sp'],'file':c['file'],'start':round(t,3),'dur':c['dur'],'words':c['words']})
            loc[v]=[round(t-st,3),round(c['dur'],3)];t+=c['dur']
    scenes.append({'id':sid,'start':round(st,3),'dur':round(t-st,3),'card':card,'clips':loc})
json.dump({'scenes':scenes,'clips':clips,'total':round(t,3)},open('timeline.json','w'))
for s in scenes:print(s['id'],s['start'],s['dur'],s['clips'])
print('TOTAL rest',round(t,1),' + hook 18.5 =',round(t+18.5,1))
