# Static edition

From the project root run the following commands to build and preview the site locally.

```sh
python3 web/build.py
python3 -m http.server --bind 127.0.0.1 --directory dist 8080
```

Open [the game](http://127.0.0.1:8080/) and [the neural experiment](http://127.0.0.1:8080/first-light.html). The static builder uses the two standalone HTML files checked into this repository. Regenerate those first if you change the game or model code. The [game instructions](../README.md) and [neural experiment instructions](../dawn/METHODS.md) cover those separate builds.

The output contains only the two pages, a 404 page, an SVG icon and two preview images. Serve the contents of `dist/` at the root of a static host configured with `index.html` and `404.html`. If you host a fork, change the canonical site and repository URLs in `web/build.py`. Use short cache lifetimes for these unversioned filenames.

The site has no backend for collecting responses. Normal page requests reach the hosting provider. The blind test keeps its responses in memory and supports a local file export. Leaving the game page may clear an unfinished blind test.

To check a running preview with Node.js, Playwright and Chromium, use `node tests/site.cjs http://127.0.0.1:8080/` from the project root. Omitting the URL checks the published site and its custom 404 page instead.
