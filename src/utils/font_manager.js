// font_manager.js - Smart font loading and embedding
import { StandardFonts } from 'pdf-lib';

class FontManager {
  constructor() {
    this.fontCache = new Map();
    this.fontMap = {
      // Common font mappings
      'OpenSans-Regular': '/fonts/OpenSans-Regular.ttf',
      'OpenSans-Bold': '/fonts/OpenSans-Bold.ttf',
      'OpenSans-BoldItalic': '/fonts/OpenSans-BoldItalic.ttf',
      'Poppins-Regular': '/fonts/Poppins-Regular.ttf',
      'Poppins-Bold': '/fonts/Poppins-Bold.ttf',
      'Inter-Regular': '/fonts/Inter-Regular.ttf',
      'Inter-Bold': '/fonts/Inter-Bold.ttf',
      'Roboto-Regular': '/fonts/Roboto-Regular.ttf',
      'Roboto-Bold': '/fonts/Roboto-Bold.ttf',
      // Fallback mappings
      'Helvetica': '/fonts/OpenSans-Regular.ttf',
      'Times-Roman': '/fonts/OpenSans-Regular.ttf',
      'Courier': '/fonts/OpenSans-Regular.ttf'
    };
  }

  async loadFont(pdfDoc, fontName) {
    // Check cache first
    if (this.fontCache.has(fontName)) {
      return this.fontCache.get(fontName);
    }

    try {
      // Try to load from font map
      const fontPath = this.fontMap[fontName] || this.fontMap['Helvetica'];
      const response = await fetch(fontPath);
      
      if (response.ok) {
        const fontBytes = await response.arrayBuffer();
        const embeddedFont = await pdfDoc.embedFont(new Uint8Array(fontBytes));
        this.fontCache.set(fontName, embeddedFont);
        console.log(`✅ Loaded custom font: ${fontName} from ${fontPath}`);
        return embeddedFont;
      }
    } catch (error) {
      console.warn(`⚠️ Could not load custom font ${fontName}:`, error.message);
    }

    // Fallback to standard fonts
    const standardFontMap = {
      'OpenSans-Regular': 'Helvetica',
      'OpenSans-Bold': 'HelveticaBold',
      'OpenSans-BoldItalic': 'HelveticaBold',
      'Poppins-Regular': 'Helvetica',
      'Poppins-Bold': 'HelveticaBold',
      'Inter-Regular': 'Helvetica',
      'Inter-Bold': 'HelveticaBold',
      'Roboto-Regular': 'Helvetica',
      'Roboto-Bold': 'HelveticaBold',
      'Helvetica': 'Helvetica',
      'Times-Roman': 'TimesRoman',
      'Courier': 'Courier'
    };

    const standardFontName = standardFontMap[fontName] || 'Helvetica';
    const standardFont = await pdfDoc.embedFont(StandardFonts[standardFontName]);
    this.fontCache.set(fontName, standardFont);
    console.log(`📝 Using standard font: ${standardFontName} for ${fontName}`);
    return standardFont;
  }

  // Smart font selection based on text content
  selectFont(fontName, isBold = false, isItalic = false) {
    if (isBold && isItalic) {
      return fontName.replace(/Regular|Normal/, 'BoldItalic') || fontName + 'BoldItalic';
    } else if (isBold) {
      return fontName.replace(/Regular|Normal/, 'Bold') || fontName + 'Bold';
    } else if (isItalic) {
      return fontName.replace(/Regular|Normal/, 'Italic') || fontName + 'Italic';
    }
    return fontName;
  }

  // Get font info from PDF text item
  getFontInfo(textItem) {
    const fontName = textItem.fontName || 'Helvetica';
    const style = textItem.style || {};
    
    return {
      name: fontName,
      isBold: style.fontWeight === 'bold' || fontName.toLowerCase().includes('bold'),
      isItalic: style.fontStyle === 'italic' || fontName.toLowerCase().includes('italic'),
      size: textItem.fontSize || 12
    };
  }
}

// Export for use in components
export { FontManager };
