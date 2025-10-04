import React, { useCallback } from 'react'
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib'
import { useDropzone } from 'react-dropzone'
import { Upload, FileText, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'

const PDFUploader = ({ onFileUpload }) => {
  const onDrop = useCallback(async (acceptedFiles) => {
    const file = acceptedFiles[0]
    if (!file) return
    try {
      const buf = new Uint8Array(await file.arrayBuffer())
      const header = new TextDecoder().decode(buf.slice(0, 8))
      if (!header.startsWith('%PDF-')) {
        toast.error('Invalid file. This is not a PDF (missing %PDF- header).')
        return
      }
      onFileUpload(file)
      toast.success('PDF uploaded successfully!')
    } catch (e) {
      toast.error(`Failed to read file: ${e.message}`)
    }
  }, [onFileUpload])

  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'application/pdf': ['.pdf']
    },
    multiple: false
  })

  return (
    <div className="max-w-2xl mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-4">
          Welcome to Swipegen PDF Editor
        </h2>
        <p className="text-lg text-gray-600 mb-2">
          Upload your PDF document to get started with editing
        </p>
        <p className="text-sm text-gray-500">
          Supported format: PDF files only
        </p>
      </div>

      <div
        {...getRootProps()}
        className={`
          border-2 border-dashed rounded-lg p-12 text-center cursor-pointer transition-all duration-200
          ${isDragActive && !isDragReject 
            ? 'border-Swipegen-blue bg-blue-50' 
            : isDragReject 
            ? 'border-red-400 bg-red-50' 
            : 'border-gray-300 hover:border-Swipegen-blue hover:bg-gray-50'
          }
        `}
      >
        <input {...getInputProps()} />
        
        <div className="flex flex-col items-center space-y-4">
          <div className={`
            w-16 h-16 rounded-full flex items-center justify-center
            ${isDragActive && !isDragReject 
              ? 'bg-Swipegen-blue text-white' 
              : isDragReject 
              ? 'bg-red-400 text-white' 
              : 'bg-gray-100 text-gray-400'
            }
          `}>
            {isDragReject ? (
              <AlertCircle className="w-8 h-8" />
            ) : (
              <Upload className="w-8 h-8" />
            )}
          </div>
          
          <div>
            {isDragActive && !isDragReject ? (
              <p className="text-lg font-medium text-Swipegen-blue">
                Drop your PDF here
              </p>
            ) : isDragReject ? (
              <p className="text-lg font-medium text-red-600">
                Invalid file type. Please upload a PDF.
              </p>
            ) : (
              <>
                <p className="text-lg font-medium text-gray-900 mb-2">
                  Drag & drop your PDF here
                </p>
                <p className="text-gray-500">or click to browse files</p>
              </>
            )}
          </div>
          
          {!isDragActive && (
            <div className="flex items-center space-x-2 text-sm text-gray-500">
              <FileText className="w-4 h-4" />
              <span>PDF files only</span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-8 text-center">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
          <h3 className="font-medium text-blue-900">Use Template</h3>
          <p className="text-sm text-blue-700">You can upload your own PDF above, or load the bundled template from <code>/public/template.pdf</code>.</p>
          <button
            onClick={async () => {
              try {
                const res = await fetch('/template.pdf')
                if (!res.ok) throw new Error(`HTTP ${res.status}`)
                const blob = await res.blob()
                if (!blob.size) {
                  toast.error('template.pdf is empty. Please replace it with a valid PDF in public/.')
                  return
                }
                const file = new File([blob], 'template.pdf', { type: 'application/pdf' })
                const buf = new Uint8Array(await file.arrayBuffer())
                const header = new TextDecoder().decode(buf.slice(0, 8))
                if (!header.startsWith('%PDF-')) {
                  toast.error('template.pdf is not a valid PDF (missing %PDF- header).')
                  return
                }
                onFileUpload(file)
                toast.success('Loaded template.pdf')
              } catch (e) {
                toast.error(`Failed to load template.pdf: ${e.message}`)
              }
            }}
            className="btn-primary"
          >
            Load template.pdf
          </button>
          <div className="text-sm text-blue-700">or</div>
          <button
            onClick={async () => {
              try {
                const pdfDoc = await PDFDocument.create()
                const page = pdfDoc.addPage([595, 842])
                const font = await pdfDoc.embedFont(StandardFonts.Helvetica)
                page.drawText('Sample PDF', { x: 50, y: 780, size: 18, font, color: rgb(0, 0, 0) })
                page.drawText('You can edit this text in place after loading.', { x: 50, y: 740, size: 12, font })
                const bytes = await pdfDoc.save()
                const file = new File([bytes], 'sample.pdf', { type: 'application/pdf' })
                onFileUpload(file)
                toast.success('Loaded sample PDF')
              } catch (e) {
                toast.error(`Failed to create sample PDF: ${e.message}`)
              }
            }}
            className="btn-primary"
          >
            Load sample PDF
          </button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6 text-green-600" />
          </div>
          <h3 className="font-medium text-gray-900 mb-1">Upload PDF</h3>
          <p className="text-sm text-gray-600">Upload your PDF document</p>
        </div>
        
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <Upload className="w-6 h-6 text-blue-600" />
          </div>
          <h3 className="font-medium text-gray-900 mb-1">Edit Content</h3>
          <p className="text-sm text-gray-600">Edit text while preserving layout</p>
        </div>
        
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <FileText className="w-6 h-6 text-purple-600" />
          </div>
          <h3 className="font-medium text-gray-900 mb-1">Download</h3>
          <p className="text-sm text-gray-600">Download your edited PDF</p>
        </div>
      </div>
    </div>
  )
}

export default PDFUploader







