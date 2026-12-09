css=open('p_css.txt').read();css2=open('p_css2.txt').read();body=open('p_body.txt').read()
setup=open('p_setup.txt').read()
a=setup.index('const ENV={');b=setup.index('};',a)+2
ENV=open('p_env.txt').read()
setup=setup[:a]+ENV+setup[b:]
helpers=open('p_helpers.txt').read().replace('function applyFace(a,t){','function applyFace(a,t){if(a.fixed)return;')
out=css+css2+body+setup+open('sets.js').read()+open('scenes.js').read()+helpers+open('sc.js').read()+open('p_main.txt').read()
open('film.html','w').write(out);print(len(out))
