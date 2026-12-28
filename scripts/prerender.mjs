// Vite plugin: writes the text of both versions into the built pages, with the styles inside, so the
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
      const { render } = await import(`${pathToFileURL(join(temp, "prerender.js"))}?t=${Date.now()}`);
      rmSync(temp, { recursive: true, force: true });

      const page = readFileSync(join(out, "index.html"), "utf8").replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (_, file) => {
        const css = readFileSync(join(out, file), "utf8");
        return `<style>${css}</style>`;
      });
      const empty = '<div id="root"></div>';
      if (!page.includes(empty) || !page.includes("<style>")) throw new Error("prerender: index.html has changed shape");
      const write = (file, view, path) => writeFileSync(join(out, file), page.replace(empty, () => `<div id="root" data-view="${view}">${render(path)}</div>`));
      mkdirSync(join(out, "long"), { recursive: true });
      write("index.html", "short", "/");
      write("long/index.html", "long", "/long");
    },
  };
}
