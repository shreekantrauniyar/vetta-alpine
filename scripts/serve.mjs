import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".js": "text/javascript",
  ".html": "text/html; charset=utf-8",
  ".png": "image/png",
};
const port = Number(process.env.PORT || 8080);
createServer(async (req, res) => {
  let file = req.url.split("?")[0];
  if (file === "/") file = "/index.html";
  if (!/^\/(index\.html|game\.js|assets\/[\w-]+(\.png)?)$/.test(file)) {
    res.writeHead(404).end();
    return;
  }
  try {
    let data = await readFile("docs" + file);
    res
      .writeHead(200, {
        "Content-Type": types[extname(file)] || "application/octet-stream",
      })
      .end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Game running at http://127.0.0.1:" + port)
);
