# Visual research brief

Write `visuals.json`: one entry for every photo tag used in `script.md`.

    "tag": {"label": "On-screen caption", "categories": ["Exact Commons category"], "pick": "title regex", "not": "title regex",
            "files": ["Exact file.jpg"], "say": "regex", "max": 5}

- `categories` is the reliable route. Check that each category exists on commons.wikimedia.org. `queries` + `must` use the search API and are slow on shared addresses.
- `label` is shown on screen. It must be true of every image the tag can return. If the exact car has no free photograph, use a related one and label it as what it is.
- `say` matches sentences that name the subject, so the right car is on screen when the narrator names it.
- 100 to 150 images in total; 10+ of the main car. Every image costs Wikimedia bandwidth: do not ask for more than the film can use.

After the download, look at every image in `assets/images/<EP>/` (a contact sheet is enough) and write `curate.py` in the project folder,
using `projects/EPISODE_001/curate.py` as the model. Reject models, replicas, interiors of the wrong car, private people and documents with
personal data. Correct labels per file, add tags, set `quality` (1 to 3 for the best) and `focus` [x, y]. The first episode had two wrong labels
that only showed up by eye. `visuals.json` tags with no usable image must share another tag's images through `curate.py`.
