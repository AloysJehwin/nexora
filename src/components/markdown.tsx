/** Minimal Markdown renderer for agent-written reports (headings, lists, tables, bold, italic, code). Escapes all HTML. */

function inline(text: string): React.ReactNode[] {
  // Italic needs non-word characters around the underscores, so snake_case identifiers stay plain text.
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|(?<!\w)_[^_\n]+_(?!\w))/g);
  return parts.map((p, i) => {
    if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
    if (p.startsWith("`") && p.endsWith("`")) return <code key={i} className="num rounded bg-line/50 px-1 text-[0.9em]">{p.slice(1, -1)}</code>;
    if (p.length > 2 && p.startsWith("_") && p.endsWith("_")) return <em key={i}>{p.slice(1, -1)}</em>;
    return p;
  });
}

/** Cells this short (severity, counts, names) stay on one line so the long columns get the width. */
const SHORT_CELL = 24;
const plain = (text: string) => text.replace(/\*\*|`|(?<!\w)_|_(?!\w)/g, "");

// Prose is capped at a readable line length; tables use the full page width like every other page.
const PROSE = "max-w-4xl";

export function Markdown({ source }: { source: string }) {
  const lines = source.split("\n");
  const out: React.ReactNode[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^\s*\|/.test(line)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        const cells = lines[i].trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      const [head, ...body] = rows;
      out.push(
        <div key={`t${i}`} className="my-5 overflow-x-auto">
          {/* break-word, not "anywhere": "anywhere" lets the browser squeeze columns down to a few characters. */}
          <table className="w-full border-collapse text-sm [overflow-wrap:break-word]">
            <thead><tr>{head?.map((c, j) => <th key={j} className="whitespace-nowrap border-b border-line px-3 py-2 text-left font-medium">{inline(c)}</th>)}</tr></thead>
            <tbody>{body.map((r, k) => <tr key={k} className="border-b border-line/60">{r.map((c, j) => <td key={j} className={`px-3 py-2 align-top ${plain(c).length <= SHORT_CELL ? "whitespace-nowrap" : ""}`}>{inline(c)}</td>)}</tr>)}</tbody>
          </table>
        </div>,
      );
      continue;
    }
    if (/^\s*[-*] /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*] /.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*] /, ""));
      out.push(<ul key={`u${i}`} className={`my-3 list-disc space-y-1 pl-6 ${PROSE}`}>{items.map((t, k) => <li key={k}>{inline(t)}</li>)}</ul>);
      continue;
    }
    if (/^\s*\d+\. /.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\. /.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+\. /, ""));
      out.push(<ol key={`o${i}`} className={`my-3 list-decimal space-y-1 pl-6 ${PROSE}`}>{items.map((t, k) => <li key={k}>{inline(t)}</li>)}</ol>);
      continue;
    }
    const h = line.match(/^(#{1,4}) (.*)/);
    if (h) {
      const cls = ["text-3xl font-semibold mt-2", "text-xl font-semibold mt-8", "text-lg font-semibold mt-6", "font-semibold mt-4"][h[1].length - 1];
      out.push(<div key={`h${i}`} className={`${cls} tracking-tight`}>{inline(h[2])}</div>);
      i++;
      continue;
    }
    if (line.trim()) out.push(<p key={`p${i}`} className={`my-3 leading-relaxed ${PROSE}`}>{inline(line)}</p>);
    i++;
  }
  return <div className="[overflow-wrap:anywhere]">{out}</div>;
}
