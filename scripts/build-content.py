"""Builds src/data/content.json from the Supabase export in scripts/raw/."""
import json, pathlib
raw = pathlib.Path(__file__).parent / "raw"
load = lambda n: json.loads((raw / f"{n}.json").read_text())
site = load("site_config")[0]
projects = sorted(load("projects"), key=lambda p: p["display_order"])
out = {
  "projects": [{
      "slug": p["slug"], "title": p["cover_heading"] or p["title"],
      "summary": p["cover_subheading"] or p["short_description"],
      "tags": p["technologies"],
      "star": {"situation": p["star_situation"].strip(), "task": p["star_task"].strip(),
               "action": p["star_action"].strip(), "result": p["star_result"].strip()},
      "chronicle": p["full_description"] if p["show_details"] and p["full_description"] else None,
  } for p in projects],
  "abilities": [{"title": a["title"], "text": a["description"], "icon": a["icon"]} for a in load("about_cards")],
  "stories": [{"src": f"/media/story-{i}.jpg", "caption": s["caption"].strip()}
              for i, s in enumerate(sorted(load("experience_stories"), key=lambda s: s["display_order"]))],
  "contact": {"linkedin": site["social_linkedin"], "email": site["social_email"], "location": site["location"],
              "resume": "/media/luccas-evans-resume.pdf"},
}
# hand-written case studies that never lived in Lovable
for extra in json.loads((pathlib.Path(__file__).parent / "extra-projects.json").read_text()):
    after = extra.pop("after")
    at = next(i for i, p in enumerate(out["projects"]) if p["slug"] == after) + 1
    out["projects"].insert(at, extra)
pathlib.Path(__file__).parent.parent.joinpath("src/data/content.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
print("ok", len(out["projects"]), "projects")
