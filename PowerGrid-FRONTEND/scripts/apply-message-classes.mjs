import fs from "fs";
import path from "path";

const root = path.join(import.meta.dirname, "..", "src");
const replacements = [
  ['className="text-sm font-medium text-red-600"', 'className="msg-error-inline"'],
  ["className='text-sm font-medium text-red-600'", "className='msg-error-inline'"],
  [
    'className="rounded-lg border border-gray-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700"',
    'className="msg-error-panel text-xs"',
  ],
  [
    'className="rounded-lg border border-gray-200 bg-red-50 px-4 py-3 text-sm text-red-700"',
    'className="msg-error-panel"',
  ],
  ['className="text-[12px] font-medium text-red-600"', 'className="msg-compact-error"'],
  ['className="text-[11px] font-medium text-red-600"', 'className="msg-compact-error"'],
  ['className="mb-2 text-[11px] font-medium text-red-600"', 'className="msg-compact-error mb-2"'],
  [
    'className="flex items-center gap-2 rounded-lg border border-gray-200 bg-red-50 px-3 py-2 text-sm text-red-700"',
    'className="msg-error-panel flex items-center gap-2"',
  ],
  ['text-[#A50D1A]', 'text-gray-900'],
];

let count = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\.(tsx?|jsx?)$/.test(ent.name)) {
      let s = fs.readFileSync(p, "utf8");
      const orig = s;
      for (const [from, to] of replacements) s = s.split(from).join(to);
      if (s !== orig) {
        fs.writeFileSync(p, s, "utf8");
        count++;
      }
    }
  }
}
walk(root);
console.log(`updated ${count} files`);
