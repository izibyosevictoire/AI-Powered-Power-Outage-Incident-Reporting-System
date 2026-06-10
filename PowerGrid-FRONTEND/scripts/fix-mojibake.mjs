import fs from "fs";
import path from "path";

const root = path.join(import.meta.dirname, "..", "src");
const fixes = [
  [/ Â \|  /g, " | "],
  [/ Â \| /g, " | "],
  [/âœ"/g, "\u2713"],
  [/â†\u0080/g, "\u2190 "],
  [/â†\u0090/g, "\u2190 "],
  [/â†\u0090 Back/g, "\u2190 Back"],
  [/} -> {/g, "} to {"],
  [/ create a crew ->/g, " create a crew."],
];

let count = 0;

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(tsx?|jsx?)$/.test(ent.name)) {
      let s = fs.readFileSync(p, "utf8");
      const orig = s;
      for (const [re, rep] of fixes) s = s.replace(re, rep);
      if (s !== orig) {
        fs.writeFileSync(p, s, "utf8");
        count++;
      }
    }
  }
}

walk(root);
console.log(`fixed ${count} files`);
