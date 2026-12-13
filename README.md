# Ahmed Agiza's portfolio

A static portfolio for applied AI and data analysis. [Visit the live site](https://vhmedagiza.github.io/portfolio/).

## Add a project

1. Put the project's cover and full-size image in `assets/projects/`. You can use the same file for both.
2. Copy an entry in `source/projects.json`. Give it a unique lowercase `slug` with hyphens. Add the title, summary, tags, image paths and alt text. Use the question, approach and outcome fields to describe what you actually did. Use `highlight` for a one-sentence result on the gallery cover and `lesson` for a practical interpretation. Optional `repo`, `post` and `decision` fields add links or a short decision note.
3. From the repository root, run `python3 source/build.py --dist .`. This updates the homepage, project navigation and the project's own page.
4. Run `python3 -m http.server 8000` and check the result at [localhost:8000](http://localhost:8000/). Commit the source, assets and generated pages, then push to `main`. GitHub Pages publishes from the repository root.

## Edit other content

The homepage copy lives in `source/templates/home.html`. Certificate metadata including title, issuer, topic, date and detail lives in `source/certificates.json`. Run the same build command after editing either.

## Handwriting recognition

Draw a single Western digit (0–9) and press **Read digit**. Multiple strokes are supported. Inference runs entirely in the browser using the bundled MNIST model. The pad requests a redraw when the model is uncertain. Its input is the actual drawing, sampled on a fixed grid independently of the display size.

The browser classifier ranked 9,754 of 10,000 MNIST test images correctly. With the score cutoff enabled, it returned a digit for 9,736 test images, including 9,628 correct results. Accuracy on fresh mouse or touch drawings can differ.

## Gallery

Edit the blue color variables in gallery.css. The gallery and project index share the same data order. Each card links to its standalone page when JavaScript is unavailable. The dialog supports Left, Right and Escape. The disc opens and closes the index. The comparison chart for global-development lives in source/templates/comparison.html.

The pointer constellation is in studio.js. Technical illustrations are built from comparison.html, sales-analytics.html and web-attack-detection.html in source/templates. They appear on the homepage, in the dialog and on the standalone pages.
