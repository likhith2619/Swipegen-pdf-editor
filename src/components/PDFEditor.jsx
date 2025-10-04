import React, { useState, useEffect } from 'react'
import { ChevronLeft, ChevronRight, Edit3, Save, X, Type, Bold, Italic, Underline, Phone, Mail, Globe } from 'lucide-react'
import PDFPage from './PDFPage'
import TextEditor from './TextEditor'
import toast from 'react-hot-toast'

const PDFEditor = ({ pages, currentPage, onPageChange, onSave }) => {
  const [editingText, setEditingText] = useState(null)
  const [textEditorOpen, setTextEditorOpen] = useState(false)
  const [editedPages, setEditedPages] = useState([...pages])
  const [selectedText, setSelectedText] = useState('')
  const [textFormat, setTextFormat] = useState({
    bold: false,
    italic: false,
    underline: false,
    fontSize: 14
  })

  // Debug logging
  useEffect(() => {
    console.log('PDFEditor mounted with pages:', pages)
    console.log('Current page:', currentPage)
    console.log('Edited pages:', editedPages)
  }, [pages, currentPage, editedPages])

  const totalPages = editedPages.length

  // Helper function to extract text content and formatting
  const getTextContent = (textValue) => {
    if (typeof textValue === 'object' && textValue.text && textValue.formatting) {
      return {
        content: textValue.text,
        formatting: textValue.formatting
      }
    }
    return {
      content: textValue,
      formatting: {
        bold: false,
        italic: false,
        underline: false,
        fontSize: 14
      }
    }
  }

  // Helper function to apply formatting styles
  const getFormattedStyle = (formatting) => {
    return {
      fontWeight: formatting.bold ? 'bold' : 'normal',
      fontStyle: formatting.italic ? 'italic' : 'normal',
      textDecoration: formatting.underline ? 'underline' : 'none',
      fontSize: `${formatting.fontSize}px`
    }
  }

  const goToPreviousPage = () => {
    if (currentPage > 0) {
      onPageChange(currentPage - 1)
    }
  }

  const goToNextPage = () => {
    if (currentPage < totalPages - 1) {
      onPageChange(currentPage + 1)
    }
  }

  const goToPage = (pageNumber) => {
    if (pageNumber >= 0 && pageNumber < totalPages) {
      onPageChange(pageNumber)
    }
  }

  const handleTextClick = (text, path) => {
    if (isInLockedArea(path)) {
      toast.error('This area is locked and cannot be edited')
      return
    }
    
    // Handle both string text and object with formatting
    let textContent = text
    let textFormatting = {
      bold: false,
      italic: false,
      underline: false,
      fontSize: 14
    }
    
    if (typeof text === 'object' && text.text && text.formatting) {
      textContent = text.text
      textFormatting = text.formatting
    }
    
    setSelectedText(textContent)
    setEditingText({ text: textContent, path })
    setTextFormat(textFormatting)
    setTextEditorOpen(true)
  }

  const isInLockedArea = (path) => {
    // Check if the text element is in a locked area
    const lockedAreas = ['header', 'footer', 'logo', 'contactInfo']
    
    // Page 2 and Page 3 have all content locked
    if (currentPage === 1 || currentPage === 2) { // Page 2 and 3 (0-indexed)
      return true
    }
    
    return lockedAreas.some(area => path.includes(area))
  }

  const handleTextSave = (newText, formatting) => {
    if (!editingText) return

    const updatedPages = [...editedPages]
    const pageIndex = currentPage
    const page = { ...updatedPages[pageIndex] }
    
    // Update the text content based on the path
    const pathParts = editingText.path.split('.')
    let current = page.content
    
    for (let i = 0; i < pathParts.length - 1; i++) {
      current = current[pathParts[i]]
    }
    
    // Store both text and formatting information
    const lastKey = pathParts[pathParts.length - 1]
    current[lastKey] = {
      text: newText,
      formatting: formatting
    }
    
    updatedPages[pageIndex] = page
    setEditedPages(updatedPages)
    
    setTextEditorOpen(false)
    setEditingText(null)
    toast.success('Text updated successfully!')
  }

  const handleSaveAll = () => {
    onSave(editedPages)
    toast.success('All changes saved!')
  }

  const renderEditableContent = (content, path = '') => {
    console.log('Rendering editable content:', content, 'path:', path)
    
    if (!content) {
      console.log('No content to render')
      return <div className="text-gray-500">No content available</div>
    }

    try {
      if (content.modules) {
        return renderEditableModulesPage(content, path)
      } else if (content.details) {
        return renderEditableDetailsPage(content, path)
      } else {
        return renderEditableStandardPage(content, path)
      }
    } catch (error) {
      console.error('Error rendering editable content:', error)
      return <div className="text-red-500">Error rendering content: {error.message}</div>
    }
  }

  const renderEditableStandardPage = (content, path) => (
    <div className="space-y-6">
      {content.title && (
        <div
          className={`font-bold text-gray-900 p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area text-left text-xl' : 'cursor-pointer hover:bg-blue-50 editable-text text-center text-2xl'
          }`}
          onClick={() => handleTextClick(content.title, `${path}title`)}
          style={getFormattedStyle(getTextContent(content.title).formatting)}
        >
          {getTextContent(content.title).content}
        </div>
      )}
      
      {content.recipient && (
        <div className="flex justify-between items-start">
          <div 
            className={`text-sm font-medium text-gray-700 whitespace-pre-line p-2 rounded ${
              currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
            }`}
            onClick={() => handleTextClick(content.recipient, `${path}recipient`)}
            style={getFormattedStyle(getTextContent(content.recipient).formatting)}
          >
            {getTextContent(content.recipient).content}
          </div>
          {content.date && (
            <div 
              className={`text-sm text-gray-600 p-2 rounded ${
                currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
              }`}
              onClick={() => handleTextClick(content.date, `${path}date`)}
              style={getFormattedStyle(getTextContent(content.date).formatting)}
            >
              {getTextContent(content.date).content}
            </div>
          )}
        </div>
      )}

      {content.greeting && (
        <div 
          className={`text-lg font-medium text-gray-800 p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.greeting, `${path}greeting`)}
          style={getFormattedStyle(getTextContent(content.greeting).formatting)}
        >
          {getTextContent(content.greeting).content}
        </div>
      )}

      {/* Contract specific content for page 3 */}
      {content.contractIntro && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.contractIntro, `${path}contractIntro`)}
          style={getFormattedStyle(getTextContent(content.contractIntro).formatting)}
          dangerouslySetInnerHTML={{
            __html: getTextContent(content.contractIntro).content
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          }}
        />
      )}

      {content.whereas && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.whereas, `${path}whereas`)}
          style={getFormattedStyle(getTextContent(content.whereas).formatting)}
        >
          {getTextContent(content.whereas).content}
        </div>
      )}

      {content.therefore && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.therefore, `${path}therefore`)}
          style={getFormattedStyle(getTextContent(content.therefore).formatting)}
        >
          {getTextContent(content.therefore).content}
        </div>
      )}

      {content.trainingTitle && (
        <div 
          className={`font-bold text-gray-900 p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area text-left text-lg' : 'cursor-pointer hover:bg-blue-50 editable-text text-left text-lg'
          }`}
          onClick={() => handleTextClick(content.trainingTitle, `${path}trainingTitle`)}
          style={getFormattedStyle(getTextContent(content.trainingTitle).formatting)}
        >
          {getTextContent(content.trainingTitle).content}
        </div>
      )}

      {content.trainingBody && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.trainingBody, `${path}trainingBody`)}
          style={getFormattedStyle(getTextContent(content.trainingBody).formatting)}
          dangerouslySetInnerHTML={{
            __html: getTextContent(content.trainingBody).content
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          }}
        />
      )}

      {/* Page 4 specific content - Multiple sections */}
      {content.compensationTitle && (
        <div 
          className={`font-bold text-gray-900 p-2 rounded text-left text-lg ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.compensationTitle, `${path}compensationTitle`)}
          style={getFormattedStyle(getTextContent(content.compensationTitle).formatting)}
        >
          {getTextContent(content.compensationTitle).content}
        </div>
      )}

      {content.compensationBody && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.compensationBody, `${path}compensationBody`)}
          style={getFormattedStyle(getTextContent(content.compensationBody).formatting)}
          dangerouslySetInnerHTML={{
            __html: getTextContent(content.compensationBody).content
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          }}
        />
      )}

      {content.cancellingTitle && (
        <div 
          className={`font-bold text-gray-900 p-2 rounded text-left text-lg ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.cancellingTitle, `${path}cancellingTitle`)}
          style={getFormattedStyle(getTextContent(content.cancellingTitle).formatting)}
        >
          {getTextContent(content.cancellingTitle).content}
        </div>
      )}

      {content.cancellingBody && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.cancellingBody, `${path}cancellingBody`)}
          style={getFormattedStyle(getTextContent(content.cancellingBody).formatting)}
          dangerouslySetInnerHTML={{
            __html: getTextContent(content.cancellingBody).content
              .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
          }}
        />
      )}

      {content.publicityTitle && (
        <div 
          className={`font-bold text-gray-900 p-2 rounded text-left text-lg ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.publicityTitle, `${path}publicityTitle`)}
          style={getFormattedStyle(getTextContent(content.publicityTitle).formatting)}
        >
          {getTextContent(content.publicityTitle).content}
        </div>
      )}

      {content.publicityBody && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.publicityBody, `${path}publicityBody`)}
          style={getFormattedStyle(getTextContent(content.publicityBody).formatting)}
        >
          {getTextContent(content.publicityBody).content}
        </div>
      )}

      {/* Page 5 specific content - Multiple sections */}
      {content.modificationTitle && (
        <div 
          className={`font-bold text-gray-900 p-2 rounded text-left text-lg ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.modificationTitle, `${path}modificationTitle`)}
          style={getFormattedStyle(getTextContent(content.modificationTitle).formatting)}
        >
          {getTextContent(content.modificationTitle).content}
        </div>
      )}

      {content.modificationBody && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.modificationBody, `${path}modificationBody`)}
          style={getFormattedStyle(getTextContent(content.modificationBody).formatting)}
        >
          {getTextContent(content.modificationBody).content}
        </div>
      )}

      {content.lawTitle && (
        <div 
          className={`font-bold text-gray-900 p-2 rounded text-left text-lg ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.lawTitle, `${path}lawTitle`)}
          style={getFormattedStyle(getTextContent(content.lawTitle).formatting)}
        >
          {getTextContent(content.lawTitle).content}
        </div>
      )}

      {content.lawBody && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.lawBody, `${path}lawBody`)}
          style={getFormattedStyle(getTextContent(content.lawBody).formatting)}
        >
          {getTextContent(content.lawBody).content}
        </div>
      )}

      {content.witnessTitle && (
        <div 
          className={`font-bold text-gray-900 p-2 rounded text-left text-lg ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.witnessTitle, `${path}witnessTitle`)}
          style={getFormattedStyle(getTextContent(content.witnessTitle).formatting)}
        >
          {getTextContent(content.witnessTitle).content}
        </div>
      )}

      {content.witnessBody && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.witnessBody, `${path}witnessBody`)}
          style={getFormattedStyle(getTextContent(content.witnessBody).formatting)}
        >
          {getTextContent(content.witnessBody).content}
        </div>
      )}

      {/* Signatories for page 5 */}
      {content.signatories && (
        <div className="flex justify-between items-center mt-8">
          <div 
            className={`text-sm font-medium text-gray-700 p-2 rounded ${
              currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
            }`}
            onClick={() => handleTextClick(content.signatories.swipegen, `${path}signatories.swipegen`)}
            style={getFormattedStyle(getTextContent(content.signatories.swipegen).formatting)}
          >
            {getTextContent(content.signatories.swipegen).content}
          </div>
          <div 
            className={`text-sm font-medium text-gray-700 p-2 rounded ${
              currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
            }`}
            onClick={() => handleTextClick(content.signatories.dscasc, `${path}signatories.dscasc`)}
            style={getFormattedStyle(getTextContent(content.signatories.dscasc).formatting)}
          >
            {getTextContent(content.signatories.dscasc).content}
          </div>
        </div>
      )}
      
      {content.programOutcome && (
        <div 
          className={`text-lg font-bold text-gray-900 text-left mt-6 p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.programOutcome, `${path}programOutcome`)}
          style={getFormattedStyle(getTextContent(content.programOutcome).formatting)}
        >
          {getTextContent(content.programOutcome).content}
        </div>
      )}

      {content.body && (
        <div 
          className={`text-sm text-gray-800 leading-relaxed whitespace-pre-line p-2 rounded ${
            currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
          }`}
          onClick={() => handleTextClick(content.body, `${path}body`)}
          style={getFormattedStyle(getTextContent(content.body).formatting)}
          dangerouslySetInnerHTML={{
            __html: currentPage === 1 
              ? getTextContent(content.body).content
                  .replace(/\*\*(.*?)\*\*/g, '<strong class="text-Swipegen-light-blue">$1</strong>')
                  .replace(/\n\nTRAINING SESSIONS\n\n/g, '<br><br><strong>TRAINING SESSIONS</strong><br><br>')
              : getTextContent(content.body).content
                  .replace(/\*\*(.*?)\*\*/g, '<strong class="text-Swipegen-light-blue">$1</strong>')
          }}
        />
      )}
    </div>
  )

  const renderEditableModulesPage = (content, path) => (
    <div className="space-y-6">
      <div
        className={`text-xl font-bold text-gray-900 text-center p-2 rounded ${
          currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
        }`}
        onClick={() => handleTextClick(content.title, `${path}title`)}
      >
        {content.title}
      </div>
      
      <div className="overflow-x-auto">
        <table className="w-full border-collapse border border-gray-300">
          <thead>
            <tr className="bg-Swipegen-blue text-white">
              <th className="border border-gray-300 px-4 py-2 text-left font-bold">Module No.</th>
              <th className="border border-gray-300 px-4 py-2 text-left font-bold">Topic</th>
              <th className="border border-gray-300 px-4 py-2 text-left font-bold">Duration</th>
              <th className="border border-gray-300 px-4 py-2 text-left font-bold">Type</th>
              <th className="border border-gray-300 px-4 py-2 text-left font-bold">Description</th>
            </tr>
          </thead>
          <tbody>
            {content.modules.map((module, index) => (
              <tr key={module.number}>
                <td className="border border-gray-300 px-4 py-2 bg-gray-50 text-gray-900">{module.number}</td>
                <td 
                  className={`border border-gray-300 px-4 py-2 bg-gray-50 text-gray-900 ${
                    currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-100 editable-text'
                  }`}
                  onClick={() => handleTextClick(module.topic, `${path}modules.${index}.topic`)}
                >
                  {module.topic}
                </td>
                <td 
                  className={`border border-gray-300 px-4 py-2 bg-gray-50 text-gray-900 ${
                    currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-100 editable-text'
                  }`}
                  onClick={() => handleTextClick(module.duration.toString(), `${path}modules.${index}.duration`)}
                >
                  {module.duration}
                </td>
                <td 
                  className={`border border-gray-300 px-4 py-2 bg-gray-50 text-gray-900 ${
                    currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-100 editable-text'
                  }`}
                  onClick={() => handleTextClick(module.type, `${path}modules.${index}.type`)}
                >
                  {module.type}
                </td>
                <td 
                  className={`border border-gray-300 px-4 py-2 bg-blue-50 text-gray-900 ${
                    currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-100 editable-text'
                  }`}
                  onClick={() => handleTextClick(module.description, `${path}modules.${index}.description`)}
                >
                  {module.description}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )

  const renderEditableDetailsPage = (content, path) => (
    <div className="space-y-6">
      <div
        className={`text-xl font-bold text-gray-900 text-center p-2 rounded ${
          currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
        }`}
        onClick={() => handleTextClick(content.title, `${path}title`)}
      >
        {content.title}
      </div>
      
      <div className="max-w-md mx-auto">
        <table className="w-full border-collapse border border-gray-300">
          <thead>
            <tr className="bg-Swipegen-blue text-white">
              <th className="border border-gray-300 px-4 py-2 text-left font-bold">Attribute</th>
              <th className="border border-gray-300 px-4 py-2 text-left font-bold">Detail</th>
            </tr>
          </thead>
          <tbody>
            {content.details.map((detail, index) => (
              <tr key={index}>
                <td 
                  className={`border border-gray-300 px-4 py-2 bg-blue-50 text-gray-900 font-medium p-1 rounded ${
                    currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-100 editable-text'
                  }`}
                  onClick={() => handleTextClick(detail.attribute, `${path}details.${index}.attribute`)}
                >
                  {detail.attribute}
                </td>
                <td 
                  className={`border border-gray-300 px-4 py-2 bg-Swipegen-light-blue text-gray-900 p-1 rounded ${
                    currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-100 editable-text'
                  }`}
                  onClick={() => handleTextClick(detail.value, `${path}details.${index}.value`)}
                >
                  {detail.value}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        
        {content.note && (
          <div 
            className={`mt-4 p-3 bg-gray-50 rounded-lg ${
              currentPage === 1 || currentPage === 2 ? 'locked-area' : 'cursor-pointer hover:bg-blue-50 editable-text'
            }`}
            onClick={() => handleTextClick(content.note, `${path}note`)}
          >
            <p 
              className="text-sm text-gray-600"
              dangerouslySetInnerHTML={{
                __html: content.note
                  .replace(/\*\*(.*?)\*\*/g, '<strong class="text-Swipegen-light-blue">$1</strong>')
              }}
            />
          </div>
        )}
      </div>
    </div>
  )

  // Check if we have valid data
  if (!editedPages || editedPages.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No PDF pages to edit</p>
      </div>
    )
  }

  if (currentPage >= editedPages.length) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Invalid page number</p>
      </div>
    )
  }

  const currentPageData = editedPages[currentPage]
  const lockedAreas = currentPageData && currentPageData.lockedAreas ? currentPageData.lockedAreas : null
  console.log('Current page data:', currentPageData)

  return (
    <div className="space-y-6">
      {/* Editor Toolbar */}
      <div className="bg-white border border-gray-200 rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h3 className="font-medium text-gray-900">PDF Editor</h3>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Edit3 className="w-4 h-4" />
              <span>Click on text to edit</span>
            </div>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleSaveAll}
              className="btn-primary flex items-center space-x-2"
            >
              <Save className="w-4 h-4" />
              <span>Save All Changes</span>
            </button>
          </div>
        </div>
        
        <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> Header, footer, logo, and contact information areas are locked and cannot be edited.
            {(currentPage === 1 || currentPage === 2) && ` Page ${currentPage + 1} content is completely locked.`}
            These areas are highlighted in red.
          </p>
        </div>
      </div>

      {/* Page Navigation */}
      <div className="page-navigation">
        <button
          onClick={goToPreviousPage}
          disabled={currentPage === 0}
          className="flex items-center space-x-2"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous</span>
        </button>
        
        <div className="flex items-center space-x-2">
          <span className="page-indicator">
            Page {currentPage + 1} of {totalPages}
          </span>
          
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500">Go to:</span>
            <input
              type="number"
              min="1"
              max={totalPages}
              value={currentPage + 1}
              onChange={(e) => goToPage(parseInt(e.target.value) - 1)}
              className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-Swipegen-blue focus:border-transparent"
            />
          </div>
        </div>
        
        <button
          onClick={goToNextPage}
          disabled={currentPage === totalPages - 1}
          className="flex items-center space-x-2"
        >
          <span>Next</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Current Page Display */}
      <div className="flex justify-center">
        <div className="max-w-4xl w-full">
          <div className="pdf-page">
            {/* Header Locked Area */}
            {lockedAreas?.header && (
              <div 
                className="locked-overlay"
                style={{
                  top: lockedAreas.header.top,
                  left: lockedAreas.header.left,
                  width: lockedAreas.header.width,
                  height: lockedAreas.header.height
                }}
              >
                <div className="w-full h-full bg-gradient-to-r from-Swipegen-blue to-Swipegen-light-blue opacity-20"></div>
              </div>
            )}

            {/* Swipegen Logo (Locked) */}
            {lockedAreas?.logo && (
              <div 
                className="Swipegen-logo locked-overlay"
                style={{
                  top: lockedAreas.logo.top,
                  right: lockedAreas.logo.right,
                  width: lockedAreas.logo.width,
                  height: lockedAreas.logo.height
                }}
              >
                <div>SwipeGen</div>
                <div className="text-xs">GET IT RIGHT!</div>
              </div>
            )}

            {/* Main Content Area */}
            <div className="pdf-page-content">
              {renderEditableContent(currentPageData.content)}
            </div>

            {/* Footer Locked Area */}
            {lockedAreas?.footer && (
              <div 
                className="locked-overlay"
                style={{
                  top: lockedAreas.footer.top,
                  left: lockedAreas.footer.left,
                  width: lockedAreas.footer.width,
                  height: lockedAreas.footer.height
                }}
              >
                <div className="w-full h-full bg-gradient-to-r from-Swipegen-blue to-Swipegen-light-blue opacity-20"></div>
              </div>
            )}

            {/* Contact Information (Locked) */}
            {lockedAreas?.contactInfo && (
              <div 
                className="contact-info locked-overlay"
                style={{
                  bottom: lockedAreas.contactInfo.bottom,
                  right: lockedAreas.contactInfo.right,
                  width: lockedAreas.contactInfo.width,
                  height: lockedAreas.contactInfo.height
                }}
              >
                <div>
                  <Phone className="icon" />
                  +91-7985199972
                </div>
                <div>
                  <Mail className="icon" />
                  mail.swipegen@gmail.com
                </div>
                <div>
                  <Globe className="icon" />
                  www.swipegen.in
                </div>
              </div>
            )}

            {/* Page Number */}
            <div className="absolute bottom-4 left-4 text-xs text-gray-500">
              Page {currentPage + 1}
            </div>

            {/* Locked Area Indicators */}
            {lockedAreas && (
              <>
                <div className="absolute top-2 left-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                  Header Locked
                </div>
                <div className="absolute bottom-2 left-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                  Footer Locked
                </div>
                <div className="absolute top-2 right-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                  Logo Locked
                </div>
                <div className="absolute bottom-2 right-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                  Contact Locked
                </div>
              </>
            )}
            
            {/* Page 2 and 3 specific indicator */}
            {(currentPage === 1 || currentPage === 2) && (
              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 bg-red-100 text-red-800 text-sm px-4 py-2 rounded-lg font-medium">
                Page {currentPage + 1} - All Content Locked
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Text Editor Modal */}
      {textEditorOpen && (
        <TextEditor
          text={selectedText}
          onSave={handleTextSave}
          onCancel={() => setTextEditorOpen(false)}
          formatting={textFormat}
          onFormatChange={setTextFormat}
        />
      )}
    </div>
  )
}

export default PDFEditor
