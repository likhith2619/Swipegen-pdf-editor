import React, { useEffect, useRef, useState } from 'react'
import { PDFDocument, rgb, StandardFonts } from 'pdf-lib'
import * as pdfjsLib from 'pdfjs-dist'
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min?worker'
import { AdvancedFontManager } from '../utils/advanced_font_manager'

// Ensure worker is set (vite-friendly in dev/prod)
if (typeof window !== 'undefined' && pdfjsLib?.GlobalWorkerOptions) {
  try {
    pdfjsLib.GlobalWorkerOptions.workerPort = new pdfjsWorker()
  } catch (e) {
    // Fallback to URL if worker constructor is blocked
    pdfjsLib.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.js', import.meta.url).toString()
  }
}

const EditableOverlay = ({ items, onChange }) => {
  return (
    <div className="absolute top-0 left-0 w-full h-full">
      {items.map((it, idx) => (
        <input
          key={idx}
          value={it.text}
          onChange={(e) => onChange(idx, e.target.value)}
          style={{
            position: 'absolute',
            left: it.x,
            bottom: it.y, // PDF origin bottom-left
            width: Math.max(40, (it.width || 80)),
            height: Math.max(14, (it.height || 16)),
            fontSize: (it.fontSize || 12), // keep original size visually; container zoom handles scaling
            fontFamily: it.fontFamily || 'inherit',
            fontWeight: it.fontWeight || 'normal',
            fontStyle: it.fontStyle || 'normal',
            background: 'rgba(255,255,255,0.6)',
            border: '1px solid rgba(0,0,0,0.15)',
            padding: '1px 2px'
          }}
        />
      ))}
    </div>
  )
}

const PDFInPlaceEditor = ({ file, onClose }) => {
  const [pdf, setPdf] = useState(null)
  const [numPages, setNumPages] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [pageItems, setPageItems] = useState({}) // pageNumber -> items
  const [fileBytes, setFileBytes] = useState(null)
  const canvasRef = useRef(null)
  const [viewportInfo, setViewportInfo] = useState({ width: 0, height: 0, scale: 1.0 })
  const fileInputRef = useRef(null)
  const isReady = !!(pdf && fileBytes && numPages > 0)
  
  // Debug logging
  useEffect(() => {
    console.log('PDFInPlaceEditor state:', {
      pdf: !!pdf,
      fileBytes: !!fileBytes,
      fileBytesLength: fileBytes?.length || 0,
      numPages,
      isReady,
      currentPageItems: pageItems[currentPage]?.length || 0,
      file: file?.name || 'no file'
    })
  }, [pdf, fileBytes, numPages, isReady, pageItems, currentPage, file])
  const [fileHandle, setFileHandle] = useState(null)
  const uiZoom = 1.5
  const fontManager = useRef(new AdvancedFontManager())

  useEffect(() => {
    const load = async () => {
      try {
        console.log('Loading PDF file:', file.name, 'size:', file.size)
        
        if (!file || file.size === 0) {
          window.alert('Selected file is empty. Please choose a valid PDF file.')
          return
        }
        
        const bytes = new Uint8Array(await file.arrayBuffer())
        console.log('File bytes loaded, length:', bytes.length)
        
        // Guard: verify PDF header
        const header = new TextDecoder().decode(bytes.slice(0, 8))
        if (!header.startsWith('%PDF-')) {
          window.alert('Selected file is not a valid PDF (missing %PDF- header). Please choose another file.')
          return
        }
        
        setFileBytes(bytes)
        
        const loadingTask = pdfjsLib.getDocument({ data: bytes })
        const doc = await loadingTask.promise
        console.log('PDF loaded successfully, pages:', doc.numPages)
        
        setPdf(doc)
        setNumPages(doc.numPages)
      } catch (error) {
        console.error('Error loading PDF:', error)
        // Better error handling for initial PDF load
        if (error.message.includes('Invalid PDF')) {
          alert(`Invalid PDF format: ${error.message}\n\nPlease try:\n• Re-saving the PDF in a different application\n• Using a different PDF file\n• Checking if the PDF is corrupted`)
        } else if (error.message.includes('PDF.js')) {
          alert(`PDF rendering error: ${error.message}\n\nThis might be due to:\n• Browser compatibility issues\n• Large PDF size\n• Complex PDF structure\n\nTry refreshing the page or using a simpler PDF`)
        } else {
          alert(`Failed to load PDF: ${error.message}\n\nPlease try:\n• Using a different PDF file\n• Checking file permissions\n• Refreshing the browser`)
        }
      }
    }
    load()
  }, [file])

  useEffect(() => {
    const render = async () => {
      if (!pdf) return
      const page = await pdf.getPage(currentPage)
      const viewport = page.getViewport({ scale: 1.0 })
      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')
      canvas.width = viewport.width
      canvas.height = viewport.height
      setViewportInfo({ width: viewport.width, height: viewport.height, scale: 1.0 })
      await page.render({ canvasContext: ctx, viewport }).promise

      // Extract text items if not cached
      if (!pageItems[currentPage]) {
        const textContent = await page.getTextContent()
        const items = textContent.items
          .filter(it => it.str && it.str.trim())
          .map(it => {
            const [a, b, c, d, e, f] = it.transform
            const fontSize = Math.sqrt(a * a + d * d)
            const widthFromPdfJs = typeof it.width === 'number' ? it.width : undefined
            const style = textContent.styles?.[it.fontName] || {}
            const family = style.fontFamily || ''
            const famLower = family.toLowerCase()
            const isBold = famLower.includes('bold')
            const isItalic = famLower.includes('italic') || famLower.includes('oblique')
            return {
              text: it.str,
              originalText: it.str,
              x: e,
              y: f,
              width: widthFromPdfJs ?? Math.abs(a) * (it.str.length + 1),
              height: Math.abs(d) * 1.2,
              fontSize,
              fontName: it.fontName,
              fontFamily: family,
              fontWeight: isBold ? 'bold' : 'normal',
              fontStyle: isItalic ? 'italic' : 'normal'
            }
          })
        setPageItems(prev => ({ ...prev, [currentPage]: items }))
      }
    }
    render()
  }, [pdf, currentPage])

  const handleItemChange = (idx, value) => {
    setPageItems(prev => ({
      ...prev,
      [currentPage]: prev[currentPage].map((it, i) => (i === idx ? { ...it, text: value } : it))
    }))
  }

  const buildEditedPdfBytes = async () => {
    try {
      if (!file) {
        window.alert('No PDF loaded. Please upload a PDF first.')
        return null
      }
      
      // Try to use cached fileBytes first, fallback to re-reading file
      let bytesToUse = fileBytes
      
      if (!bytesToUse || bytesToUse.length === 0) {
        console.log('fileBytes not available, re-reading file...')
        try {
          bytesToUse = new Uint8Array(await file.arrayBuffer())
          console.log('Re-read file successful, length:', bytesToUse.length)
        } catch (readError) {
          console.error('Failed to re-read file:', readError)
          // More friendly error handling
          if (readError.name === 'AbortError') {
            console.log('File read was aborted')
            return null
          }
          alert('Failed to read PDF file. This might be due to:\n\n• Large file size\n• Corrupted PDF\n• Permission issues\n\nPlease try:\n• Using a smaller PDF file\n• Re-saving the PDF\n• Uploading a different PDF file')
          return null
        }
      }
      
      console.log('Building PDF with bytes length:', bytesToUse.length)
      
      // Let pdf-lib validate the PDF; show its error if any
      let pdfDoc
      try {
        pdfDoc = await PDFDocument.load(bytesToUse)
        console.log('PDF loaded successfully with pdf-lib')
      } catch (loadError) {
        console.error('Failed to load PDF with pdf-lib:', loadError)
        // Better error handling with specific suggestions
        if (loadError.message.includes('Invalid PDF')) {
          alert(`Invalid PDF format: ${loadError.message}\n\nPlease try:\n• Re-saving the PDF in a different application\n• Using a different PDF file\n• Checking if the PDF is corrupted`)
        } else {
          alert(`Failed to load PDF: ${loadError.message}\n\nPlease try:\n• Using a smaller PDF file\n• Checking file permissions\n• Uploading a different PDF`)
        }
        return null
      }
      
      // Advanced font preservation - try to preserve original fonts
      const fm = fontManager.current
      const fontMap = await fm.preserveOriginalFonts(pdfDoc, pdfDoc)

      const total = pdfDoc.getPageCount()
      for (let p = 1; p <= total; p++) {
        const page = pdfDoc.getPage(p - 1)
        const { width } = page.getSize()
        const items = pageItems[p]
        if (!items || items.length === 0) continue
        
        for (const it of items) {
          // Only redraw if the content actually changed; otherwise keep original text untouched
          if (it.text === it.originalText) continue
          
          const sizeToUse = it.fontSize || 12
          const textToDraw = String(it.text ?? '')
          
          // Get appropriate font preserving original style
          const selectedFont = fm.getFontForTextItem(it, fontMap)
          
          console.log(`Redrawing text: "${textToDraw}" with font: ${it.fontName}, size: ${sizeToUse}`)
          
          // Clear area and redraw with preserved font
          page.drawRectangle({
            x: it.x - 1,
            y: it.y - sizeToUse * 1.1,
            width: Math.min(width - it.x + 2, (it.width || sizeToUse * (textToDraw.length + 1)) + 4),
            height: sizeToUse * 1.4,
            color: rgb(1, 1, 1)
          })
          
          page.drawText(textToDraw, {
            x: it.x,
            y: it.y,
            size: sizeToUse,
            font: selectedFont,
            color: rgb(0, 0, 0)
          })
        }
      }

      const out = await pdfDoc.save()
      return out
    } catch (e) {
      console.error('Export failed:', e)
      window.alert(`Failed to build edited PDF: ${e.message}`)
      return null
    }
  }

  const handleDownload = async () => {
    console.log('Download button clicked')
    
    const bytes = await buildEditedPdfBytes()
    if (!bytes) return
    
    try {
      const blob = new Blob([bytes], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = file?.name || 'document.pdf'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      window.alert('File downloaded successfully!')
    } catch (e) {
      console.error('Download failed:', e)
      window.alert(`Download failed: ${e.message}`)
    }
  }

  const handleSaveAs = async () => {
    console.log('Save As button clicked')
    
    const bytes = await buildEditedPdfBytes()
    if (!bytes) return
    
    try {
      if ('showSaveFilePicker' in window) {
        console.log('Using showSaveFilePicker')
        const handle = await window.showSaveFilePicker({
          suggestedName: file?.name || 'document.pdf',
          types: [{ description: 'PDF', accept: { 'application/pdf': ['.pdf'] } }]
        })
        const writable = await handle.createWritable()
        await writable.write(bytes)
        await writable.close()
        setFileHandle(handle)
        window.alert('File saved successfully!')
      } else {
        console.log('Fallback to download for Save As')
        const blob = new Blob([bytes], { type: 'application/pdf' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = file?.name || 'document.pdf'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
        window.alert('File downloaded successfully!')
      }
    } catch (e) {
      console.error('Save As failed:', e)
      window.alert(`Save As failed: ${e.message}`)
    }
  }

  const handleSave = async () => {
    console.log('Save button clicked')
    
    const bytes = await buildEditedPdfBytes()
    if (!bytes) return
    
    try {
      if (fileHandle) {
        console.log('Saving to existing file handle')
        const writable = await fileHandle.createWritable()
        await writable.write(bytes)
        await writable.close()
        window.alert('File saved successfully!')
      } else if ('showSaveFilePicker' in window) {
        console.log('Using Save As for first save')
        await handleSaveAs()
      } else {
        console.log('Fallback to download')
        const blob = new Blob([bytes], { type: 'application/pdf' })
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = file?.name || 'document.pdf'
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
        window.alert('File downloaded successfully!')
      }
    } catch (e) {
      console.error('Save failed:', e)
      window.alert(`Save failed: ${e.message}`)
    }
  }

  if (!pdf) {
    return <div className="p-4">Loading PDF...</div>
  }

  const items = pageItems[currentPage] || []

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} className="px-3 py-1 border rounded">Prev</button>
        <span className="text-sm text-gray-600">Page {currentPage} of {numPages}</span>
        <button onClick={() => setCurrentPage(p => Math.min(numPages, p + 1))} className="px-3 py-1 border rounded">Next</button>
        <div className="flex-1" />
        <input ref={fileInputRef} type="file" accept="application/pdf" className="hidden" onChange={async (e) => {
          const f = e.target.files?.[0]
          if (f) {
            // Reset state and load new file
            setPdf(null)
            setPageItems({})
            setCurrentPage(1)
            const bytes = new Uint8Array(await f.arrayBuffer())
            const header = new TextDecoder().decode(bytes.slice(0, 8))
            if (!header.startsWith('%PDF-')) {
              window.alert('Selected file is not a valid PDF (missing %PDF- header).')
              return
            }
            setFileBytes(bytes)
            const loadingTask = pdfjsLib.getDocument({ data: bytes })
            const doc = await loadingTask.promise
            setPdf(doc)
            setNumPages(doc.numPages)
          }
        }} />
        <button onClick={() => fileInputRef.current?.click()} className="px-3 py-2 border rounded">Replace PDF</button>
        <button onClick={handleSave} className="px-3 py-2 rounded bg-green-600 text-white hover:bg-green-700">Save</button>
        <button onClick={handleSaveAs} className="px-3 py-2 rounded bg-blue-600 text-white hover:bg-blue-700">Save As</button>
        <button onClick={handleDownload} className="px-3 py-2 rounded bg-indigo-600 text-white hover:bg-indigo-700">Download</button>
        <button onClick={onClose} className="px-3 py-2 border rounded">Close</button>
      </div>

      <div className="flex justify-center">
        <div style={{ width: viewportInfo.width * uiZoom, height: viewportInfo.height * uiZoom }}>
          <div className="relative shadow border" style={{ width: viewportInfo.width, height: viewportInfo.height, transform: `scale(${uiZoom})`, transformOrigin: 'top left' }}>
            <canvas ref={canvasRef} style={{ display: 'block' }} />
            <EditableOverlay items={items} onChange={handleItemChange} />
          </div>
        </div>
      </div>
    </div>
  )
}

export default PDFInPlaceEditor


