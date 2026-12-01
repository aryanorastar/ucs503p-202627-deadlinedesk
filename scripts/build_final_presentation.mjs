// Rebuild the final evaluation deck from scripts/deck/deck.html.
// The page is rendered with Chromium, so the PDF, the PowerPoint and the previews look the same on any machine
// and need none of the deck's fonts installed. The PowerPoint holds one picture per slide.
//
// Needs Node with playwright-core, a Chromium build, and uv (it fetches python-pptx and pypdf for the last step).
//   PLAYWRIGHT_CORE=/path/to/node_modules/playwright-core CHROMIUM=/path/to/chrome node scripts/build_final_presentation.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs/submission/09-final-presentation');
const TMP = path.join(ROOT, 'tmp/final-deck');
const TITLE = 'DeadlineDesk Final Project Presentation';
const AUTHORS = 'Aryan Gupta, Aksh Goyal, Naveen Bansal';
const SECTIONS = ['Introduction', 'Background', 'Problem Statement', 'Your Solution', 'Results'];
const stem = (index) => `slide-${String(index + 1).padStart(2, '0')}`;

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || 'playwright-core');
await fs.mkdir(path.join(OUT, 'slides'), { recursive: true });
await fs.mkdir(TMP, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, headless: true });

async function open(deviceScaleFactor) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor })).newPage();
  const problems = [];
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('requestfailed', (request) => problems.push(`missing ${request.url()}`));
  await page.goto(`file://${path.join(ROOT, 'scripts/deck/deck.html')}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForLoadState('networkidle');
  if (problems.length) throw new Error(problems.join('\n'));
  return page;
}

// Full-resolution pictures for the PowerPoint, then smaller previews for the documentation site.
const page = await open(2);
const specs = await page.evaluate(() => [...document.querySelectorAll('.slide')].map((slide) => ({
  title: slide.dataset.title, section: Number(slide.dataset.s), notes: slide.dataset.notes,
  text: [...slide.querySelectorAll('h1, h2, p, li, strong, figcaption, td, .node, .seg, .g-name, .stamp, .stamp-lg')].filter((el) => !el.closest('.rail')).map((el) => el.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).join('. ').slice(0, 900),
})));
// Fail the build if anything leaves its slide or runs under the footer rail.
const spills = await page.evaluate(() => [...document.querySelectorAll('.slide')].flatMap((slide, index) => {
  const box = slide.getBoundingClientRect(), rail = slide.querySelector('.rail')?.getBoundingClientRect();
  return [...slide.querySelectorAll('*')].filter((el) => !el.closest('.rail') && !el.closest('svg') && el.getClientRects().length).some((el) => { const r = el.getBoundingClientRect(); return r.right > box.right + 1 || r.left < box.left - 1 || r.bottom > (rail ? rail.top - 6 : box.bottom) + 1; }) ? [index + 1] : [];
}));
if (spills.length) throw new Error(`Content overflows on slide ${spills.join(', ')}`);
const slides = page.locator('.slide');
for (let index = 0; index < specs.length; index++) await slides.nth(index).screenshot({ path: path.join(TMP, `${stem(index)}.png`) });
await page.emulateMedia({ media: 'screen' });
await page.pdf({ path: path.join(OUT, 'DeadlineDesk_Final_Presentation.pdf'), width: '1280px', height: '720px', printBackground: true, preferCSSPageSize: true });
const preview = await open(1.5);
for (let index = 0; index < specs.length; index++) await preview.locator('.slide').nth(index).screenshot({ path: path.join(OUT, 'slides', `${stem(index)}.png`) });
await browser.close();

await fs.writeFile(path.join(TMP, 'slides.json'), JSON.stringify(specs, null, 2) + '\n');
execFileSync('uv', ['run', '--quiet', '--no-project', '--with', 'python-pptx', '--with', 'pypdf', 'python', '-c', `
import json, os, sys
from pptx import Presentation
from pptx.util import Emu
from pypdf import PdfReader, PdfWriter
tmp, out, title, authors = sys.argv[1:5]
specs = json.load(open(os.path.join(tmp, 'slides.json')))
deck = Presentation()
deck.slide_width, deck.slide_height = Emu(12192000), Emu(6858000)
for index, spec in enumerate(specs, start=1):
    slide = deck.slides.add_slide(deck.slide_layouts[6])
    picture = slide.shapes.add_picture(os.path.join(tmp, f'slide-{index:02d}.png'), 0, 0, deck.slide_width, deck.slide_height)
    picture.name = spec['title']
    picture._element.nvPicPr.cNvPr.set('descr', spec['text'])  # read aloud by screen readers
deck.core_properties.title, deck.core_properties.author, deck.core_properties.last_modified_by = title, authors, 'DeadlineDesk Team'
deck.core_properties.subject = 'UCS503P final evaluation, 1 December 2026'
deck.save(os.path.join(out, 'DeadlineDesk_Final_Presentation.pptx'))
pdf = os.path.join(out, 'DeadlineDesk_Final_Presentation.pdf')
reader = PdfReader(pdf)
assert len(reader.pages) == len(specs), f'{len(reader.pages)} PDF pages for {len(specs)} slides'
writer = PdfWriter(clone_from=reader)
writer.add_metadata({'/Title': title, '/Author': authors, '/Subject': 'UCS503P final evaluation, 1 December 2026'})
with open(pdf + '.tmp', 'wb') as handle: writer.write(handle)
os.replace(pdf + '.tmp', pdf)
`, TMP, OUT, TITLE, AUTHORS], { stdio: 'inherit' });

await fs.writeFile(path.join(OUT, 'README.md'), `# Final project presentation

[View the PDF](DeadlineDesk_Final_Presentation.pdf) · [PowerPoint](DeadlineDesk_Final_Presentation.pptx) · [Deck source](https://github.com/aryanorastar/ucs503p-202627-deadlinedesk/blob/master/scripts/deck/deck.html)

Evaluation: **1 December 2026, 8:00 AM, Lab 105**. The presentation follows the required order: ${SECTIONS.join(', ')}. The rail at the foot of each slide shows the current section.

The ${specs.length} slides cover the implemented application, its interface, eight UML types, schedule, 36 passing automated cases and the demonstration setup. The public application is hosted as a container on Railway; see the [current live demo instructions](../../live-demo.md) for the address and the local fallback.

The deck uses the application's own typefaces, colours, ledger rows and stamps. It is written as one HTML page and rendered by \`scripts/build_final_presentation.mjs\`, so the PowerPoint holds one picture per slide: change the HTML and rebuild to edit a slide. Slides 7, 15 and 16 redraw the component diagram, the deployment diagram and the Gantt chart in the deck's style; the draw.io files remain their source.

## Slide previews

${specs.map((spec, index) => `### ${index + 1}. ${spec.title}

${SECTIONS[spec.section - 1]}

![Slide ${index + 1}: ${spec.title}](slides/${stem(index)}.png)

${spec.notes}`).join('\n\n')}
`);
console.log(`Saved ${specs.length} slides, PDF, PowerPoint and previews in ${OUT}`);
