# THE CARS THAT NEVER WERE

An automated studio for 20-30 minute American-English documentaries about cars that were never built.
Everything it uses is free: no paid API, no subscription, no stock library, no GPU.

## Quick start

```bash
sudo apt-get install -y ffmpeg libegl1 libgl1 libgles2
python3 -m venv ~/ctnw && ~/ctnw/bin/pip install -r requirements.txt
~/ctnw/bin/python main.py doctor     # checks tools, disk, memory, network
~/ctnw/bin/python main.py run        # makes the next episode, or resumes the unfinished one
~/ctnw/bin/python main.py status
~/ctnw/bin/python main.py schedule   # weekly cron job, Saturdays 03:00, plus resume after a reboot
```

Voice, matting and speech-recognition models (about 600 MB) download on first use.

Network hosts needed: `commons.wikimedia.org`, `upload.wikimedia.org`, `archive.org` and its file servers (`*.archive.org`), `huggingface.co`
and its download hosts.

Wikimedia's robot policy asks automated clients to name a contact. Set it once, outside Git, before collecting photographs:
`export CTNW_CONTACT="your channel page or e-mail"`. Without it Wikimedia may refuse the downloads.

## How an episode is made

| Stage | Who does it | Output |
|---|---|---|
| topic | research_agent | next unused topic from `database/topics.json` |
| research | **Claude**, from `agents/research_agent/BRIEF.md` | `facts.json`: every fact with sources and confidence |
| script | **Claude**, from `agents/script_writer/BRIEF.md` | `script.md`, `meta.json` |
| fact_check | fact_checker | stops if a paragraph has no fact or a weak fact is stated as certain |
| script_gate | script_writer | length, structure and wording rules |
| visual_plan | **Claude**, from `agents/visual_research/BRIEF.md` | `visuals.json` |
| visuals | visual_research | licence-checked photographs from Wikimedia Commons; public-domain films and photographs from archive.org (`archive.json`); `curate.py` corrections |
| voiceover | voiceover | Kokoro-82M narration, subtitles, timing |
| shots, edit | video_editor | shot list, animated graphics, score, 1080p30 film |
| thumbnail, seo, licences | their agents | thumbnails, description, chapters, tags, licence report |
| qc | quality_control | measured checks; a failure stops the episode |
| publish | main.py | marks the topic as used. It does **not** upload anything |

The three creative stages need a language model. `main.py` calls the `claude` command line tool if it is
installed and logged in. Without it the program stops with exit code 3 and says which file it is waiting for;
write that file by hand or with any assistant and run again.

State is saved after every stage in `projects/<EPISODE>/state.json`. Running again continues from the first
stage that is unfinished or whose input changed. Narration sentences and 30-second video blocks are cached.

Redo part of an episode: `main.py run --ep EPISODE_001 --from edit`.

## Results

`final_videos/<EPISODE>/` holds the film, narration, subtitles, two thumbnails, script, description, chapters,
tags, sources, licence report and quality report. The film and narration are not kept in Git: they are too large.

## Rules built into the code

- Photographs without a clear free licence are dropped (`allowed_licenses` in `config/config.json`).
- No generated picture of a car is presented as a photograph. Drawings carry a "schematic" caption.
- No YouTube upload code exists here. Uploading needs the owner's permission and authorization.
- The narration is synthetic; tick YouTube's altered-content box if its current rules ask for that.

## Files

`main.py` pipeline, `agents/` one folder per agent, `config/config.json` settings, `database/` topics, used
topics and sources, `projects/` working files per episode, `assets/` fonts, map data and downloaded photographs.
