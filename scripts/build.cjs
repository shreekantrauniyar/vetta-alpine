const fs = require("node:fs"),
  z = require("node:zlib"),
  es = require("esbuild");
const dir = ".generated/";
const raw = {};
for (const k of fs.readdirSync(dir).sort())
  if (k.endsWith(".png") && k !== "crowd.png")
    raw[k] = fs.readFileSync(dir + k);
raw.city = z.gzipSync(fs.readFileSync(dir + "city.bin"), { level: 9 });
raw.track = z.gzipSync(fs.readFileSync(dir + "mountain.bin"), { level: 9 });
raw.hdr = z.gzipSync(fs.readFileSync("assets/sun.hdr"), { level: 9 });
const js = es.buildSync({
  entryPoints: ["src/main.mjs"],
  bundle: true,
  write: false,
  minify: true,
  format: "iife",
  target: "es2020",
}).outputFiles[0].text;
const tpl = fs.readFileSync("scripts/template.html", "utf8");
const notice =
  "<!--" +
  fs.readFileSync("node_modules/three/LICENSE", "utf8") +
  "Environment: Greg Zaal, Poly Haven, Venice Sunset (CC0) -->";
const page = (tag) => tpl.replace("<!--BUNDLE-->", () => notice + tag);
fs.mkdirSync("docs/assets", { recursive: true });
fs.mkdirSync("release", { recursive: true });
const data = {};
for (const [k, v] of Object.entries(raw)) {
  data[k] = v.toString("base64");
  fs.writeFileSync("docs/assets/" + k, v);
}
fs.writeFileSync(
  "docs/game.js",
  "window.files=" + JSON.stringify(Object.keys(raw)) + ";" + js
);
fs.writeFileSync(
  "docs/index.html",
  page('<script src="./game.js?v=3.2"></script>')
);
fs.writeFileSync("docs/.nojekyll", "");
fs.writeFileSync(
  "release/Vetta-GT.html",
  page(
    "<script>window.assets=" +
      JSON.stringify(data) +
      "</script><script>" +
      js.replaceAll("</script", "<\\/script") +
      "</script>"
  )
);
