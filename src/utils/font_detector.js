import { PDFDocument } from "pdf-lib";

/**
 * Font Detection Utility
 * 
 * This utility helps identify fonts used in existing PDFs so you can
 * match them exactly in your generated PDFs.
 */

export class FontDetector {
  constructor() {
    this.detectedFonts = [];
  }

  /**
   * Analyze a PDF file and extract font information
   * @param {string|ArrayBuffer} pdfInput - PDF file path or ArrayBuffer
   * @returns {Object} Font analysis results
   */
  async analyzePDF(pdfInput) {
    try {
      console.log('🔍 Starting font analysis...');
      
      let pdfBytes;
      if (typeof pdfInput === 'string') {
        // Load from URL/path
        const response = await fetch(pdfInput);
        pdfBytes = await response.arrayBuffer();
      } else {
        // Use provided ArrayBuffer
        pdfBytes = pdfInput;
      }

      const pdfDoc = await PDFDocument.load(pdfBytes);
      const pages = pdfDoc.getPages();
      
      console.log(`📄 Analyzing ${pages.length} pages...`);

      const analysis = {
        totalPages: pages.length,
        fonts: {},
        pageFonts: [],
        recommendations: []
      };

      // Analyze each page
      pages.forEach((page, pageIndex) => {
        const pageAnalysis = this.analyzePage(page, pageIndex);
        analysis.pageFonts.push(pageAnalysis);
        
        // Merge fonts into main analysis
        Object.keys(pageAnalysis.fonts).forEach(fontName => {
          if (!analysis.fonts[fontName]) {
            analysis.fonts[fontName] = {
              name: fontName,
              pages: [],
              usage: 0,
              properties: pageAnalysis.fonts[fontName]
            };
          }
          analysis.fonts[fontName].pages.push(pageIndex);
          analysis.fonts[fontName].usage++;
        });
      });

      // Generate recommendations
      analysis.recommendations = this.generateRecommendations(analysis.fonts);

      console.log('✅ Font analysis complete');
      console.log('📊 Results:', analysis);
      
      return analysis;
    } catch (error) {
      console.error('❌ Font analysis failed:', error);
      throw error;
    }
  }

  /**
   * Analyze fonts on a specific page
   * @param {PDFPage} page - The PDF page
   * @param {number} pageIndex - Page index
   * @returns {Object} Page font analysis
   */
  analyzePage(page, pageIndex) {
    const pageAnalysis = {
      pageIndex,
      fonts: {},
      textContent: [],
      recommendations: []
    };

    try {
      // Extract font resources
      const resources = page.node.Resources;
      if (resources && resources.Font) {
        Object.keys(resources.Font).forEach(fontName => {
          const font = resources.Font[fontName];
          pageAnalysis.fonts[fontName] = {
            type: font.constructor.name,
            subtype: font.Subtype?.name || 'Unknown',
            baseFont: font.BaseFont?.name || fontName,
            encoding: font.Encoding?.name || 'Unknown'
          };
        });
      }

      // Try to extract text content (if possible)
      try {
        const textContent = page.getTextContent();
        pageAnalysis.textContent = textContent.items.map(item => ({
          text: item.str,
          font: item.fontName,
          fontSize: item.height,
          x: item.transform[4],
          y: item.transform[5]
        }));
      } catch (e) {
        console.log(`Could not extract text from page ${pageIndex}`);
      }

    } catch (error) {
      console.warn(`Error analyzing page ${pageIndex}:`, error);
    }

    return pageAnalysis;
  }

  /**
   * Generate font recommendations based on analysis
   * @param {Object} fonts - Detected fonts
   * @returns {Array} Recommendations
   */
  generateRecommendations(fonts) {
    const recommendations = [];
    const fontNames = Object.keys(fonts);

    if (fontNames.length === 0) {
      recommendations.push({
        type: 'warning',
        message: 'No fonts detected in PDF',
        action: 'Check if PDF is corrupted or uses unusual font embedding'
      });
      return recommendations;
    }

    // Analyze font usage
    const sortedFonts = fontNames
      .map(name => ({ name, ...fonts[name] }))
      .sort((a, b) => b.usage - a.usage);

    // Primary font recommendation
    const primaryFont = sortedFonts[0];
    recommendations.push({
      type: 'primary',
      message: `Primary font: ${primaryFont.name}`,
      action: `Use this font for most text content. Used on ${primaryFont.pages.length} pages.`,
      fontName: primaryFont.name,
      properties: primaryFont.properties
    });

    // Secondary fonts
    if (sortedFonts.length > 1) {
      sortedFonts.slice(1).forEach(font => {
        recommendations.push({
          type: 'secondary',
          message: `Secondary font: ${font.name}`,
          action: `Used on ${font.pages.length} pages. Consider for headings or special text.`,
          fontName: font.name,
          properties: font.properties
        });
      });
    }

    // Font file recommendations
    recommendations.push({
      type: 'files',
      message: 'Font Files Needed',
      action: 'Download these font files and place in /public/fonts/:',
      files: this.getFontFileRecommendations(sortedFonts)
    });

    return recommendations;
  }

  /**
   * Get font file recommendations
   * @param {Array} fonts - Sorted fonts by usage
   * @returns {Array} Font file recommendations
   */
  getFontFileRecommendations(fonts) {
    const recommendations = [];

    fonts.forEach(font => {
      const baseFont = font.properties?.baseFont || font.name;
      
      // Common font mappings
      const fontMappings = {
        'Calibri': ['Calibri.ttf', 'Calibri-Bold.ttf'],
        'Arial': ['Arial.ttf', 'Arial-Bold.ttf'],
        'Times': ['Times-Roman.ttf', 'Times-Bold.ttf'],
        'Helvetica': ['Helvetica.ttf', 'Helvetica-Bold.ttf'],
        'OpenSans': ['OpenSans-Regular.ttf', 'OpenSans-Bold.ttf'],
        'Roboto': ['Roboto-Regular.ttf', 'Roboto-Bold.ttf']
      };

      // Find matching font family
      const fontFamily = Object.keys(fontMappings).find(family => 
        baseFont.toLowerCase().includes(family.toLowerCase())
      );

      if (fontFamily) {
        recommendations.push({
          fontName: font.name,
          baseFont: baseFont,
          files: fontMappings[fontFamily],
          downloadUrl: this.getFontDownloadUrl(fontFamily)
        });
      } else {
        recommendations.push({
          fontName: font.name,
          baseFont: baseFont,
          files: [`${baseFont}.ttf`, `${baseFont}-Bold.ttf`],
          downloadUrl: 'https://fonts.google.com/',
          note: 'Custom font - search for exact font name'
        });
      }
    });

    return recommendations;
  }

  /**
   * Get download URL for common fonts
   * @param {string} fontFamily - Font family name
   * @returns {string} Download URL
   */
  getFontDownloadUrl(fontFamily) {
    const urls = {
      'Calibri': 'https://fonts.google.com/specimen/Calibri',
      'Arial': 'https://fonts.google.com/specimen/Arial',
      'Times': 'https://fonts.google.com/specimen/Times+New+Roman',
      'Helvetica': 'https://fonts.google.com/specimen/Helvetica',
      'OpenSans': 'https://fonts.google.com/specimen/Open+Sans',
      'Roboto': 'https://fonts.google.com/specimen/Roboto'
    };

    return urls[fontFamily] || 'https://fonts.google.com/';
  }

  /**
   * Generate a detailed report
   * @param {Object} analysis - Font analysis results
   * @returns {string} Formatted report
   */
  generateReport(analysis) {
    let report = `
# PDF Font Analysis Report

## Summary
- **Total Pages**: ${analysis.totalPages}
- **Unique Fonts**: ${Object.keys(analysis.fonts).length}

## Fonts Detected
`;

    Object.values(analysis.fonts).forEach(font => {
      report += `
### ${font.name}
- **Usage**: ${font.usage} pages
- **Pages**: ${font.pages.join(', ')}
- **Type**: ${font.properties?.type || 'Unknown'}
- **Base Font**: ${font.properties?.baseFont || 'Unknown'}
`;
    });

    report += `
## Recommendations
`;

    analysis.recommendations.forEach(rec => {
      report += `
### ${rec.type.toUpperCase()}: ${rec.message}
${rec.action}
`;
      
      if (rec.files) {
        report += `
**Required Files:**
`;
        rec.files.forEach(file => {
          report += `- ${file.fontName}: ${file.files.join(', ')}\n`;
          if (file.downloadUrl) {
            report += `  Download: ${file.downloadUrl}\n`;
          }
        });
      }
    });

    return report;
  }

  /**
   * Log analysis results to console
   * @param {Object} analysis - Font analysis results
   */
  logResults(analysis) {
    console.log('📊 Font Analysis Results:');
    console.log('========================');
    
    console.log(`📄 Pages: ${analysis.totalPages}`);
    console.log(`🔤 Fonts: ${Object.keys(analysis.fonts).length}`);
    
    Object.values(analysis.fonts).forEach(font => {
      console.log(`\n🎯 ${font.name}:`);
      console.log(`   Usage: ${font.usage} pages`);
      console.log(`   Type: ${font.properties?.type || 'Unknown'}`);
      console.log(`   Base: ${font.properties?.baseFont || 'Unknown'}`);
    });

    console.log('\n💡 Recommendations:');
    analysis.recommendations.forEach(rec => {
      console.log(`\n${rec.type.toUpperCase()}: ${rec.message}`);
      console.log(`   ${rec.action}`);
    });
  }
}

export default FontDetector;

