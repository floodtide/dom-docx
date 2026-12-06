import { TEST_IMAGE_260x140, TEST_IMAGE_H, TEST_IMAGE_W } from "./test-image.js";
import type { ConvertOptions } from "../src/converter.js";

export interface TestCase {
  name: string;
  html: string;
  /** One-line human description used to render docs tables (see tools/docs-sync.ts). */
  description?: string;
  /** Custom conversion path (e.g. `rasterizeInPlace`). Omitted cases use default inline. */
  convertOptions?: ConvertOptions;
}

/** Cases that skip default inline / computed parity guards. */
export function isCustomConvertCase(testCase: TestCase): boolean {
  return testCase.convertOptions != null;
}

export function resolveHarnessConvertOptions(
  testCase: TestCase,
  browser: import("playwright").Browser,
): ConvertOptions | undefined {
  const opts = testCase.convertOptions;
  if (!opts) return undefined;
  const needsBrowser = opts.rasterizeInPlace || opts.styleSource === "computed";
  return needsBrowser ? { ...opts, browser: opts.browser ?? browser } : opts;
}

/** Plain, everyday HTML — the validation baseline. */
const STANDARD_TEST_CASES: TestCase[] = [
  {
    name: "plain-paragraph",
    description: "Single unstyled `<p>`",
    html: `<p>This is a single plain paragraph with no formatting.</p>`,
  },
  {
    name: "multiple-paragraphs",
    description: "Three sequential paragraphs",
    html: `
      <p>First paragraph of a short document.</p>
      <p>Second paragraph follows normally.</p>
      <p>Third paragraph closes the section.</p>
    `,
  },
  {
    name: "heading-hierarchy",
    description: "h1 / h2 / h3 with body text",
    html: `
      <h1>Document Title</h1>
      <h2>Section One</h2>
      <p>Introductory text under section one.</p>
      <h2>Section Two</h2>
      <p>Introductory text under section two.</p>
      <h3>Subsection</h3>
      <p>Detail text under the subsection.</p>
    `,
  },
  {
    name: "simple-unordered-list",
    description: "Basic `<ul>` with 3 items",
    html: `
      <ul>
        <li>Apples</li>
        <li>Bananas</li>
        <li>Cherries</li>
      </ul>
    `,
  },
  {
    name: "simple-ordered-list",
    description: "Basic `<ol>` with 3 items",
    html: `
      <ol>
        <li>Preheat the oven</li>
        <li>Mix the ingredients</li>
        <li>Bake for 30 minutes</li>
      </ol>
    `,
  },
  {
    name: "ordered-list-rich-inline",
    description: "`<ol>` with `<strong>` + highlighted `<span>` per item",
    html: `
      <h2 style="font-size:15px">Rep leaderboard (top 3)</h2>
      <ol>
        <li><strong>A. Chen</strong> — $840k (<span style="background:#cfc">128% quota</span>)</li>
        <li><strong>M. Ortiz</strong> — $790k (<span style="background:#cfc">119% quota</span>)</li>
        <li><strong>S. Patel</strong> — $755k (<span style="background:#ff0">104% quota</span>)</li>
      </ol>
    `,
  },
  {
    name: "paragraph-and-list",
    description: "Intro paragraph + `<ul>`",
    html: `
      <p>Shopping list for the week:</p>
      <ul>
        <li>Milk</li>
        <li>Bread</li>
        <li>Eggs</li>
      </ul>
    `,
  },
  {
    name: "simple-link",
    description: "One hyperlinked anchor",
    html: `<p>Visit <a href="https://example.com">Example Domain</a> for more info.</p>`,
  },
  {
    name: "multiple-links",
    description: "Two links in one sentence",
    html: `
      <p>
        See <a href="https://example.com/a">link A</a> and
        <a href="https://example.com/b">link B</a> in one sentence.
      </p>
    `,
  },
  {
    name: "basic-inline-formatting",
    description:
      "`<strong>`, `<em>`, nested bold-italic, and explicit CSS cancellation inside inherited styles",
    // Inner spans must emit w:b/w:i/w:caps/w:u val=false (or u@val=none) — otherwise they
    // inherit the parent typography and mixed-style lines diverge from the browser.
    // Table rows use the same inline-run path as paragraphs (cellTypography → collectInlineRuns).
    html: `
      <p>
        This sentence has <strong>bold</strong>, <em>italic</em>, and
        <strong><em>bold italic</em></strong> text.
      </p>
      <p>
        <strong>Bold bookends <span style="font-weight:normal">plain weight</span> here.</strong>
        <em>Italic bookends <span style="font-style:normal">plain style</span> here.</em>
      </p>
      <p>
        <span style="text-transform:uppercase">Caps bookends <span style="text-transform:none">Mixed Case</span> end.</span><br>
        <u>Underline bookends <span style="text-decoration:none">plain line</span> end.</u>
      </p>
      <p>
        <span style="background:#cfc">Left</span><span> </span><span style="background:#ccf">Right</span>
        — lone space in a whitespace-only <code>&lt;span&gt;</code> between siblings.
      </p>
      <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">
        <tr>
          <td><strong>Bold <span style="font-weight:normal">plain</span> bold</strong></td>
          <td><em>Italic <span style="font-style:normal">plain</span> italic</em></td>
        </tr>
        <tr>
          <td style="text-transform:uppercase"><span style="text-transform:none">Mixed</span> case</td>
          <td><u>Under <span style="text-decoration:none">plain</span> line</u></td>
        </tr>
      </table>
    `,
  },
  {
    name: "strikethrough",
    description: "`<s>`, `<del>`, `<strike>` and CSS `text-decoration: line-through` → `w:strike`",
    html: `
      <p>Was <s>$99</s> now $79. <del>Removed clause</del> and <strike>old wording</strike>.</p>
      <p><span style="text-decoration:line-through">CSS line-through</span>,
        <s>struck <span style="text-decoration:none">not struck</span> struck</s>,
        <u><s>underlined and struck</s></u>.</p>
    `,
  },
  {
    name: "pre-code-block",
    description: "Fenced `<pre><code>` + inline `<code>`",
    html: `
      <p>Install and convert:</p>
      <pre style="background:#f5f5f5;padding:12px 14px;border:1px solid #ddd;font-size:13px;line-height:1.45;white-space:pre"><code>npm install dom-docx
const { convertHtmlToDocx } = await import("dom-docx");
const docx = await convertHtmlToDocx(html);</code></pre>
      <p>Save the buffer with <code>writeFile()</code>.</p>
    `,
  },
  {
    name: "simple-table-2x2",
    description: "2-column table, header + one row",
    html: `
      <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">
        <tr><td>Name</td><td>Value</td></tr>
        <tr><td>Alpha</td><td>100</td></tr>
      </table>
    `,
  },
  {
    name: "simple-table-3col",
    description: "3-column table, 3 rows",
    html: `
      <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">
        <tr><td>Item</td><td>Qty</td><td>Price</td></tr>
        <tr><td>Widget</td><td>2</td><td>$9.99</td></tr>
        <tr><td>Gadget</td><td>1</td><td>$14.50</td></tr>
      </table>
    `,
  },
  {
    name: "adjacent-tables",
    description: "Two sibling tables with nothing between them — must not merge into one",
    // docx merges adjacent sibling tables into ONE table (Word + LibreOffice), so a
    // narrow table emitted right after a wide one fused with it and collapsed the wide
    // table to sliver width (RHEL docs: an empty icon-chrome table after each data
    // table smashed the data table to ~1 char). A separator paragraph now keeps them
    // apart; if it regresses, the merged render diverges hard from the browser.
    html: `
      <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">
        <tr><th>Device type</th><th>Kernel name</th><th>Symlink base</th></tr>
        <tr><td>nvme</td><td>/dev/nvme*</td><td>by-id</td></tr>
      </table>
      <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">
        <tr><td>second table</td><td>two columns</td></tr>
      </table>
    `,
  },
  {
    name: "table-colgroup-widths",
    description: "Column widths from `<colgroup>` (wide first column, short cells) + a colspan section row",
    // The first column is fixed at 50% by `<colgroup>` despite holding text no longer
    // than the others. If `<colgroup>` were ignored, dom-docx would content-weight the
    // columns roughly evenly — visibly different from the browser's 50/25/25 — so this
    // catches a colgroup-support regression without pathological wrapping.
    html: `
      <table border="1" cellpadding="4" style="border-collapse:collapse;table-layout:fixed;width:100%">
        <colgroup>
          <col style="width:50%">
          <col style="width:25%">
          <col style="width:25%">
        </colgroup>
        <thead>
          <tr><th align="left">Device type</th><th align="left">Kernel name</th><th align="left">Symlink base</th></tr>
        </thead>
        <tbody>
          <tr><td colspan="3"><strong>Real Devices</strong></td></tr>
          <tr><td>nvme</td><td>/dev/nvme*</td><td>by-id</td></tr>
          <tr><td>scsi</td><td>/dev/sd*</td><td>by-path</td></tr>
          <tr><td>virtio</td><td>/dev/vd*</td><td>by-uuid</td></tr>
        </tbody>
      </table>
    `,
  },
  {
    name: "table-physical-unit-widths",
    description: "Column widths in physical units (pt/mm/cm/in) via `<colgroup>` — each header states its expected width",
    // Browsers resolve pt/mm/cm/in column widths natively, so this is a scorable
    // oracle (same rationale as css-length-units): a regression that misreads a
    // physical unit as px collapses the mm/cm/in columns to slivers (38.1mm →
    // 38.1px) and the grid diverges hard from the browser's 1in/1.5in/2in/2in
    // split. The pins sum to the full 6.5in content width, and each header spells
    // out the width to expect so a human inspecting the DOCX can verify columns
    // with the ruler; short body cells keep wrapping out of the signal.
    html: `
      <table border="1" cellpadding="4" style="border-collapse:collapse;table-layout:fixed;width:100%">
        <colgroup>
          <col style="width:72pt">
          <col style="width:38.1mm">
          <col style="width:5.08cm">
          <col style="width:2in">
        </colgroup>
        <tr>
          <th align="left">72pt = 1in</th>
          <th align="left">38.1mm = 1.5in</th>
          <th align="left">5.08cm = 2in</th>
          <th align="left">2in = 2in</th>
        </tr>
        <tr><td>points</td><td>millimeters</td><td>centimeters</td><td>inches</td></tr>
      </table>
    `,
  },
  {
    name: "css-length-units",
    description: "Physical CSS length units (mm, cm, in, pc) — indents/padding at real distances",
    // Browsers resolve mm/cm/in/pc natively, so this is a scorable oracle: a regression
    // that mis-parses a physical unit as px collapses each indent to ~1/4 and the
    // horizontal ink profile shifts hard. (mm/cm were silently ~3.85x too small before.)
    html: `
      <p>Baseline paragraph at the left margin.</p>
      <p style="margin-left:20mm">Indented 20&nbsp;mm.</p>
      <p style="margin-left:3cm">Indented 3&nbsp;cm.</p>
      <p style="margin-left:1in">Indented 1&nbsp;inch.</p>
      <p style="margin-left:6pc">Indented 6&nbsp;picas (= 1&nbsp;inch).</p>
      <div style="background:#eef2ff;padding:1cm">A block padded 1&nbsp;cm on every side.</div>
    `,
  },
  {
    name: "paragraph-with-line-break",
    description: "Address block with `<br>` tags",
    html: `
      <p>
        Line one of the address.<br>
        Line two of the address.<br>
        Line three of the address.
      </p>
    `,
  },
  {
    name: "admonition-note",
    description: "Docs `note` admonition — box synthesized from class (browser styling via CSS)",
    // The browser paints the box from the stylesheet; the inline path ignores `<style>`
    // and synthesizes the same box from the `admonition note` class (real docs sites
    // style admonitions in shadow DOM / external CSS the inline path can't read). The
    // stylesheet colors match the synthesized defaults so both render the same callout.
    html: `
      <style>
        .admonition { background:#f4f4f5; border-left:3px solid #5a7ea6; padding:10px 12px; }
        .admonition_header { font-weight:bold; }
      </style>
      <p>Custom udev rules live in a specific directory.</p>
      <div class="admonition note">
        <div class="admonition_header">Note</div>
        <div><p>Rules in <code>/etc/udev/rules.d</code> take precedence over the package defaults in <code>/usr/lib/udev/rules.d/</code>.</p></div>
      </div>
      <p>The two directories are merged before use.</p>
    `,
  },
  {
    name: "simple-blockquote",
    description: "Plain blockquote + paragraph",
    html: `
      <blockquote>
        <p>Simplicity is the ultimate sophistication.</p>
      </blockquote>
    `,
  },
  {
    name: "centered-paragraph",
    description: "`text-align: center`",
    html: `<p style="text-align:center">This paragraph is centered.</p>`,
  },
  {
    name: "horizontal-rule",
    description: "Content separated by `<hr>`",
    html: `
      <p>Content above the rule.</p>
      <hr>
      <p>Content below the rule.</p>
    `,
  },
];

/** Stressful HTML — colspan drift, nested structures, asymmetric spacing. */
const EDGE_TEST_CASES: TestCase[] = [
  {
    name: "typography-colors",
    description: "Foreground/background colors, mixed inline & block",
    html: `
      <h1 style="color:#1a1a2e;background:#eaeaea;padding:8px">Heading Alpha</h1>
      <p style="color:#e63946;font-size:18px">Red foreground text with <strong>bold</strong> and <em>italic</em>.</p>
      <p style="background:#457b9d;color:#f1faee;padding:12px">Light text on blue background block.</p>
      <span style="color:#2a9d8f">Inline green</span>
      <span style="color:#e76f51"> and orange siblings.</span>
    `,
  },
  {
    name: "table-mismatched-cells",
    description: "Colspan, short rows, extra cells",
    html: `
      <table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse;width:100%">
        <tr><td>A1</td><td>A2</td><td>A3</td></tr>
        <tr><td>B1</td><td colspan="2">B2 spans two</td></tr>
        <tr><td>C1</td></tr>
        <tr><td>D1</td><td>D2</td><td>D3</td><td>D4 extra cell</td></tr>
      </table>
    `,
  },
  {
    name: "borderless-table",
    description: "Label/value table with `border:none`",
    html: `
      <h2 style="font-size:16px">Connection details</h2>
      <table border="0" cellpadding="8" style="border-collapse:collapse;width:100%;border:none">
        <tr>
          <td style="width:130px;color:#666"><strong>Host</strong></td>
          <td>api.example.com</td>
        </tr>
        <tr>
          <td style="color:#666"><strong>Port</strong></td>
          <td>443</td>
        </tr>
        <tr>
          <td style="color:#666"><strong>Protocol</strong></td>
          <td>HTTPS / REST</td>
        </tr>
        <tr>
          <td style="color:#666"><strong>Auth</strong></td>
          <td>Bearer token</td>
        </tr>
      </table>
    `,
  },
  {
    name: "table-row-backgrounds",
    description: "Shaded `<tr>` bands",
    html: `
      <table border="1" cellpadding="8" style="border-collapse:collapse;width:100%">
        <tr style="background:#1a1a2e;color:#f1faee">
          <td><strong>Item</strong></td>
          <td style="text-align:right"><strong>Value</strong></td>
        </tr>
        <tr><td>Alpha</td><td style="text-align:right">100</td></tr>
        <tr style="background:#f5f5f5"><td><strong>Subtotal</strong></td><td style="text-align:right"><strong>100</strong></td></tr>
        <tr><td>Beta</td><td style="text-align:right;color:#2a9d8f">+12%</td></tr>
      </table>
    `,
  },
  {
    name: "table-cell-padding",
    description: "Per-cell CSS `padding` overrides the table `cellpadding` (browser-native, scorable)",
    // CSS padding on a `<td>`/`<th>` was dropped before — only the table `cellpadding`
    // attribute applied. Columns are pinned 50/50 so padding is the only variable:
    // a regression (padding lost) shrinks the roomy cells' row height and shifts the
    // vertical profile. Short text avoids width-distribution wraps muddying the signal.
    html: `
      <table border="1" cellpadding="4" style="border-collapse:collapse;table-layout:fixed;width:100%">
        <colgroup><col style="width:50%"><col style="width:50%"></colgroup>
        <tr>
          <td style="padding:20px">Roomy (20px)</td>
          <td>Default (4px)</td>
        </tr>
        <tr>
          <td>Default (4px)</td>
          <td style="padding:20px">Roomy (20px)</td>
        </tr>
      </table>
    `,
  },
  {
    name: "table-vertical-text",
    description: "Vertical table header columns via CSS `writing-mode` (narrow rotated labels + horizontal control)",
    // Browsers rotate `writing-mode: vertical-rl` / `sideways-lr` on `<th>` natively and
    // keep the header column one line box wide — the label grows row height, not column
    // width. A regression that emits horizontal text (or content-weights the column by
    // label length) blows out the first column and shifts the whole grid vs the browser.
    // Short body cells keep wrapping out of the signal; fixed layout pins the value column.
    html: `
      <table border="1" cellpadding="6" style="border-collapse:collapse;table-layout:fixed;width:100%">
        <colgroup>
          <col>
          <col style="width:70%">
        </colgroup>
        <tr>
          <th style="writing-mode:vertical-rl">Metric name</th>
          <th align="left">Value</th>
        </tr>
        <tr><td>Revenue</td><td>$1.2M</td></tr>
        <tr><td>Margin</td><td>18%</td></tr>
        <tr>
          <th style="writing-mode:sideways-lr">Notes</th>
          <td>Q4 outlook</td>
        </tr>
      </table>
    `,
  },
  {
    name: "table-empty-cell-row-height",
    description: "Truly empty rows collapse; `&nbsp;`/zero-width rows keep a line box",
    // Browsers keep a full-height line box for cells containing &nbsp;, zero-width
    // space, or <wbr> — only genuinely whitespace-only rows collapse. A regression
    // either squashes the invisible-content rows (spacer-collapse over-applied) or
    // inflates the truly empty ones, shifting the second table's vertical profile.
    html: `
      <p>Empty rows collapse:</p>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="border:1px solid #000">Header A</td><td style="border:1px solid #000">Header B</td></tr>
        <tr><td style="border:1px solid #000"></td><td style="border:1px solid #000"></td></tr>
        <tr><td style="border:1px solid #000">   </td><td style="border:1px solid #000"></td></tr>
        <tr><td style="border:1px solid #000">Footer A</td><td style="border:1px solid #000">Footer B</td></tr>
      </table>
      <p>Invisible content keeps its line box:</p>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="border:1px solid #000">&nbsp;</td><td style="border:1px solid #000"></td></tr>
        <tr><td style="border:1px solid #000">&#8203;</td><td style="border:1px solid #000"></td></tr>
        <tr><td style="border:1px solid #000"><b>&#8203;</b></td><td style="border:1px solid #000"></td></tr>
        <tr style="height:40px"><td style="border:1px solid #000"></td><td style="border:1px solid #000"></td></tr>
        <tr><td style="border:1px solid #000">Placeholder</td><td style="border:1px solid #000">Placeholder</td></tr>
      </table>
    `,
  },
  {
    name: "nested-blockquotes-lists",
    description: "Nested quotes, `<ol>` inside `<ul>`",
    html: `
      <blockquote style="border-left:4px solid #333;padding-left:12px;margin:8px 0">
        Outer quote
        <blockquote style="border-left:4px solid #666;padding-left:12px">
          Nested quote level 2
          <ol>
            <li>Ordered one
              <ul>
                <li>Unordered inside ordered A</li>
                <li>Unordered inside ordered B</li>
              </ul>
            </li>
            <li>Ordered two</li>
          </ol>
        </blockquote>
      </blockquote>
    `,
  },
  {
    name: "inline-vs-block",
    description: "Spans, links, code, styled divs",
    html: `
      <p>
        <span style="background:#ff0">Inline span</span>
        <a href="#">link</a>
        <code>code()</code>
        stretching across the line with more inline content here.
      </p>
      <div style="background:#ddd;padding:8px;margin:8px 0">Block div one</div>
      <p>Paragraph between blocks.</p>
      <div style="background:#ccc;padding:8px">Block div two</div>
    `,
  },
  {
    name: "inline-backgrounds",
    description: "Multi-color inline highlights, bold in shaded span",
    html: `
      <p>
        <span style="background:#cfc">Green highlight</span>
        and
        <span style="background:#ccf">blue highlight</span>
        on one line.
      </p>
      <p>
        Mixed with <span style="background:#fcc"><strong>bold pink</strong></span>
        and plain text after.
      </p>
    `,
  },
  {
    name: "mixed-margins-paddings",
    description: "Asymmetric margin/padding, bordered box",
    html: `
      <div style="margin:40px 20px 10px 60px;padding:16px 32px 8px 12px;background:#f5f5f5">
        Box with asymmetric margin and padding.
      </div>
      <p style="margin-left:80px;padding-top:24px">Indented paragraph with top padding.</p>
      <div style="margin:0;padding:0">
        <div style="margin:12px;padding:4px;border:1px solid #999">Nested margin box</div>
      </div>
    `,
  },
  {
    name: "bordered-shaded-div-width-percent",
    description: "Single bordered/shaded div with `width:50%`, custom font-family, padding and margin",
    html: `<div style="border: 1px solid #c8ccd0; background: #f1f3f5; padding: 5px 8px; margin-bottom: 6px; font-size: 10.5pt; font-family: Noto Sans, sans-serif; color: #111; width:50%">div styling test</div>`,
  },
  {
    name: "border-width-shorthand",
    description:
      "`border-width` shorthand box plus `border-top-width` with `border-style:solid` defaulting the other sides to medium",
    html: `
      <div style="border-width: 2px; border-style: solid; border-color: #cc3333; padding: 12px; margin-bottom: 12px">
        Uniform border-width: 2px box, border-color set separately.
      </div>
      <div style="border-top-width: 14px; border-style: solid; border-color: #2a6f2a; padding: 10px">
        border-top-width: 14px only, border-style: solid fills in a medium-width (3px) border on the other three sides.
      </div>
    `,
  },
  {
    name: "border-width-shorthand-edge-cases",
    description:
      "`border-width` shorthand edge cases: a `0` component mixed with non-zero widths, and `border-width` layered on top of a colored `border` shorthand",
    html: `
      <div style="border-width: 3px 0px; border-style: solid; border-color: #1a6fb0; padding: 10px; margin-bottom: 12px">
        border-width: 3px 0px — top/bottom only, no left/right.
      </div>
      <div style="border: 3px solid #1a6fb0; border-width: 8px; padding: 10px">
        border: 3px solid blue, then border-width: 8px — stays blue at 8px.
      </div>
    `,
  },
  {
    name: "flex-row-horizontal",
    description: "`display:flex; flex-direction:row` — three columns with gap and wrapping content",
    html: `
      <div style="display:flex;flex-direction:row;gap:12px;padding:8px;background:#f0f0f0">
        <div style="background:#ccffcc;padding:8px">
          <strong>Alpha</strong> — persistent attributes for identifying file systems and block devices across every storage backend.
        </div>
        <div style="background:#ccccff;padding:8px">
          <strong>Beta</strong> — a deliberately long column body that must wrap onto several lines without clipping the tail.
        </div>
        <div style="background:#ffcccc;padding:8px">
          <strong>Gamma</strong> — a third card whose text also wraps across two lines.
        </div>
      </div>
    `,
  },
  {
    name: "flex-column-vertical",
    description: "`display:flex; flex-direction:column` — stacked rows with gap",
    html: `
      <div style="display:flex;flex-direction:column;gap:10px;padding:12px;background:#f5f5f5">
        <div style="background:#dddddd;padding:8px">First row</div>
        <div style="background:#bbbbbb;padding:8px">Second row</div>
        <div style="background:#888888;padding:8px;color:#ffffff">Third row</div>
      </div>
    `,
  },
  {
    // Repro for LibreOffice: bordered flex cards wrapping <img> (sales-dashboard charts).
    // No rasterize needed — plain data: PNGs. Nested height wrappers mimic Highcharts mounts.
    name: "flex-row-images",
    description:
      "Flex row of bordered cards each wrapping an `<img>` (LibreOffice overflow repro; no rasterize)",
    html: `
      <h2 style="color:#2d3748;font-size:1.1rem">Revenue Trends</h2>
      <p style="line-height:1.7;margin:0.75rem 0 1rem;color:#475569">
        Q2 revenue climbed each month, finishing 16% above the quarterly target. North America
        drove the majority of growth; LATAM remains below quota but improved in June.
      </p>
      <div style="display:flex;flex-direction:row;gap:24px">
        <div style="flex:1;min-width:0;min-height:320px;border:1px solid #dde3ec;padding:8px;background:#fff">
          <div style="height:300px;position:relative">
            <img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" alt="Monthly revenue">
          </div>
        </div>
        <div style="flex:1;min-width:0;min-height:320px;border:1px solid #dde3ec;padding:8px;background:#fff">
          <div style="height:300px;position:relative">
            <img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" alt="Revenue by region">
          </div>
        </div>
      </div>
    `,
  },
  {
    name: "inline-svg-chart",
    description: "Inline SVG bar chart → native DOCX bands",
    html: `
      <p><strong>Activation funnel</strong></p>
      <figure style="margin:8px 0;text-align:center">
        <svg width="420" height="100" viewBox="0 0 420 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Activation funnel chart">
          <rect x="0" y="60" width="380" height="28" fill="#457b9d" rx="2"/>
          <rect x="40" y="40" width="300" height="28" fill="#2a9d8f" rx="2"/>
          <rect x="80" y="20" width="220" height="28" fill="#e9c46a" rx="2"/>
          <rect x="120" y="0" width="140" height="28" fill="#e76f51" rx="2"/>
          <text x="0" y="98" fill="#666" font-size="11" font-family="Arial">Signup → Trial → Qualified → Closed</text>
        </svg>
        <figcaption style="color:#666;font-size:12px">Fig 1. Illustrative activation funnel</figcaption>
      </figure>
    `,
  },
  {
    name: "rasterize-in-place-chart",
    description: "Complex SVG + canvas rasterized via `rasterizeInPlace` before conversion",
    html: `
      <p><strong>Monthly active users</strong></p>
      <figure style="margin:8px 0;text-align:center">
        <svg width="420" height="160" viewBox="0 0 420 160" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="MAU trend line chart">
          <defs>
            <linearGradient id="mauAreaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#457b9d" stop-opacity="0.35"/>
              <stop offset="100%" stop-color="#457b9d" stop-opacity="0.02"/>
            </linearGradient>
          </defs>
          <line x1="48" y1="16" x2="48" y2="128" stroke="#ccc" stroke-width="1"/>
          <line x1="48" y1="128" x2="404" y2="128" stroke="#ccc" stroke-width="1"/>
          <line x1="48" y1="56" x2="404" y2="56" stroke="#eee" stroke-width="1"/>
          <line x1="48" y1="92" x2="404" y2="92" stroke="#eee" stroke-width="1"/>
          <path d="M48,128 L48,104 L108,88 L168,96 L228,72 L288,80 L348,52 L404,44 L404,128 Z" fill="url(#mauAreaFill)"/>
          <polyline points="48,104 108,88 168,96 228,72 288,80 348,52 404,44" fill="none" stroke="#457b9d" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="108" cy="88" r="4" fill="#457b9d"/>
          <circle cx="228" cy="72" r="4" fill="#457b9d"/>
          <circle cx="348" cy="52" r="4" fill="#457b9d"/>
          <circle cx="404" cy="44" r="4" fill="#457b9d"/>
          <text x="48" y="148" fill="#666" font-size="11" font-family="Arial">Jan</text>
          <text x="168" y="148" fill="#666" font-size="11" font-family="Arial">Mar</text>
          <text x="288" y="148" fill="#666" font-size="11" font-family="Arial">May</text>
          <text x="384" y="148" fill="#666" font-size="11" font-family="Arial">Jun</text>
        </svg>
        <figcaption style="color:#666;font-size:12px">Fig 1. Six-month MAU trend</figcaption>
      </figure>
      <p style="margin-top:12px"><strong>Channel mix</strong></p>
      <canvas id="channelMix" width="420" height="100" aria-label="Channel mix bar chart"></canvas>
      <script>
        (function () {
          var canvas = document.getElementById("channelMix");
          if (!canvas) return;
          var ctx = canvas.getContext("2d");
          if (!ctx) return;
          var bars = [
            { label: "Organic", value: 0.42, color: "#457b9d" },
            { label: "Paid", value: 0.28, color: "#2a9d8f" },
            { label: "Partner", value: 0.18, color: "#e9c46a" },
            { label: "Direct", value: 0.12, color: "#e76f51" },
          ];
          var x = 0;
          var w = canvas.width;
          var h = canvas.height - 18;
          bars.forEach(function (bar) {
            var bw = Math.round(bar.value * w);
            ctx.fillStyle = bar.color;
            ctx.fillRect(x, h * (1 - bar.value), bw, h * bar.value);
            ctx.fillStyle = "#666";
            ctx.font = "11px Arial";
            ctx.fillText(bar.label, x + 4, canvas.height - 4);
            x += bw;
          });
        })();
      </script>
    `,
    convertOptions: {
      rasterizeInPlace: true,
    },
  },
  {
    name: "table-cell-bar-divs",
    description: "CSS bar divs inside table cells",
    html: `
      <table border="1" cellpadding="8" style="border-collapse:collapse;width:100%">
        <tr style="background:#457b9d;color:#f1faee">
          <td><strong>Region</strong></td>
          <td style="text-align:right"><strong>Actual</strong></td>
          <td><strong>Trend</strong></td>
        </tr>
        <tr>
          <td>West</td>
          <td style="text-align:right">$2.41M</td>
          <td><div style="background:#457b9d;height:14px;width:92%;max-width:180px"></div></td>
        </tr>
        <tr>
          <td>East</td>
          <td style="text-align:right">$1.98M</td>
          <td><div style="background:#457b9d;height:14px;width:76%;max-width:180px"></div></td>
        </tr>
        <tr>
          <td>EMEA</td>
          <td style="text-align:right">$1.62M</td>
          <td><div style="background:#457b9d;height:14px;width:68%;max-width:180px"></div></td>
        </tr>
      </table>
    `,
  },
  {
    name: "unicode-emoji-content",
    description: "Emoji in body text",
    html: `
      <h2 style="font-size:15px">✅ What went well</h2>
      <table border="1" cellpadding="10" style="border-collapse:collapse;width:100%">
        <tr>
          <td style="text-align:center;background:#eaeaea"><span style="font-size:22px">📈</span><br><strong>12k</strong><br><span style="color:#666;font-size:12px">Activations</span></td>
          <td style="text-align:center;background:#eaeaea"><span style="font-size:22px">⚡</span><br><strong>68%</strong><br><span style="color:#666;font-size:12px">Retention</span></td>
        </tr>
      </table>
      <ul>
        <li>🥇 <strong>A. Chen</strong> — $840k</li>
        <li>🥈 <strong>M. Ortiz</strong> — $790k</li>
      </ul>
    `,
  },
  {
    name: "image-block",
    description: "`data:` URL `<img>` in a centered paragraph",
    html: `
      <p><strong>Quarterly revenue</strong></p>
      <p style="text-align:center"><img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" alt="Quarterly revenue bar chart"></p>
      <p style="color:#666;font-size:12px">Revenue grew across all three product lines.</p>
    `,
  },
  {
    name: "image-figure",
    description: "`<figure>` → `<img>` + `<figcaption>`",
    html: `
      <figure style="margin:8px 0;text-align:center">
        <img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" alt="Quarterly revenue bar chart">
        <figcaption style="color:#666;font-size:12px">Fig 1. Quarterly revenue by product line</figcaption>
      </figure>
    `,
  },
  {
    name: "tooltip-skipped",
    description: "Heading permalink tooltip (`role=tooltip`) is skipped, not rendered as text",
    // A heading's copy-link control is a tooltip web component; its label ("Copy link")
    // is transient hover content that leaked into the heading text. The stylesheet hides
    // the tooltip in the browser; the inline path ignores `<style>` and drops it via the
    // overlay/tooltip rule — both show just the heading. A regression appends "Copy link".
    html: `
      <style>[role="tooltip"] { display: none; }</style>
      <h2 style="font-size:18px">2.2. udev device naming rules <span role="tooltip">Copy link</span></h2>
      <p>The device naming rules are defined in configuration files under /etc/udev/rules.d.</p>
    `,
  },
  {
    name: "modal-dialog-skipped",
    description: "Figure with a click-to-expand `<dialog>` holding a duplicate image — modal is skipped",
    // Docs sites pair a visible thumbnail with an "expand" modal holding a full-size copy
    // of the same image. The modal is overlay content (hidden until triggered), so its
    // duplicate must not render inline. A closed native `<dialog>` is hidden in the browser
    // too, so both show a single image; a regression that renders modal content would emit
    // the image twice and push the caption down.
    html: `
      <p>The diagram below shows the high-level layout.</p>
      <p><img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" alt="High-level layout diagram"></p>
      <dialog><img src="${TEST_IMAGE_260x140}" width="520" height="280" alt="High-level layout diagram, full size"></dialog>
      <p>Figure 1. High-level layout.</p>
    `,
  },
  {
    name: "ordered-list-lower-alpha",
    description: "`<ol list-style-type:lower-alpha>`",
    html: `
      <p>Steps:</p>
      <ol style="list-style-type:lower-alpha">
        <li>Assess the current state</li>
        <li>Design the target</li>
        <li>Execute the migration</li>
      </ol>
    `,
  },
  {
    name: "ordered-list-upper-roman",
    description: "`<ol list-style-type:upper-roman>`",
    html: `
      <p>Phases:</p>
      <ol style="list-style-type:upper-roman">
        <li>Discovery</li>
        <li>Delivery</li>
        <li>Review</li>
      </ol>
    `,
  },
  {
    name: "unordered-list-square",
    description: "`<ul list-style-type:square>`",
    html: `
      <p>Checklist:</p>
      <ul style="list-style-type:square">
        <li>Backups verified</li>
        <li>Access reviewed</li>
        <li>Runbook updated</li>
      </ul>
    `,
  },
  {
    name: "definition-list-dd-indent",
    description: "`<dl>` glossary: `<dd>` indented 40px (80px when nested), `<dt>` flush",
    // Browsers indent `<dd>` via the UA stylesheet (`margin-inline-start: 40px`); with
    // no inline style that indent has to be supplied by the converter, and it must
    // accumulate through a `<dl>` nested in a `<dd>`. XML-level checks:
    // tools/definition-list-test.ts.
    html: `
      <p><strong>Glossary</strong></p>
      <dl>
        <dt>Twip</dt>
        <dd>A twentieth of a point; Word's layout unit (1440 per inch).</dd>
        <dt>EMU</dt>
        <dd>English Metric Unit, used for drawing sizes (914400 per inch).</dd>
        <dd>Also written as "emu" in DrawingML attributes.</dd>
        <dt>Run</dt>
        <dd>
          <dl>
            <dt>Text run</dt>
            <dd>A stretch of text with one set of character formatting.</dd>
          </dl>
        </dd>
      </dl>
      <p>Paragraph after the list.</p>
    `,
  },
  {
    name: "container-indent-nested-blocks",
    description:
      "Indented `<div>` (margin-left / margin-right): paragraph, list, table, quote, shaded box and flex row inside it stay in its content box",
    // A container's margin offsets every child box in the browser. Each block type has
    // its own carrier in OOXML (w:ind, list level indent, w:tblInd + narrower table,
    // quote indent from the parent edge) — a regression snaps that child back to the
    // page margin while its siblings stay indented. XML-level checks:
    // tools/container-indent-test.ts.
    html: `
      <p><strong>Section notes</strong></p>
      <div style="margin-left:40px">
        <p>Paragraph inside the indented section.</p>
        <ul>
          <li>Bullet inside the section</li>
          <li>Second bullet</li>
        </ul>
        <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">
          <tr><td>Table cell A</td><td>Table cell B</td></tr>
        </table>
        <blockquote style="border-left:4px solid #333;padding-left:12px">Quoted line inside the section.</blockquote>
        <div style="background:#e8eef7;padding:8px">Shaded note inside the section.</div>
        <div style="display:flex;gap:8px;margin-top:8px">
          <div style="background:#ddd;padding:4px 8px">Chip one</div>
          <div style="background:#ddd;padding:4px 8px">Chip two</div>
        </div>
      </div>
      <div style="margin-right:160px">
        <p>This paragraph sits in a container with a wide right margin, so its lines wrap well before the right edge of the page instead of running the full width.</p>
      </div>
      <p>Paragraph back at the page margin.</p>
    `,
  },
  {
    name: "vertical-align-super-sub",
    description: "`vertical-align: super/sub` and `<sup>`/`<sub>` → OOXML superscript/subscript runs",
    html: `
      <p>Area of a circle: A = πr<span style="vertical-align:super;font-size:10px">2</span></p>
      <p>Water molecule: H<span style="vertical-align:sub;font-size:10px">2</span>O</p>
      <p>HTML tags: x<sup>2</sup> and H<sub>2</sub>O in running text.</p>
    `,
  },
  {
    name: "line-height-presets",
    description: "CSS `line-height` presets — single (1), 1.15, 1.5, and double (2) spacing",
    html: `
      <h2 style="margin:0 0 10px">Line height presets</h2>
      <p style="line-height:1;margin:0 0 14px">
        <strong>Single (1.0).</strong>
        The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.
        How vexingly quick daft zebras jump.
      </p>
      <p style="line-height:1.15;margin:0 0 14px">
        <strong>1.15.</strong>
        The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.
        How vexingly quick daft zebras jump.
      </p>
      <p style="line-height:1.5;margin:0 0 14px">
        <strong>1.5.</strong>
        The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.
        How vexingly quick daft zebras jump.
      </p>
      <p style="line-height:2;margin:0">
        <strong>Double (2.0).</strong>
        The quick brown fox jumps over the lazy dog. Pack my box with five dozen liquor jugs.
        How vexingly quick daft zebras jump.
      </p>
    `,
  },
  {
    name: "table-cell-width-vs-border-width",
    description:
      "A `<td>` with `border-width` but no `width` property must not have its column sized from the border value",
    // explicitCellWidthTwips's raw-style regex fallback (used when the "width" CSS
    // property parser didn't produce a value) isn't anchored to a property boundary,
    // so it matches "width:" inside "border-width:" and pins the column to the
    // border's magnitude instead of sizing from content.
    html: `
      <table style="width:100%;border-collapse:collapse">
        <tr>
          <td style="border-width: 8px; border-style: solid; border-color: #1a6fb0; padding:6px">A</td>
          <td style="padding:6px">Cell B has enough text content to naturally take up the rest of the row width.</td>
        </tr>
      </table>
    `,
  },
  {
    name: "table-cell-explicit-zero-border-side",
    description:
      "A `<td>` with `border` on three sides and `border-right-width: 0` must not draw a right border",
    // cellStyleBorders resolves each side as `css.borderRight ?? css.border` — an
    // explicit zero-width side comes back `undefined` from parseInlineStyle (the
    // "0 means no border" convention), which is indistinguishable from "not
    // declared", so the generic `border` shorthand fallback paints the zeroed side
    // anyway.
    html: `
      <table style="width:100%;border-collapse:collapse">
        <tr>
          <td style="border: 2px solid #1a6fb0; border-right-width: 0; padding:8px">
            Border on top/left/bottom, none on the right.
          </td>
          <td style="padding:8px">Adjacent cell.</td>
        </tr>
      </table>
    `,
  },
  {
    name: "table-frame-explicit-zero-border-side",
    description:
      "A `<table>` with `border` on three sides and `border-right-width: 0` must not draw a right frame border",
    // Same fallback pattern as table-cell-explicit-zero-border-side, but at the
    // table-frame level: tableBorderPlan resolves each side as
    // `css.borderRight ?? css.border`, so the zeroed right side still falls back
    // to the table's generic `border` shorthand.
    html: `
      <table style="border: 24px solid #1a6fb0; border-right-width: 0; width:60%; border-collapse:collapse">
        <tr>
          <td style="padding:8px">Frame border on top/left/bottom, none on the right.</td>
        </tr>
      </table>
    `,
  },
  {
    name: "div-explicit-zero-border-side",
    description:
      "A `<div>` with `border` on three sides and `border-right-width: 0` must not draw a right border",
    // Same fallback pattern again, at the block level: buildBlockBorders (css.ts)
    // resolves each side as `css.borderRight ?? css.border`, so a zeroed side on
    // a plain <div> is repainted by the generic `border` shorthand fallback.
    html: `
      <div style="border: 24px solid #1a6fb0; border-right-width: 0; padding:10px; width:60%">
        Border on top/left/bottom, none on the right.
      </div>
    `,
  },
  {
    name: "border-shorthand-unitless-zero",
    description:
      "`border: 0` / `border-right: 0` (no unit) must mean no border, not a visible 1px border",
    // parseBorderShorthand only recognizes a width when it's immediately followed
    // by "px" — a bare "0" (no unit at all) never matches that regex, so it falls
    // through to the shorthand's "no px match" default of widthPx: 1, producing a
    // visible border from a declaration that explicitly asked for none.
    html: `
      <div style="border: 0; padding:10px; margin-bottom:10px">border: 0 (no unit) — should have no border.</div>
      <table style="width:100%;border-collapse:collapse">
        <tr>
          <td style="border: 2px solid #1a6fb0; border-right: 0; padding:8px">
            border-right: 0 (no unit) — should have no right border.
          </td>
          <td style="padding:8px">Adjacent cell.</td>
        </tr>
      </table>
    `,
  },
  {
    name: "border-shorthand-non-px-unit-zero",
    description:
      "`border: 0pt` / `border-right: 0in` (zero in a non-px unit) must mean no border, not a visible 1px border",
    // parseBorderShorthand's width detection only recognized units it converts to
    // px (px/pt/pc/mm/cm/in) or a bare zero, and any of those resolving to 0 means
    // no border — this covers the non-px-unit half of that (0pt/0in/etc, not just
    // a unitless 0).
    html: `
      <div style="border: 0pt; padding:10px; margin-bottom:10px">border: 0pt — should have no border.</div>
      <table style="width:100%;border-collapse:collapse">
        <tr>
          <td style="border: 2px solid #1a6fb0; border-right: 0in; padding:8px">
            border-right: 0in — should have no right border.
          </td>
          <td style="padding:8px">Adjacent cell.</td>
        </tr>
      </table>
    `,
  },
  {
    name: "image-max-width-constraints",
    description: "`<img>` honors `max-width` (px / %) and shrinks to fit a narrow, padded table cell",
    // Images were only clamped to the page-wide MAX_IMAGE_WIDTH_PX: `max-width` was
    // ignored (and `%` misparsed as a length), and an image in a narrow cell was emitted
    // at full size, overflowing the cell. The right cell's own `padding` (not the table
    // `cellpadding`) must also shrink the space available to the image.
    html: `
      <p><strong>max-width:120px</strong></p>
      <p><img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" style="max-width:120px;height:auto" alt="Chart A"></p>
      <p><strong>max-width:25%</strong></p>
      <p><img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" style="max-width:25%;height:auto" alt="Chart B"></p>
      <p><strong>max-width:100% in narrow cells</strong></p>
      <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%;table-layout:fixed">
        <colgroup><col style="width:25%"><col style="width:50%"><col style="width:25%"></colgroup>
        <tr>
          <td><img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" style="max-width:100%;height:auto" alt="Chart C"></td>
          <td>Middle column text that should keep its width.</td>
          <td style="padding:24px"><img src="${TEST_IMAGE_260x140}" width="${TEST_IMAGE_W}" height="${TEST_IMAGE_H}" style="max-width:100%;height:auto" alt="Chart D"></td>
        </tr>
      </table>
    `,
  },
  {
    name: "table-cell-adjacent-nested-tables",
    description: "Two nested tables back-to-back in one cell stay separate (gap from `margin`)",
    // Word merges two tables that touch into one table. Inside a cell, a 2-column table
    // followed directly by a 3-column table must stay two tables with the CSS gap
    // between them, not fuse into one grid.
    html: `
      <table border="1" cellpadding="8" style="border-collapse:collapse;width:100%">
        <tr>
          <td style="width:30%"><strong>Outer cell</strong></td>
          <td>
            <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%;margin-bottom:12px">
              <tr style="background:#dbe9f6"><td>First A</td><td>First B</td></tr>
              <tr><td>1</td><td>2</td></tr>
            </table>
            <table border="1" cellpadding="4" style="border-collapse:collapse;width:100%">
              <tr style="background:#f6e3db"><td>Second A</td><td>Second B</td><td>Second C</td></tr>
              <tr><td>3</td><td>4</td><td>5</td></tr>
            </table>
          </td>
        </tr>
      </table>
    `,
  },
  {
    name: "table-cell-vertical-align",
    description: "`vertical-align: top / middle / bottom` on cells next to a tall cell",
    // Cell `vertical-align` was only parsed for super/sub runs, so every horizontal
    // cell rendered top-aligned in Word regardless of the CSS.
    html: `
      <table border="1" cellpadding="6" style="border-collapse:collapse;width:100%">
        <tr>
          <td style="vertical-align:top">Line 1<br>Line 2<br>Line 3<br>Line 4<br>Line 5<br>Line 6</td>
          <td style="vertical-align:top;background:#eef">top</td>
          <td style="vertical-align:middle;background:#efe">middle</td>
          <td style="vertical-align:bottom;background:#fee">bottom</td>
        </tr>
      </table>
    `,
  },
  {
    name: "table-vertical-text-rotate-180",
    description: "`writing-mode: vertical-rl` + `transform: rotate(180deg)` header reads bottom-to-top",
    // The common "upward" header idiom. Without reading `transform`, the label is
    // emitted top-to-bottom (tbRl) — the opposite reading direction of the browser.
    html: `
      <table border="1" cellpadding="6" style="border-collapse:collapse;width:100%">
        <tr>
          <th style="writing-mode:vertical-rl;transform:rotate(180deg)">Upward label</th>
          <th style="writing-mode:vertical-rl">Downward label</th>
          <th align="left">Value</th>
        </tr>
        <tr><td>A</td><td>B</td><td>$1.2M</td></tr>
      </table>
    `,
  },
  {
    name: "table-vertical-text-multiline",
    description: "Rotated header with `<br>` sizes the row to its longest line, not the joined text",
    // Minimum row height for rotated text was estimated from all lines joined into one
    // string, so a two-line label made the row roughly twice as tall as the browser.
    html: `
      <table border="1" cellpadding="6" style="border-collapse:collapse;width:100%">
        <tr>
          <th style="writing-mode:vertical-rl">Quarterly<br>revenue<br>growth</th>
          <th align="left">Value</th>
        </tr>
        <tr><td>Q1</td><td>12%</td></tr>
      </table>
    `,
  },
  // Covered by non-visual guards instead (the visual harness can't show them):
  // - "Segoe UI Symbol" font mapping → tools/font-family-map-test.ts (LibreOffice on
  //   Linux lacks the font and falls back for both).
  // - page-break scope (one break per container / list) → tools/page-break-scope-test.ts
  //   (the HTML reference is a single screen capture with no pages).
];

export function generateTestCases(): TestCase[] {
  return [...STANDARD_TEST_CASES, ...EDGE_TEST_CASES];
}

export function generateStandardTestCases(): TestCase[] {
  return [...STANDARD_TEST_CASES];
}

export function generateEdgeTestCases(): TestCase[] {
  return [...EDGE_TEST_CASES];
}

/**
 * Fast regression subset (~10 cases) — one anchor per major pattern.
 * Full suite: `npm run score:suite` · subset: `npm run score:suite:priority`
 */
export const PRIORITY_LOOP_CASE_NAMES = [
  "plain-paragraph",
  "simple-unordered-list",
  "simple-ordered-list",
  "simple-table-2x2",
  "simple-link",
  "basic-inline-formatting",
  "paragraph-and-list",
  "table-row-backgrounds",
  "flex-row-horizontal",
  "nested-blockquotes-lists",
] as const;

export type LoopCaseMode = "full" | "priority";

export function generatePriorityTestCases(): TestCase[] {
  const byName = new Map(generateTestCases().map((c) => [c.name, c]));
  const missing = PRIORITY_LOOP_CASE_NAMES.filter((name) => !byName.has(name));
  if (missing.length > 0) {
    throw new Error(`Priority loop cases missing from generator: ${missing.join(", ")}`);
  }
  return PRIORITY_LOOP_CASE_NAMES.map((name) => byName.get(name)!);
}

export function resolveLoopTestCases(mode: LoopCaseMode): TestCase[] {
  return mode === "priority" ? generatePriorityTestCases() : generateTestCases();
}
