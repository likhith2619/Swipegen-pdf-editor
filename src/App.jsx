import React, { useState, useEffect } from "react";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import PDFEditor from "./components/PDFEditor";
import PDFUploader from "./components/PDFUploader";
import TemplatePDFManager from "./utils/template_pdf_manager";
import FontDetector from "./utils/font_detector";
const PDFInPlaceEditor = React.lazy(() => import("./components/PDFInPlaceEditor"));

function App() {
  const [dataJson, setDataJson] = useState(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [importedFile, setImportedFile] = useState(null);
  const [mode, setMode] = useState("new"); // 'new' | 'edit'
  const [templateManager] = useState(new TemplatePDFManager());
  const [fontDetector] = useState(new FontDetector());
  const [useTemplateMode, setUseTemplateMode] = useState(true); // Use template-based approach by default

  // ✅ Load JSON dynamically from public/
  useEffect(() => {
    fetch("/swipegen_brochure.json")
      .then((res) => res.json())
      .then((data) => setDataJson(data))
      .catch((err) => console.error("Failed to load JSON:", err));
  }, []);

  // Utility: wraps text to a specific maxWidth using the provided font
  const drawWrappedText = (pdfPage, text, x, startY, options) => {
    const { font, size, color, maxWidth = 500, lineHeight = 14 } = options;
    if (!text) return startY;
    const words = text.replace(/\r/g, "").split(/\s+/);
    let line = "";
    let y = startY;
    const spaceWidth = font.widthOfTextAtSize(" ", size);
    const newline = () => {
      pdfPage.drawText(line.trim(), { x, y, size, font, color });
      y -= lineHeight;
      line = "";
    };
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      if (word.includes("\n")) {
        const parts = word.split("\n");
        for (let j = 0; j < parts.length; j++) {
          const part = parts[j];
          const test = line.length ? line + " " + part : part;
          const width = font.widthOfTextAtSize(test, size);
          if (width > maxWidth && line) {
            newline();
            pdfPage.drawText(part, { x, y, size, font, color });
            y -= lineHeight;
            line = "";
          } else {
            line = test;
          }
          if (j < parts.length - 1) newline();
        }
      } else {
        const test = line.length ? line + " " + word : word;
        const width = font.widthOfTextAtSize(test, size);
        if (width > maxWidth && line) {
          newline();
          line = word;
        } else {
          line = test;
        }
      }
    }
    if (line) {
      pdfPage.drawText(line.trim(), { x, y, size, font, color });
      y -= lineHeight;
    }
    return y;
  };

  const handleDownload = async () => {
    if (!dataJson) return;

    console.log('🚀 Starting PDF generation...');
    console.log('📊 Mode:', useTemplateMode ? 'Template-based (Recommended)' : 'Enhanced Font Embedding with Open Sans');
    console.log('📄 Data:', dataJson);

    try {
      if (useTemplateMode) {
        await handleTemplateBasedDownload();
      } else {
        await handleEnhancedFontDownload();
      }
    } catch (error) {
      console.error('❌ PDF generation failed:', error);
      alert('PDF generation failed. Check console for details.');
    }
  };

  /**
   * Solution 1: Template-based PDF generation
   * Uses original PDF as template to preserve fonts and layout
   */
  const handleTemplateBasedDownload = async () => {
    console.log('🎯 Using Template-based approach (Solution 1)');
    
    try {
      // Check if template PDF exists first
      const templateResponse = await fetch('/template.pdf', { method: 'HEAD' });
      if (!templateResponse.ok) {
        throw new Error('Template PDF not found. Please place your original brochure PDF in /public/template.pdf');
      }
      
      // Validate PDF file by checking its content
      const pdfResponse = await fetch('/template.pdf');
      const pdfBytes = await pdfResponse.arrayBuffer();
      
      // Check if it's a valid PDF by looking for PDF header
      const pdfHeader = new Uint8Array(pdfBytes.slice(0, 4));
      const pdfSignature = String.fromCharCode(...pdfHeader);
      
      if (pdfSignature !== '%PDF') {
        throw new Error('Invalid PDF file - No PDF header found. The template.pdf file is corrupted or not a valid PDF.');
      }
      
      console.log('✅ PDF file validation passed');
      
      // Try to load template PDF
      await templateManager.loadTemplate('/template.pdf');
      
      // Define text positions for overlay
      const textPositions = {
        0: { // Page 1
          title: { x: 50, y: 700, maxWidth: 500, fontSize: 24, bold: true },
          body: { x: 50, y: 650, maxWidth: 500, fontSize: 11, bold: false },
          greeting: { x: 50, y: 600, maxWidth: 500, fontSize: 24, bold: true },
        },
        1: { // Page 2
          title: { x: 50, y: 700, maxWidth: 500, fontSize: 24, bold: true },
          body: { x: 50, y: 650, maxWidth: 500, fontSize: 11, bold: false },
          modules: { x: 50, y: 600, maxWidth: 500, fontSize: 11, bold: false },
        },
      };

      // Create PDF from template
      const pdfDoc = await templateManager.createFromTemplate(dataJson, textPositions);
      
      // Save the PDF
      await templateManager.savePDF(pdfDoc, 'SwipeGen_Brochure_Template.pdf');
      
      console.log('✅ Template-based PDF generated successfully!');
      console.log('🎉 Original fonts and layout preserved!');
      
    } catch (error) {
      console.warn('⚠️ Template-based approach failed, falling back to enhanced font embedding:', error);
      
      // Show user-friendly message about the fallback
      if (error.message.includes('Template PDF not found')) {
        console.log('💡 Template PDF not found. Using Enhanced Font Embedding instead.');
        console.log('📋 To use template-based approach: Place your original brochure PDF in /public/template.pdf');
      } else if (error.message.includes('No PDF header found') || error.message.includes('Invalid PDF')) {
        console.log('💡 Template PDF is corrupted or invalid. Using Enhanced Font Embedding instead.');
        console.log('📋 To fix: Replace /public/template.pdf with a valid PDF file');
      }
      
      await handleEnhancedFontDownload();
    }
  };

  /**
   * Solution 2: Enhanced font embedding
   * Embeds Open Sans fonts to match original brochure (from PDF analysis)
   */
  const handleEnhancedFontDownload = async () => {
    console.log('🎯 Using Enhanced Font Embedding approach with Open Sans (Solution 2)');
    
    const pdfDoc = await PDFDocument.create();
    
    // Enhanced font loading with Open Sans priority (from brochure analysis)
    let regularFont, boldFont;
    
    try {
      // Try to load Open Sans fonts first (exact match from brochure analysis!)
      const fontPromises = [
        // Open Sans fonts (exact match from your brochure PDF analysis)
        fetch("/fonts/OpenSans-Regular.ttf").then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        }).catch(() => null),
        fetch("/fonts/OpenSans-Bold.ttf").then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        }).catch(() => null),
        fetch("/fonts/OpenSans-BoldItalic.ttf").then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        }).catch(() => null),
        // Calibri fonts (fallback)
        fetch("/fonts/Calibri.ttf").then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        }).catch(() => null),
        fetch("/fonts/Calibri-Bold.ttf").then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        }).catch(() => null),
        // Additional fallback fonts
        fetch("/fonts/Roboto-Regular.ttf").then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        }).catch(() => null),
        fetch("/fonts/Arial-Regular.ttf").then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.arrayBuffer();
        }).catch(() => null),
      ];
      
      const fontBytes = await Promise.all(fontPromises);
      
      // Use Open Sans first (exact match from brochure analysis!)
      if (fontBytes[0]) {
        regularFont = await pdfDoc.embedFont(fontBytes[0]);
        console.log('🎯 Using OpenSans-Regular - EXACT MATCH from your brochure PDF! Perfect spacing!');
      } else if (fontBytes[3]) {
        regularFont = await pdfDoc.embedFont(fontBytes[3]);
        console.log('✅ Using Calibri - Good fallback');
      } else if (fontBytes[5]) {
        regularFont = await pdfDoc.embedFont(fontBytes[5]);
        console.log('✅ Using Roboto-Regular - Good alternative');
      } else if (fontBytes[6]) {
        regularFont = await pdfDoc.embedFont(fontBytes[6]);
        console.log('✅ Using Arial-Regular - System font fallback');
      } else {
        regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
        console.log('⚠️ Using Helvetica fallback - This WILL cause spacing issues!');
        console.log('💡 CRITICAL: Add OpenSans-Regular.ttf to /public/fonts/ to fix overlapping text!');
      }
      
      // Use Open Sans Bold first (exact match from brochure analysis!)
      if (fontBytes[1]) {
        boldFont = await pdfDoc.embedFont(fontBytes[1]);
        console.log('🎯 Using OpenSans-Bold - EXACT MATCH from your brochure PDF headings! Perfect spacing!');
      } else if (fontBytes[4]) {
        boldFont = await pdfDoc.embedFont(fontBytes[4]);
        console.log('✅ Using Calibri-Bold - Good fallback');
      } else {
        boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
        console.log('⚠️ Using HelveticaBold fallback - This WILL cause spacing issues!');
        console.log('💡 CRITICAL: Add OpenSans-Bold.ttf to /public/fonts/ to fix overlapping text!');
      }
      
    } catch (e) {
      console.warn("❌ Custom fonts not found, using Helvetica:", e);
      console.log('💡 CRITICAL: To fix overlapping text, add Open Sans fonts to /public/fonts/');
      regularFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      boldFont = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    }

    // Enhanced text wrapping helper with better spacing
    const wrapText = (text, maxWidth, font, size) => {
      if (!text) return [];
      const words = text.split(" ");
      let lines = [];
      let line = "";

      for (let word of words) {
        const testLine = line ? line + " " + word : word;
        const width = font.widthOfTextAtSize(testLine, size);

        if (width > maxWidth && line) {
          lines.push(line);
          line = word;
        } else {
          line = testLine;
        }
      }
      if (line) lines.push(line);
      return lines;
    };

    // Enhanced text positioning helper
    const getTextMetrics = (font, size) => {
      // Calculate proper line height based on font size
      const lineHeight = size * 1.2; // 20% extra for line spacing
      const descenderHeight = size * 0.2; // Space for descenders
      return { lineHeight, descenderHeight };
    };

    // Helper function to extract text content and formatting
    const getTextContent = (textValue, defaultFormatting = { fontSize: 12, bold: false }) => {
      if (typeof textValue === 'object' && textValue.text && textValue.formatting) {
        return {
          text: textValue.text,
          formatting: { ...defaultFormatting, ...textValue.formatting }
        };
      }
      
      return {
        text: textValue,
        formatting: defaultFormatting
      };
    };

    // Enhanced helper function to render text with proper formatting and spacing
    const renderTextWithFormatting = (textValue, x, y, maxWidth, defaultFormatting = { fontSize: 12, bold: false }) => {
      const { text, formatting } = getTextContent(textValue, defaultFormatting);
      const font = formatting.bold ? boldFont : regularFont;
      const size = formatting.fontSize || 12;
      const metrics = getTextMetrics(font, size);
      
      const lines = wrapText(text, maxWidth, font, size);
      let currentY = y;
      
      for (let line of lines) {
        pdfPage.drawText(line, {
          x,
          y: currentY,
          size,
          font,
          color: rgb(0.1, 0.1, 0.1),
        });
        currentY -= metrics.lineHeight; // Use proper line height
      }
      
      return currentY;
    };

    // ✅ Try to load logo/header/footer images if provided (resilient to missing assets)
    let logoImg, headerImg, footerImg;
    const safeEmbedPng = async (src) => {
      try {
        const response = await fetch(src);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const bytes = await response.arrayBuffer();
        return await pdfDoc.embedPng(bytes);
      } catch (e) {
        console.warn(`Skipping image embed for ${src}:`, e.message);
        return null;
      }
    };

    if (dataJson.common.logo?.src) {
      logoImg = await safeEmbedPng(dataJson.common.logo.src);
    }
    if (dataJson.common.headerImage?.src) {
      headerImg = await safeEmbedPng(dataJson.common.headerImage.src);
    }
    if (dataJson.common.footerImage?.src) {
      footerImg = await safeEmbedPng(dataJson.common.footerImage.src);
    }

    // ✅ Generate each page
    for (const [index, page] of dataJson.pages.entries()) {
      const pdfPage = pdfDoc.addPage([595, 842]); // A4 size
      const { width, height } = pdfPage.getSize();

      console.log(`📝 Generating page ${index + 1} with enhanced font rendering`);

      // 🔹 Header
      if (headerImg) {
        pdfPage.drawImage(headerImg, {
          x: dataJson.common.headerImage.position?.x || 0,
          y: dataJson.common.headerImage.position?.y || height - 100,
          width: dataJson.common.headerImage.width || 595,
          height: dataJson.common.headerImage.height || 80,
        });
      }

      // 🔹 Logo
      if (logoImg) {
        pdfPage.drawImage(logoImg, {
          x: dataJson.common.logo.position?.x || 40,
          y: dataJson.common.logo.position?.y || height - 80,
          width: dataJson.common.logo.width || 100,
          height: dataJson.common.logo.height || 50,
        });
      }

      // 🔹 Page Title (using Open Sans Bold, 24pt - matches your brochure!)
      if (page.title) {
        const titleData = typeof page.title === 'object' && page.title.text ? page.title : { text: page.title, formatting: { fontSize: 24, bold: true } };
        const titleFormatting = titleData.formatting || { fontSize: 24, bold: true };
        
        pdfPage.drawText(titleData.text, {
          x: 50,
          y: height - 140,
          size: titleFormatting.fontSize || 24, // Open Sans Bold, 24pt
          font: titleFormatting.bold ? boldFont : regularFont,
          color: rgb(0, 0, 0),
        });
      }

      // 🔹 Body text with Open Sans Regular, 11pt (matches your brochure!)
      if (page.content?.body) {
        renderTextWithFormatting(page.content.body, 50, height - 180, 500, { fontSize: 11, bold: false });
      }

      // 🔹 Modules Table with proper wrapping
      if (page.content?.modules) {
        let startY = height - 200;
        const colWidths = [40, 150, 80, 80, 180];
        const headers = ["No.", "Topic", "Duration", "Type", "Description"];

        // Draw headers
        headers.forEach((h, i) => {
          pdfPage.drawText(h, {
            x: 50 + colWidths.slice(0, i).reduce((a, b) => a + b, 0),
            y: startY,
            size: 10,
            font: boldFont,
            color: rgb(0, 0, 0.8),
          });
        });
        startY -= 20;

        // Draw table rows with wrapping and formatting
        page.content.modules.forEach((m) => {
          const row = [String(m.number ?? ""), m.topic ?? "", String(m.duration ?? ""), m.type ?? "", m.description ?? ""];
          let maxLines = 1;
          
          // Calculate max lines needed for this row (Open Sans Regular, 11pt)
          row.forEach((val, i) => {
            const { text } = getTextContent(val, { fontSize: 11, bold: false });
            const lines = wrapText(text, colWidths[i] - 6, regularFont, 11);
            maxLines = Math.max(maxLines, lines.length);
          });
          
          // Draw each cell with wrapping and formatting (Open Sans Regular, 11pt)
          row.forEach((val, i) => {
            const { text, formatting } = getTextContent(val, { fontSize: 11, bold: false });
            const font = formatting.bold ? boldFont : regularFont;
            const size = formatting.fontSize || 11; // Open Sans Regular, 11pt
            const metrics = getTextMetrics(font, size);
            
            const lines = wrapText(text, colWidths[i] - 6, font, size);
            const cellX = 50 + colWidths.slice(0, i).reduce((a, b) => a + b, 0);
            let cellY = startY;
            
            lines.forEach((line, lineIndex) => {
              pdfPage.drawText(line, {
                x: cellX,
                y: cellY,
                size,
                font,
                color: rgb(0.2, 0.2, 0.2),
              });
              cellY -= metrics.lineHeight;
            });
          });
          
          startY -= maxLines * 12 + 4;
        });
      }

      // 🔹 Details Table with wrapping and formatting
      if (page.content?.details) {
        let startY = height - 200;
        page.content.details.forEach((d) => {
          // Handle attribute formatting (Open Sans Bold, 11pt)
          const attributeData = getTextContent(d.attribute, { fontSize: 11, bold: true });
          pdfPage.drawText(`${attributeData.text}:`, {
            x: 50,
            y: startY,
            size: attributeData.formatting.fontSize || 11, // Open Sans Bold, 11pt
            font: attributeData.formatting.bold ? boldFont : regularFont,
            color: rgb(0, 0, 0.8),
          });
          
          // Handle value formatting (Open Sans Regular, 11pt)
          const valueData = getTextContent(d.value, { fontSize: 11, bold: false });
          const valueFont = valueData.formatting.bold ? boldFont : regularFont;
          const valueSize = valueData.formatting.fontSize || 11; // Open Sans Regular, 11pt
          const valueMetrics = getTextMetrics(valueFont, valueSize);
          
          const lines = wrapText(valueData.text, 350, valueFont, valueSize);
          let y = startY;
          lines.forEach((line) => {
            pdfPage.drawText(line, {
              x: 200,
              y,
              size: valueSize,
              font: valueFont,
              color: rgb(0.2, 0.2, 0.2),
            });
            y -= valueMetrics.lineHeight;
          });
          startY = y - 4;
        });
      }

      // 🔹 Footer
      if (footerImg) {
        pdfPage.drawImage(footerImg, {
          x: dataJson.common.footerImage.position?.x || 0,
          y: dataJson.common.footerImage.position?.y || 0,
          width: dataJson.common.footerImage.width || 595,
          height: dataJson.common.footerImage.height || 60,
        });
      }

      // 🔹 Contact Info
      const contact = dataJson.common.contact;
      if (contact) {
        const contactText = `Phone: ${contact.phone} | Email: ${contact.email} | Web: ${contact.website}`;
        pdfPage.drawText(contactText, {
          x: 50,
          y: 40,
          size: 10,
          font: regularFont,
          color: rgb(0.3, 0.3, 0.3),
        });
      }

      // 🔹 Page number
      pdfPage.drawText(`Page ${index + 1}`, {
        x: width - 80,
        y: 40,
        size: 10,
        font: regularFont,
        color: rgb(0.3, 0.3, 0.3),
      });
    }

    // ✅ Save & Download
    const pdfBytes = await pdfDoc.save();
    const blob = new Blob([pdfBytes], { type: "application/pdf" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "SwipeGen_Brochure_Enhanced.pdf";
    link.click();
    
    console.log('✅ Enhanced font PDF generated successfully!');
  };

  // PDF validation utility
  const validatePDF = async (url) => {
    try {
      const response = await fetch(url);
      const pdfBytes = await response.arrayBuffer();
      
      // Check file size
      if (pdfBytes.byteLength === 0) {
        throw new Error('PDF file is empty (0 bytes). Please replace with a valid PDF file.');
      }
      
      // Check PDF header
      const pdfHeader = new Uint8Array(pdfBytes.slice(0, 4));
      const pdfSignature = String.fromCharCode(...pdfHeader);
      
      if (pdfSignature !== '%PDF') {
        throw new Error('Invalid PDF file - No PDF header found');
      }
      
      // Try to load with pdf-lib to check if it's parseable
      try {
        await PDFDocument.load(pdfBytes);
        return { valid: true, size: pdfBytes.byteLength, message: 'PDF is valid and parseable' };
      } catch (e) {
        return { valid: false, size: pdfBytes.byteLength, message: `PDF header valid but parsing failed: ${e.message}` };
      }
    } catch (error) {
      return { valid: false, size: 0, message: error.message };
    }
  };

  // Enhanced font analysis with PDF validation
  const handleFontAnalysis = async () => {
    // Check if we're in template-based mode
    if (!useTemplateMode) {
      alert(`Font Analysis Not Available\n\nℹ️ Font analysis is only available in Template-based mode.\n\n💡 Current mode: Enhanced Font Embedding\n\n🔧 To use font analysis:\n1. Switch to "Template-based" mode\n2. Place your original brochure PDF in /public/template.pdf\n3. Then click "Analyze Fonts"\n\n📋 Enhanced Font Embedding mode works without template analysis.`);
      return;
    }

    try {
      console.log('🔍 Starting font analysis...');
      
      // Check if template.pdf exists first
      const templateResponse = await fetch('/template.pdf', { method: 'HEAD' });
      if (!templateResponse.ok) {
        throw new Error('Template PDF not found');
      }
      
      // Validate PDF file
      console.log('🔍 Validating PDF file...');
      const validation = await validatePDF('/template.pdf');
      
      if (!validation.valid) {
        throw new Error(`Invalid PDF: ${validation.message}`);
      }
      
      console.log(`✅ PDF validation passed (${validation.size} bytes)`);
      
      const analysis = await fontDetector.analyzePDF('/template.pdf');
      fontDetector.logResults(analysis);
      
      // Show results in alert for now
      const report = fontDetector.generateReport(analysis);
      alert(`Font Analysis Complete!\n\nCheck console for detailed results.\n\nSummary:\n- Pages: ${analysis.totalPages}\n- Fonts: ${Object.keys(analysis.fonts).length}\n- Primary: ${analysis.recommendations[0]?.fontName || 'Unknown'}\n- File Size: ${validation.size} bytes`);
    } catch (error) {
      console.error('❌ Font analysis failed:', error);
      
      // Provide helpful guidance based on the error
      if (error.message.includes('Template PDF not found') || error.message.includes('404')) {
        alert(`Font Analysis Failed\n\n❌ Template PDF not found\n\n💡 To fix this:\n1. Place your original brochure PDF in /public/template.pdf\n2. Or use "Enhanced Font Embedding" mode instead\n3. Or add Calibri fonts to /public/fonts/ for fallback\n\n📋 The template-based approach requires a template PDF to analyze fonts from.`);
      } else if (error.message.includes('PDF file is empty') || error.message.includes('0 bytes')) {
        alert(`Font Analysis Failed\n\n❌ Empty PDF file\n\n💡 The template.pdf file is empty (0 bytes).\n\n🔧 To fix this:\n1. Delete the empty /public/template.pdf file\n2. Place a valid PDF file in /public/template.pdf\n3. Or use "Enhanced Font Embedding" mode instead\n\n📋 Empty files cause this error.`);
      } else if (error.message.includes('No PDF header found') || error.message.includes('Invalid PDF')) {
        alert(`Font Analysis Failed\n\n❌ Invalid PDF file\n\n💡 The template.pdf file is corrupted or not a valid PDF.\n\n🔧 To fix this:\n1. Replace /public/template.pdf with a valid PDF file\n2. Make sure the file is not corrupted\n3. Try downloading the PDF again\n4. Or use "Enhanced Font Embedding" mode instead\n\n📋 Check browser console for more details.`);
      } else {
        alert(`Font Analysis Failed\n\n❌ Error: ${error.message}\n\n💡 Troubleshooting:\n1. Check if template.pdf is corrupted\n2. Try using "Enhanced Font Embedding" mode\n3. Add Calibri fonts to /public/fonts/ as fallback\n\n📋 Check browser console for more details.`);
      }
    }
  };

  if (!dataJson) {
    return <div className="p-4">Loading brochure...</div>;
  }

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">SwipeGen PDF Editor</h1>
      
      {/* Font Preservation Mode Selector */}
      <div className="mb-4 p-4 bg-gray-50 rounded-lg">
        <h2 className="text-lg font-semibold mb-2">🎯 Font Preservation Mode</h2>
        <div className="flex items-center gap-4 mb-2">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="fontMode"
              checked={useTemplateMode}
              onChange={() => setUseTemplateMode(true)}
              className="text-blue-600"
            />
            <span className="font-medium">Template-based (Recommended)</span>
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="fontMode"
              checked={!useTemplateMode}
              onChange={() => setUseTemplateMode(false)}
              className="text-blue-600"
            />
            <span className="font-medium">Enhanced Font Embedding</span>
          </label>
        </div>
        <div className="text-sm text-gray-600">
          {useTemplateMode ? (
            <div>
              ✅ <strong>Template-based:</strong> Uses original PDF as template to preserve fonts and layout perfectly.
              <br />
              💡 <strong>Best for:</strong> Maximum font fidelity and layout preservation.
              <br />
              📋 <strong>Requires:</strong> Place your original brochure PDF in <code>/public/template.pdf</code>
            </div>
          ) : (
            <div>
              ✅ <strong>Enhanced Font Embedding:</strong> Embeds Open Sans fonts to match your original brochure (from PDF analysis).
              <br />
              💡 <strong>Best for:</strong> When you need to rebuild pages from JSON data.
              <br />
              📋 <strong>Requires:</strong> Add Open Sans fonts to <code>/public/fonts/</code> (optional - has fallbacks)
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 mb-4">
        <button onClick={() => setMode("new")} className={`px-3 py-2 border rounded ${mode === 'new' ? 'bg-gray-100' : ''}`}>New PDF</button>
        <button onClick={() => setMode("edit")} className={`px-3 py-2 border rounded ${mode === 'edit' ? 'bg-gray-100' : ''}`}>Edit PDF</button>
        <div className="flex-1" />
        
        {/* Font Analysis Button */}
        <button
          onClick={handleFontAnalysis}
          className={`px-3 py-2 text-white rounded text-sm ${
            useTemplateMode 
              ? 'bg-green-500 hover:bg-green-600' 
              : 'bg-gray-400 hover:bg-gray-500'
          }`}
          title={useTemplateMode ? "Analyze fonts in template PDF" : "Font analysis only available in Template-based mode"}
        >
          🔍 Analyze Fonts {!useTemplateMode && '(Template Mode Only)'}
        </button>
        
        {mode === 'new' && (
          <button
            onClick={handleDownload}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Download Brochure
          </button>
        )}
      </div>

      {mode === 'new' ? (
        <PDFEditor
          pages={dataJson.pages}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          onSave={(updatedPages) => setDataJson((prev) => ({ ...prev, pages: updatedPages }))}
        />
      ) : (
        <div className="space-y-4">
          {!importedFile ? (
            <PDFUploader onFileUpload={setImportedFile} />
          ) : (
            <React.Suspense fallback={<div className="p-4">Loading editor…</div>}>
              <PDFInPlaceEditor file={importedFile} onClose={() => setImportedFile(null)} />
            </React.Suspense>
          )}
        </div>
      )}
    </div>
  );
}

export default App;
