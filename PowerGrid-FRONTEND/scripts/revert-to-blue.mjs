import fs from "fs";
import path from "path";

const root = path.join(import.meta.dirname, "..", "src");
const hex = {
  "#FB1228": "#005BAA",
  "#A50D1A": "#003F7D",
  "#E01028": "#0066C5",
  "#FFF1F3": "#EAF3FC",
  "#FFE8EC": "#E8F4FD",
  "#FFF5F6": "#D6EBFA",
  "#FAFAFA": "#f3f8fe",
  "#C91020": "#005BAA",
  "#7A0A14": "#003F7D",
};
const classes = {
  "from-[#C91020] to-[#7A0A14]": "from-[#005BAA] to-[#003F7D]",
  "from-[#7A0A14] via-[#C91020] to-[#A50D1A]": "from-[#003F7D] via-[#005BAA] to-[#0066C5]",
  "from-[#A50D1A] via-[#FB1228] to-[#E01028]": "from-[#003F7D] via-[#005BAA] to-[#0066C5]",
  "from-[#fff1f3] via-[#ffffff] to-[#fafafa]": "from-[#eaf3fc] via-[#f8fbff] to-[#dbeafe]",
  "from-[#A50D1A] to-[#FB1228]": "from-[#003F7D] to-[#005BAA]",
  "border-red-950/40": "border-blue-900/40",
  "text-red-100": "text-blue-100",
  "text-red-50": "text-blue-50",
  "border-gray-200/50": "border-blue-200/50",
  "border-gray-300/25": "border-blue-300/25",
  "border-gray-300/30": "border-blue-300/30",
  "hover:bg-[#FFF1F3]": "hover:bg-[#EAF3FC]",
  "bg-[#FB1228]/[0.03]": "bg-[#005BAA]/[0.03]",
  "ring-[#FB1228]/30": "ring-[#005BAA]/30",
  "ring-[#FB1228]/20": "ring-[#005BAA]/20",
  "border-[#FB1228]/20": "border-[#005BAA]/20",
  "border-[#FB1228]/30": "border-[#005BAA]/30",
  "border-[#FB1228]/35": "border-[#005BAA]/35",
  "border-[#FB1228]/40": "border-[#005BAA]/40",
  "border-[#FB1228]/25": "border-[#005BAA]/25",
  "bg-[#FB1228]/15": "bg-[#005BAA]/15",
  "hover:border-[#FB1228]/40": "hover:border-[#005BAA]/40",
  "focus-visible:ring-[#FB1228]/30": "focus-visible:ring-[#005BAA]/30",
  "[&>button]:text-red-100": "[&>button]:text-blue-100",
};

let count = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(tsx?|css)$/.test(ent.name)) {
      let s = fs.readFileSync(p, "utf8");
      const orig = s;
      for (const [from, to] of Object.entries(hex)) s = s.split(from).join(to);
      for (const [from, to] of Object.entries(classes)) s = s.split(from).join(to);
      if (s !== orig) {
        fs.writeFileSync(p, s, "utf8");
        count++;
      }
    }
  }
}
walk(root);

const indexCss = path.join(root, "styles", "index.css");
let css = fs.readFileSync(indexCss, "utf8");
css = css
  .replace("#fff1f3", "#eaf3fc")
  .replace("#a50d1a", "#003f7d")
  .replace("#f5c2c9", "#bfd8ef");
fs.writeFileSync(indexCss, css);

console.log(`reverted ${count} files`);
