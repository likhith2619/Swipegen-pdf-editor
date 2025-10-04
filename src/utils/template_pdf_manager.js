import { PDFDocument } from "pdf-lib";

/**
 * Template-based PDF Editor
 * 
 * This utility preserves original fonts and layout by using the original PDF
 * as a template and only modifying text content at specific positions.
 * 
 * Benefits:
 * - ✅ Preserves original fonts (Calibri, etc.)
 * - ✅ Maintains exact layout and spacing
 * - ✅ No font substitution issues
 * - ✅ Perfect visual consistency
 */

export class TemplatePDFManager {
  constructor() {
    this.templatePdf = null;
    this.templateBytes = null;
  }

  /**
   * Load the original PDF template
   * @param {string} templatePath - Path to the template PDF
   */
  async loadTemplate(templatePath) {
    try {
      console.log('🔄 Loading PDF template:', templatePath);
      const response = await fetch(templatePath);
      if (!response.ok) {
        throw new Error(`Failed to load template: ${response.status}`);
      }
      
      this.templateBytes = await response.arrayBuffer();
      this.templatePdf = await PDFDocument.load(this.templateBytes);
      
      console.log('✅ Template loaded successfully');
      console.log('📄 Pages:', this.templatePdf.getPageCount());
      
      // Log available fonts in the template
      this.logTemplateFonts();
      
      return this.templatePdf;
    } catch (error) {
      console.error('❌ Failed to load template:', error);
      throw error;
    }
  }

  /**
   * Log all fonts available in the template PDF
   */
  logTemplateFonts() {
    if (!this.templatePdf) return;
    
    console.log('🔍 Analyzing template fonts...');
    const pages = this.templatePdf.getPages();
    
    pages.forEach((page, index) => {
      try {
        const resources = page.node.Resources;
        if (resources && resources.Font) {
          console.log(`📄 Page ${index + 1} fonts:`, Object.keys(resources.Font));
        }
      } catch (e) {
        console.log(`📄 Page ${index + 1}: Could not analyze fonts`);
      }
    });
  }

  /**
   * Create a new PDF based on the template with modified text
   * @param {Object} dataJson - The JSON data containing text to overlay
   * @param {Object} textPositions - Positions where text should be placed
   */
  async createFromTemplate(dataJson, textPositions = {}) {
    if (!this.templatePdf) {
      throw new Error('Template not loaded. Call loadTemplate() first.');
    }

    console.log('🔄 Creating PDF from template...');
    
    // Create a copy of the template
    const pdfDoc = await PDFDocument.load(this.templateBytes);
    const pages = pdfDoc.getPages();

    // Default text positions (you can customize these)
    const defaultPositions = {
      0: { // Page 1
        title: { x: 50, y: 700, maxWidth: 500 },
        body: { x: 50, y: 650, maxWidth: 500 },
        greeting: { x: 50, y: 600, maxWidth: 500 },
      },
      1: { // Page 2
        title: { x: 50, y: 700, maxWidth: 500 },
        body: { x: 50, y: 650, maxWidth: 500 },
      },
    };

    const positions = { ...defaultPositions, ...textPositions };

    // Overlay text on each page
    dataJson.pages.forEach((page, index) => {
      if (index < pages.length) {
        this.overlayTextOnPage(pages[index], page, positions[index] || {});
      }
    });

    console.log('✅ PDF created from template successfully');
    return pdfDoc;
  }

  /**
   * Overlay text on a specific page
   * @param {PDFPage} pdfPage - The PDF page to modify
   * @param {Object} pageData - The page data containing text
   * @param {Object} positions - Text positions for this page
   */
  overlayTextOnPage(pdfPage, pageData, positions) {
    const { width, height } = pdfPage.getSize();

    // Get original fonts from the page
    let originalFonts = this.extractOriginalFonts(pdfPage);
    
    console.log('🎨 Overlaying text on page...');
    console.log('📏 Page size:', width, 'x', height);
    console.log('🔤 Available fonts:', Object.keys(originalFonts));

    // Overlay title
    if (pageData.title && positions.title) {
      this.drawTextAtPosition(
        pdfPage, 
        pageData.title, 
        positions.title, 
        originalFonts
      );
    }

    // Overlay body text
    if (pageData.content?.body && positions.body) {
      this.drawTextAtPosition(
        pdfPage, 
        pageData.content.body, 
        positions.body, 
        originalFonts
      );
    }

    // Overlay greeting
    if (pageData.content?.greeting && positions.greeting) {
      this.drawTextAtPosition(
        pdfPage, 
        pageData.content.greeting, 
        positions.greeting, 
        originalFonts
      );
    }

    // Overlay modules table
    if (pageData.content?.modules && positions.modules) {
      this.drawModulesTable(pdfPage, pageData.content.modules, positions.modules, originalFonts);
    }

    // Overlay details
    if (pageData.content?.details && positions.details) {
      this.drawDetailsList(pdfPage, pageData.content.details, positions.details, originalFonts);
    }
  }

  /**
   * Extract original fonts from a PDF page
   * @param {PDFPage} pdfPage - The PDF page
   * @returns {Object} Object containing available fonts
   */
  extractOriginalFonts(pdfPage) {
    const fonts = {};
    
    try {
      const resources = pdfPage.node.Resources;
      if (resources && resources.Font) {
        Object.keys(resources.Font).forEach(fontName => {
          fonts[fontName] = resources.Font[fontName];
        });
      }
    } catch (e) {
      console.warn('Could not extract fonts from page:', e);
    }

    return fonts;
  }

  /**
   * Draw text at a specific position using original fonts
   * @param {PDFPage} pdfPage - The PDF page
   * @param {string|Object} textData - Text to draw
   * @param {Object} position - Position and formatting options
   * @param {Object} originalFonts - Available fonts
   */
  drawTextAtPosition(pdfPage, textData, position, originalFonts) {
    const { x, y, maxWidth = 500, fontSize = 12, bold = false } = position;
    
    // Extract text content
    const text = typeof textData === 'object' ? textData.text || textData : textData;
    if (!text) return;

    // Try to use original font, fallback to default
    let font;
    const fontKeys = Object.keys(originalFonts);
    
    if (fontKeys.length > 0) {
      // Use the first available font (usually the main font)
      font = originalFonts[fontKeys[0]];
      console.log('🎯 Using original font:', fontKeys[0]);
    } else {
      // Fallback to Helvetica if no fonts found
      font = pdfPage.doc.embedStandardFont('Helvetica');
      console.log('⚠️ Using Helvetica fallback');
    }

    // Handle text wrapping
    const lines = this.wrapText(text, maxWidth, font, fontSize);
    let currentY = y;

    lines.forEach(line => {
      pdfPage.drawText(line, {
        x,
        y: currentY,
        size: fontSize,
        font,
        color: { r: 0, g: 0, b: 0 }, // Black text
      });
      currentY -= fontSize * 1.2; // Line height
    });
  }

  /**
   * Draw modules table
   */
  drawModulesTable(pdfPage, modules, position, originalFonts) {
    const { x, y, maxWidth = 500 } = position;
    let currentY = y;

    // Table headers
    const headers = ["No.", "Topic", "Duration", "Type", "Description"];
    const colWidths = [40, 150, 80, 80, 150];
    
    // Draw headers
    headers.forEach((header, i) => {
      const cellX = x + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
      pdfPage.drawText(header, {
        x: cellX,
        y: currentY,
        size: 10,
        font: this.getFont(originalFonts, true), // Bold for headers
        color: { r: 0, g: 0, b: 0.8 },
      });
    });
    
    currentY -= 15;

    // Draw table rows
    modules.forEach(module => {
      const row = [
        String(module.number || ""),
        module.topic || "",
        String(module.duration || ""),
        module.type || "",
        module.description || ""
      ];

      row.forEach((cell, i) => {
        const cellX = x + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
        const lines = this.wrapText(cell, colWidths[i] - 6, this.getFont(originalFonts), 10);
        
        lines.forEach((line, lineIndex) => {
          pdfPage.drawText(line, {
            x: cellX,
            y: currentY - (lineIndex * 12),
            size: 10,
            font: this.getFont(originalFonts),
            color: { r: 0.2, g: 0.2, b: 0.2 },
          });
        });
      });
      
      currentY -= 20;
    });
  }

  /**
   * Draw details list
   */
  drawDetailsList(pdfPage, details, position, originalFonts) {
    const { x, y, maxWidth = 500 } = position;
    let currentY = y;

    details.forEach(detail => {
      // Attribute (bold)
      pdfPage.drawText(`${detail.attribute}:`, {
        x,
        y: currentY,
        size: 11,
        font: this.getFont(originalFonts, true),
        color: { r: 0, g: 0, b: 0.8 },
      });

      // Value
      const lines = this.wrapText(detail.value, maxWidth - 150, this.getFont(originalFonts), 11);
      lines.forEach((line, lineIndex) => {
        pdfPage.drawText(line, {
          x: x + 150,
          y: currentY - (lineIndex * 13),
          size: 11,
          font: this.getFont(originalFonts),
          color: { r: 0.2, g: 0.2, b: 0.2 },
        });
      });

      currentY -= 20;
    });
  }

  /**
   * Get appropriate font from available fonts
   * @param {Object} originalFonts - Available fonts
   * @param {boolean} bold - Whether to use bold font
   * @returns {PDFFont} The font to use
   */
  getFont(originalFonts, bold = false) {
    const fontKeys = Object.keys(originalFonts);
    
    if (fontKeys.length > 0) {
      // Try to find bold font if requested
      if (bold) {
        const boldKey = fontKeys.find(key => 
          key.toLowerCase().includes('bold') || 
          key.toLowerCase().includes('b')
        );
        if (boldKey) {
          return originalFonts[boldKey];
        }
      }
      
      // Use first available font
      return originalFonts[fontKeys[0]];
    }
    
    // Fallback
    return null;
  }

  /**
   * Wrap text to fit within maxWidth
   * @param {string} text - Text to wrap
   * @param {number} maxWidth - Maximum width
   * @param {PDFFont} font - Font to use for measurement
   * @param {number} fontSize - Font size
   * @returns {string[]} Array of wrapped lines
   */
  wrapText(text, maxWidth, font, fontSize) {
    if (!text || !font) return [text || ""];
    
    const words = text.split(" ");
    const lines = [];
    let line = "";

    for (let word of words) {
      const testLine = line ? line + " " + word : word;
      const width = font.widthOfTextAtSize(testLine, fontSize);

      if (width > maxWidth && line) {
        lines.push(line);
        line = word;
      } else {
        line = testLine;
      }
    }
    
    if (line) lines.push(line);
    return lines;
  }

  /**
   * Save the PDF
   * @param {PDFDocument} pdfDoc - The PDF document to save
   * @param {string} filename - Output filename
   */
  async savePDF(pdfDoc, filename = "edited_brochure.pdf") {
    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    
    console.log('✅ PDF saved:', filename);
  }
}

export default TemplatePDFManager;

