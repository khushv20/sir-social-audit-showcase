# Deployment

Static hosting of the files in `site/`. No server, bindings, variables or secrets.

```bash
python3 build.py
```

## GitHub Pages
The site is published from the `gh-pages` branch, which holds only the contents of `site/` and an empty `.nojekyll` file. The Content Security Policy is inside each page. `site/_headers` is ignored by GitHub Pages and applies only on hosts that read it, such as Cloudflare Pages.

## After deploying
Open the page in a signed-out browser, run each demo step, and confirm there are no console errors and no requests to other hosts.
