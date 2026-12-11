import sys, time, json, torch
from diffusers import AutoPipelineForText2Image
torch.set_num_threads(4)
pipe = AutoPipelineForText2Image.from_pretrained('stabilityai/sdxl-turbo', variant='fp16', torch_dtype=torch.bfloat16)
pipe.enable_attention_slicing()
pipe.set_progress_bar_config(disable=True)
STYLE = ("3D game engine render, snowy Mount Everest summit, volumetric clouds, soft global illumination, "
         "with a flat 2D cartoon meme character, big round white head, black dot eyes, thick eyebrows, thin outline")
jobs = json.load(open(sys.argv[1]))
for j in jobs:
    t = time.time()
    g = torch.Generator().manual_seed(j.get('seed', 1))
    img = pipe(prompt=j['prompt'] + ', ' + STYLE if j.get('style', True) else j['prompt'],
               num_inference_steps=j.get('steps', 3), guidance_scale=0.0,
               width=576, height=1024, generator=g).images[0]
    img.save(j['out'])
    print(j['out'], round(time.time() - t, 1), flush=True)
