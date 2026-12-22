# Visual research brief

Write `visuals.json`: one entry for every photo tag used in `script.md`.

    "tag": {"label": "On-screen caption", "queries": ["Commons search", "Category:Name"], "files": ["Exact file.jpg"], "must": "regex", "not": "regex", "max": 5}

- `label` is shown on screen. It must be true of every image the tag can return. If the exact car has no free photograph, use a related one and label it as what it is.
- `must` / `not` are matched against the title and description. Be strict; a wrong car is worse than fewer pictures.
- 100+ images in total across all tags; 10+ of the main car.

After the download, look at the images in `assets/images/<EP>/`. For any that are wrong, ugly or misleading set `"rejected": true` in `assets.json`. Set `"focus": [x, y]` (0 to 1) where the subject is off centre and `"quality": 1` or `2` for the best.
