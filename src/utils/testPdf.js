// Create a simple test PDF for debugging
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';

export const createTestPDF = async () => {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([595, 842]); // A4 size
  const { width, height } = page.getSize();
  
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  
  page.drawText('Test PDF for Editor', {
    x: 50,
    y: height - 100,
    size: 24,
    font: font,
    color: rgb(0, 0, 0),
  });
  
  page.drawText('This is a test PDF to verify the editor works correctly.', {
    x: 50,
    y: height - 150,
    size: 12,
    font: font,
    color: rgb(0.2, 0.2, 0.2),
  });
  
  page.drawText('Edit this text to test the functionality.', {
    x: 50,
    y: height - 200,
    size: 12,
    font: font,
    color: rgb(0.2, 0.2, 0.2),
  });
  
  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes], { type: 'application/pdf' });
};

