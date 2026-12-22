# Research brief

1. Read `projects/<EP>/topic.json`. That is the subject.
2. Research it on the open web. Prefer manufacturer heritage pages, museums, engineering societies, contemporary newspapers and named historians. Wikipedia is a starting point, never the only proof.
3. Cover: the company's situation, who wanted the car, dates, the engineering, specifications, designers, why it stopped, what happened to the actual cars, what came later.
4. Write `facts.json` in the format of `projects/EPISODE_001/facts.json`:
   - `vehicle_status`: for every vehicle say whether it is a design proposal, concept car, running prototype, pre-production car, cancelled programme or production car. Never blur these.
   - `sources`: key, title, url, published date (null if unknown), kind.
   - `facts`: id, fact, event_date, sources (keys), confidence (`high` needs two sources), note where sources conflict.
5. At least 35 facts. Only write what you actually read at a URL you actually opened. If two sources disagree, record both and say so in `note`.
6. If fewer than 20 solid facts can be found, or no freely licensed photographs of the car exist on Wikimedia Commons, set `"verdict": "drop"` in topic.json and explain.
