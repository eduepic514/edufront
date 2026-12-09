// Vercel serves real files before rewrites, so a dist/index.html would
// answer "/" directly and skip the SEO render function (api/render.js).
// Rename the SPA shell to app.html; vercel.json rewrites to it.
import { renameSync, existsSync } from "node:fs";

if (existsSync("dist/index.html")) {
  renameSync("dist/index.html", "dist/app.html");
  console.log("Renamed dist/index.html -> dist/app.html");
}
