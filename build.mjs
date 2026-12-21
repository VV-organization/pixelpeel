import { cpSync, readFileSync, accessSync } from "node:fs";
import { runInNewContext, Script } from "node:vm";
const data = runInNewContext(readFileSync("public/catalog.js","utf8"),{window:{}});
if (new Set(data.map(p=>p.id)).size !== data.length) throw Error("Duplicate products");
for (const p of data) {
  accessSync("public/skins/"+p.id+".webp");
  if (!Number.isSafeInteger(p.price) || p.price<=0) throw Error(p.name);
}
for (const file of ["loading","app","shop","store","footer","entrances"]) new Script(readFileSync("public/"+file+".js","utf8"));
cpSync("public", "dist", {recursive:true});
console.log("PixelPeel — "+data.length+" items");
