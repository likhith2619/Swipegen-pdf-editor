// extract_pdf_positions.js
const fs = require('fs-extra');
const path = require('path');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

async function extract(pdfPath, outPath) {
  const data = new Uint8Array(await fs.readFile(pdfPath));
  const loadingTask = pdfjsLib.getDocument({ data });
  const pdf = await loadingTask.promise;
  const pages = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale: 1.0 });
    const { width, height } = viewport;
    const textContent = await page.getTextContent();
    const items = textContent.items.map((it) => {
      const t = it.transform; // [a,b,c,d,e,f]
      // e,f are x,y (PDF coordinate space with origin at bottom-left)
      const x = t[4];
      const y = t[5];
      return {
        text: it.str,
        transform: t,
        x,
        y,
        dir: it.dir,
        fontName: it.fontName,
      };
    }).filter(i => i.text && i.text.trim());
    pages.push({ page: p, width, height, items });
    console.log(`Extracted page ${p} (${items.length} text items)`);
  }
  const out = { pages };
  await fs.writeFile(outPath, JSON.stringify(out, null, 2), 'utf8');
  console.log(`Saved ${outPath}`);
}

const [,, pdfPath = 'public/template.pdf', outPath = 'public/swipegen_brochure_extracted.json'] = process.argv;
extract(pdfPath, outPath).catch(err => console.error(err));
