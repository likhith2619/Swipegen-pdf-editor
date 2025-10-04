// detect_fonts.js - Extract font information from PDF
const fs = require('fs-extra');
const pdfjsLib = require('pdfjs-dist/legacy/build/pdf.js');

async function detectFonts(pdfPath) {
  try {
    const data = new Uint8Array(await fs.readFile(pdfPath));
    const loadingTask = pdfjsLib.getDocument({ data });
    const pdf = await loadingTask.promise;
    
    console.log(`\n📄 Analyzing PDF: ${pdfPath}`);
    console.log(`📊 Total pages: ${pdf.numPages}`);
    
    const fontInfo = new Set();
    
    for (let p = 1; p <= pdf.numPages; p++) {
      const page = await pdf.getPage(p);
      const textContent = await page.getTextContent();
      
      console.log(`\n📖 Page ${p}:`);
      console.log(`   Text items: ${textContent.items.length}`);
      
      if (textContent.styles) {
        console.log(`   Fonts found:`);
        Object.entries(textContent.styles).forEach(([fontName, style]) => {
          fontInfo.add(fontName);
          console.log(`   - ${fontName}:`);
          console.log(`     Family: ${style.fontFamily || 'Unknown'}`);
          console.log(`     Weight: ${style.fontWeight || 'Unknown'}`);
          console.log(`     Style: ${style.fontStyle || 'Unknown'}`);
        });
      }
      
      // Also check individual text items
      const fonts = new Set();
      textContent.items.forEach(item => {
        if (item.fontName) {
          fonts.add(item.fontName);
        }
      });
      
      if (fonts.size > 0) {
        console.log(`   Font names in text:`);
        fonts.forEach(font => console.log(`   - ${font}`));
      }
    }
    
    console.log(`\n🎯 Summary of all fonts:`);
    Array.from(fontInfo).forEach(font => console.log(`   - ${font}`));
    
    return Array.from(fontInfo);
    
  } catch (error) {
    console.error('❌ Error analyzing PDF:', error.message);
    return [];
  }
}

// Usage
const pdfPath = process.argv[2] || 'template.pdf';
detectFonts(pdfPath).then(fonts => {
  console.log(`\n✅ Font detection complete. Found ${fonts.length} unique fonts.`);
  if (fonts.length === 0) {
    console.log(`\n💡 Tip: Make sure your PDF file exists and contains text.`);
    console.log(`   If template.pdf is empty, upload a real PDF to analyze.`);
  }
});

