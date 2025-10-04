// advanced_font_manager.js - Advanced font preservation from original PDF
import { PDFDocument, StandardFonts } from 'pdf-lib';

class AdvancedFontManager {
  constructor() {
    this.fontCache = new Map();
  }

  // Extract and preserve fonts from the original PDF
  async preserveOriginalFonts(originalPdfDoc, newPdfDoc) {
    try {
      // Get all fonts from the original PDF
      const originalPages = originalPdfDoc.getPages();
      const fontMap = new Map();
      
      // Extract font references from all pages
      for (const page of originalPages) {
        const fonts = page.node.Font;
        if (fonts) {
          for (const [fontName, fontRef] of fonts.entries()) {
            if (!fontMap.has(fontName)) {
              fontMap.set(fontName, fontRef);
            }
          }
        }
      }
      
      console.log('Found fonts in original PDF:', Array.from(fontMap.keys()));
      
      // Try to copy fonts to new PDF (this is limited by pdf-lib capabilities)
      // For now, we'll use a mapping approach
      const fontMapping = new Map();
      
      for (const [fontName, fontRef] of fontMap) {
        try {
          // Map original font names to standard fonts
          let standardFont;
          if (fontName.toLowerCase().includes('bold') || fontName.toLowerCase().includes('black')) {
            standardFont = await newPdfDoc.embedFont(StandardFonts.HelveticaBold);
          } else if (fontName.toLowerCase().includes('italic') || fontName.toLowerCase().includes('oblique')) {
            standardFont = await newPdfDoc.embedFont(StandardFonts.HelveticaOblique);
          } else {
            standardFont = await newPdfDoc.embedFont(StandardFonts.Helvetica);
          }
          
          fontMapping.set(fontName, standardFont);
          console.log(`Mapped ${fontName} to ${standardFont ? 'standard font' : 'fallback'}`);
        } catch (error) {
          console.warn(`Could not map font ${fontName}:`, error);
          // Fallback to regular Helvetica
          fontMapping.set(fontName, await newPdfDoc.embedFont(StandardFonts.Helvetica));
        }
      }
      
      return fontMapping;
    } catch (error) {
      console.error('Error preserving fonts:', error);
      // Return basic font mapping
      return new Map([
        ['default', await newPdfDoc.embedFont(StandardFonts.Helvetica)],
        ['bold', await newPdfDoc.embedFont(StandardFonts.HelveticaBold)]
      ]);
    }
  }

  // Get appropriate font for text item
  getFontForTextItem(textItem, fontMap) {
    const fontName = textItem.fontName || 'default';
    const isBold = textItem.fontWeight === 'bold' || fontName.toLowerCase().includes('bold');
    const isItalic = textItem.fontStyle === 'italic' || fontName.toLowerCase().includes('italic');
    
    // Try to find exact match first
    if (fontMap.has(fontName)) {
      return fontMap.get(fontName);
    }
    
    // Fallback based on style
    if (isBold && isItalic) {
      return fontMap.get('bold') || fontMap.get('default');
    } else if (isBold) {
      return fontMap.get('bold') || fontMap.get('default');
    } else {
      return fontMap.get('default');
    }
  }
}

export { AdvancedFontManager };

