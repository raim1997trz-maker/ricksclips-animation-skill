import sys,os,json;sys.argv=[sys.argv[0]];sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import anim,bpy
mode=os.environ.get('MODE','draft');out=os.environ['OUT'];anim.setup(mode);os.makedirs(out,exist_ok=True)
ts=[float(x) for x in os.environ['TS'].split(',')]
for t in ts:
    anim.apply(t);i=round(t*24);anim.SC.render.filepath=f'{out}/f{i:05d}.png';bpy.ops.render.render(write_still=True)
print('ok')
