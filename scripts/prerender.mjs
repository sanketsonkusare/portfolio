// Vite plugin: writes the text of every view into the built pages, with the styles inside, so the
// first response already shows the whole letter. The script then takes over the same page.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import react from "@vitejs/plugin-react";
import { build } from "vite";

export default function prerender() {
  let root, out;
  return {
    name: "prerender",
    apply: "build",
    configResolved(config) {
      root = config.root;
      out = resolve(root, config.build.outDir);
    },
    async closeBundle() {
      const temp = join(root, ".prerender");
      await build({
        root,
        configFile: false,
        logLevel: "error",
        plugins: [react()],
        build: { ssr: "src/prerender.jsx", outDir: temp, emptyOutDir: true, copyPublicDir: false },
      });
      const { render, titleFor, work } = await import(`${pathToFileURL(join(temp, "prerender.js"))}?t=${Date.now()}`);
      rmSync(temp, { recursive: true, force: true });

      const page = readFileSync(join(out, "index.html"), "utf8").replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (_, file) => {
        const css = readFileSync(join(out, file), "utf8");
        return `<style>${css}</style>`;
      });
      const empty = '<div id="root"></div>';
      if (!page.includes(empty) || !page.includes("<style>")) throw new Error("prerender: index.html has changed shape");
      const write = (view, path, about = (html) => html) => {
        mkdirSync(join(out, path), { recursive: true });
        writeFileSync(join(out, path, "index.html"), about(page).replace(empty, () => `<div id="root" data-view="${view}">${render(path)}</div>`));
      };
      write("short", "/");
      write("long", "/long");
      // A work page has its own name, summary and address for search engines and shared links.
      for (const [id, { role, company, intro }] of Object.entries(work)) {
        const path = `/work/${id}`;
        const says = `${role} at ${company}. ${intro}`;
        const set = (html, pattern, value) => {
          if (!pattern.test(html)) throw new Error(`prerender: index.html has no ${pattern}`);
          return html.replace(pattern, (_, before, after) => before + value + after);
        };
        write(id, path, (html) => {
          html = set(html, /(<title>)[^<]*(<)/, titleFor(id));
          for (const name of ['property="og:title"', 'name="twitter:title"']) html = set(html, new RegExp(`(<meta ${name} content=")[^"]*(")`), titleFor(id));
          for (const name of ['name="description"', 'property="og:description"', 'name="twitter:description"']) html = set(html, new RegExp(`(<meta ${name}\\s+content=")[^"]*(")`), says);
          html = set(html, /(<link rel="canonical" href="https:\/\/[^/"]+)[^"]*(")/, path);
          return set(html, /(<meta property="og:url" content="https:\/\/[^/"]+)[^"]*(")/, path);
        });
      }
    },
  };
}
