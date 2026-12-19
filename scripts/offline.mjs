// Pack a self-contained local demo, including all fonts, trees and replay records.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const read = (name) => readFileSync("dist/" + name, "utf8");
const assets = readdirSync("dist/assets");
const get = (ext) => read("assets/" + assets.find((f) => f.endsWith(ext)));
const data = Object.fromEntries(
  readdirSync("dist")
    .filter((n) => n.endsWith(".json"))
    .map((n) => [n.slice(0, -5), JSON.parse(read(n))]),
);
const css = get(".css").replace(
  /url\((?:\.\/)?([\w.-]+\.woff2?)\)/g,
  (_, file) =>
    "url(data:font/" +
    file.split(".").pop() +
    ";base64," +
    readFileSync("dist/assets/" + file).toString("base64") +
    ")",
);
const icon =
  "data:image/svg+xml;base64," +
  Buffer.from(read("mark.svg")).toString("base64");
const js = get(".js").replaceAll("./mark.svg", icon);
const html = read("index.html")
  .replaceAll("./mark.svg", icon)
  .replace(/<link rel="stylesheet"[^>]+>/, "")
  .replace(
    /<script type="module"[^>]*><\/script>/,
    () => "<style>" + css + "</style>",
  )
  .replace(
    "</body>",
    () =>
      "<script>window.cyberwatchData=" +
      JSON.stringify(data).replaceAll("<", "\\u003c") +
      '</script><script type="module">' +
      js.replaceAll("</script", "<\\/script") +
      "</script></body>",
  );
writeFileSync(
  "dist/CyberWatch.html",
  html + "\n<!--\n" + read("notices.txt").replaceAll("-->", "-- >") + "\n-->",
);
