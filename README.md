# Ahmed Agiza's portfolio

A static portfolio for applied AI and data analysis. [Visit the live site](https://vhmedagiza.github.io/portfolio/).

## Add a project

1. Put the project's cover and full-size image in `assets/projects/`. You can use the same file for both.
2. Copy an entry in `source/projects.json`. Give it a unique lowercase `slug` with hyphens. Add the title, summary, tags, image paths and alt text. Use the question, approach and outcome fields to describe what you actually did. Optional `repo`, `post` and `decision` fields add links or a short decision note.
3. From the repository root, run `python3 source/build.py --dist .`. This updates the homepage, project navigation and the project's own page.
4. Run `python3 -m http.server 8000` and check the result at [localhost:8000](http://localhost:8000/). Commit the source, assets and generated pages, then push to `main`. GitHub Pages publishes from the repository root.

## Edit other content

The homepage copy lives in `source/templates/home.html`. Certificate metadata lives in `source/certificates.json`. Run the same build command after editing either. The alert simulator lives in `alarm-simulator.js` and uses simulated risk scores so visitors can explore the trade-off between false alerts and missed faults.
