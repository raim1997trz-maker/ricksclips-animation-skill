D='/tmp/claude-0/s/999541180048/scratchpad/ab/'
h=open(D+'anim_head.py').read(); m=open(D+'anim_mid.py').read(); t=open(D+'anim_tail.py').read()
t=t.replace("for a in [W['P'], W['copy'], W['lag']]:","for a in [W['P'], W['J']]:")
t=t.replace("FX.update({'g': 0, 'shake': 0, 'red': 0, 'flash': 0})","FX.update({'g': 0, 'shake': 0, 'red': 0, 'flash': 0, 'rec': 0})")
open(D+'anim3.py','w').write(h+m+'\n'+t)
