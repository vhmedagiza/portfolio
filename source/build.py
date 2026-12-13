"""Generate the portable static portfolio with the Python standard library."""
from html import escape
from pathlib import Path
import argparse
import json
import re

ROOT = Path(__file__).resolve().parent
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--dist", type=Path, default=ROOT / "dist", help="Existing static site directory")
DIST = parser.parse_args().dist.resolve()
projects = json.loads((ROOT / "projects.json").read_text())
template = (ROOT / "templates" / "home.html").read_text()
detail = (ROOT / "templates" / "project.html").read_text()

def chips(tags):
    return "".join(f'<li>{escape(tag)}</li>' for tag in tags)

def render(source, fields):
    return re.sub(r'{{(\w+)}}', lambda match: fields[match[1]], source)

def navigation(base):
    source = (ROOT / "templates" / "navigation.html").read_text()
    return render(source, {"base": base, "home": base + "index.html" if base else ""})

cards = []
choices = []
seen = set()
for index, project in enumerate(projects):
    slug = project["slug"]
    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", slug) or slug in seen:
        raise ValueError(f"Invalid or duplicate slug: {slug}")
    seen.add(slug)
    fields = {k: escape(v, quote=True) for k, v in project.items() if isinstance(v, str)}
    fields["source"] = (f'<a class="quiet repo" href="{escape(project["repo"], quote=True)}">View repository</a>' if project.get("repo") else "")
    if project.get("post"):
        fields["source"] += f'<a class="quiet repo" href="{fields["post"]}">Watch the Power BI walkthrough</a>'
    fields["caption"] = fields.get("caption", "AI-generated cover · " + fields["dataset"])
    fields["decision_note"] = f'<p class="decision-note">{fields["decision"]}</p>' if project.get("decision") else ""
    fields["tags"] = chips(project["tags"])
    for key in ("cover", "art"):
        if not (DIST / project[key]).is_file():
            raise FileNotFoundError(project[key])
    fields["responsive"] = (f'srcset="{fields["cover"]} 720w, {fields["art"]} 1600w"'
                            if project.get("responsive") else "")
    fields["number"] = f"{index+1:02d}"
    fields["highlight"] = fields.get("highlight", fields["summary"])
    fields["takeaway"] = f'<section><h3>What to look for</h3><p>{fields["lesson"]}</p></section>' if project.get("lesson") else ""
    fields["next_slug"] = projects[(index+1) % len(projects)]["slug"]
    fields["next_title"] = escape(projects[(index+1) % len(projects)]["title"])
    if slug in ("sales-analytics", "web-attack-detection"):
        visual = (ROOT / "templates" / (slug + ".html")).read_text()
        fields["caption"] = ("Quarterly totals and customer distribution in the retail report"
                              if slug == "sales-analytics" else "Each column represents one model tested with both feature sets.")
    elif slug == "global-development":
        visual = (ROOT / "templates" / "comparison.html").read_text()
    else:
        visual = render('<img src="{{cover}}" {{responsive}} sizes="(max-width:760px) 93vw, (max-width:1020px) 46vw, 400px" alt="{{alt}}" loading="lazy" decoding="async" width="1600" height="900">',fields)
    fields["feature"] = '<span class="flag">Featured project</span>' if index == 0 else ""
    fields["tools"] = '<ul class="chips">'+fields["tags"]+'</ul>' if index == 0 else ""
    fields["visual"] = visual.replace('(max-width:1020px) 46vw, 400px','(max-width:1360px) 50vw, 650px') if index == 0 else visual
    fields["full"] = visual.replace('sizes="(max-width:760px) 93vw, (max-width:1020px) 46vw, 400px"', 'sizes="(max-width:980px) 95vw, 940px"').replace('loading="lazy"', 'loading="eager"')
    fields["story"] = render((ROOT / "templates" / "story.html").read_text(),fields)
    folder = DIST / "projects" / slug
    folder.mkdir(parents=True, exist_ok=True)
    standalone = fields["story"].replace('assets/', '../../assets/').replace('<h2>', '<h1>').replace('</h2>', '</h1>').replace('<h3>', '<h2>').replace('</h3>', '</h2>')
    (folder / "index.html").write_text(render(detail, {**fields, "story":standalone, "navigation": navigation("../../")}))
    choices.append(render('<a class="open-case" href="projects/{{slug}}/index.html" data-case="{{slug}}"><b>{{number}}</b> {{title}}</a>', fields))
    cards.append(render((ROOT / "templates" / "tile.html").read_text(), fields))

# Reuse each standalone experiment's controls and notes on the main page.
demos = []
demo_specs = [
    ("retrieval", "Retrieval bench", "Search ranking", "Which results rise when a title match carries more weight?", '<span class="labart art-search" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>'),
    ("forecast", "Demand forecaster", "Time series", "Can a model predict daily demand better than last week’s sales?", '<span class="labart art-demand" aria-hidden="true"></span>'),
    ("experiment", "Experiment lens", "A/B testing", "How does the device mix change a conversion result?", '<span class="labart art-lens" aria-hidden="true"><i></i><i></i></span>'),
]
guides = {
    "retrieval": "Search 16 short notes. Give title matches more weight and compare the top three results. The benchmark scores six fixed searches.",
    "forecast": "Pick a 14-day test window. Compare the model with repeating the previous week. Lower average error means a closer forecast.",
    "experiment": "Adjust the share of mobile visitors for both versions. The difference shows how many percentage points B gains or loses against A."
}
for slug, title, topic, prompt, artwork in demo_specs:
    page = (DIST / "labs" / (slug + ".html")).read_text()
    # Each standalone lab shares the portfolio navigation and remains usable offline.
    header = navigation("../")
    page = re.sub(r'<header.*?</header>(?:\s*<script defer src="[^"]*navigation\.js(?:\?[^"]*)?"></script>)?',
                  lambda _: header.rstrip(), page, count=1, flags=re.S)
    (DIST / "labs" / (slug + ".html")).write_text(page)
    start = page.index('<section class="bench"')
    end = page.index('</section>',start) + len('</section>')
    bench = page[start:end]
    demos.append(f'''<article class="demo-item">
    <button type="button" class="demo-cover" id="open-{slug}" aria-expanded="false" aria-controls="demo-{slug}">
    {artwork}<span class="demo-copy"><span class="label">{topic}</span><strong>{title}</strong><span class="demo-question">{prompt}</span>
    <span class="demo-action"><i aria-hidden="true"></i><span>Run demo</span></span></span></button>
    <div class="demo-panel" id="demo-{slug}" role="region" aria-labelledby="open-{slug}" hidden>
    <h3>{title}</h3><p class="demo-guide">{guides[slug]}</p>{bench}<a class="demo-notes" href="labs/{slug}.html">Method and rebuild notes</a></div>
    <noscript><a href="labs/{slug}.html">Open {title}</a></noscript></article>''')



certificates = []
for entry in json.loads((ROOT / "certificates.json").read_text()):
    fields = {k: escape(v, quote=True) for k, v in entry.items()}
    for ext in ("pdf", "webp"):
        path = DIST / "assets" / "credentials" / (entry["slug"] + "." + ext)
        if not path.is_file():
            raise FileNotFoundError(path)
    certificates.append(render('''<article class="certificate"><a class="cert-preview" href="assets/credentials/{{slug}}.pdf" aria-label="Open {{title}} certificate PDF"><img loading="lazy" src="assets/credentials/{{slug}}.webp" alt="{{title}} certificate from {{issuer}}"></a><div class="cert-info"><p class="eyebrow">{{issuer}}</p><h3>{{title}}</h3><p>{{detail}}</p><a href="assets/credentials/{{slug}}.pdf">View original PDF</a></div></article>''', fields))
(DIST / "index.html").write_text(render(template, {"count":f"{len(projects):02d}", "navigation": navigation(""), "cards": "\n".join(cards), "demos": "\n".join(demos), "choices": "\n".join(choices),"certificates": "\n".join(certificates)}))
