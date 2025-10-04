import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PDFPage from "./PDFPage";

const PDFViewer = ({ data, pages, currentPage, onPageChange, isEditing = false }) => {
  if (!pages || pages.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        No PDF pages to display
      </div>
    );
  }

  const totalPages = pages.length;
  const { common } = data; // ✅ Global design (logo, header, footer, contact)

  // 🔹 Navigation helpers
  const goToPreviousPage = () => {
    if (currentPage > 0) onPageChange(currentPage - 1);
  };

  const goToNextPage = () => {
    if (currentPage < totalPages - 1) onPageChange(currentPage + 1);
  };

  const goToPage = (pageNumber) => {
    if (pageNumber >= 0 && pageNumber < totalPages) {
      onPageChange(pageNumber);
    }
  };

  // 🔹 Reusable Page Navigation UI
  const NavigationControls = () => (
    <div className="flex justify-between items-center py-3">
      {/* Previous Button */}
      <button
        onClick={goToPreviousPage}
        disabled={currentPage === 0}
        className="flex items-center px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
      >
        <ChevronLeft className="w-4 h-4" />
        <span className="ml-1">Previous</span>
      </button>

      {/* Page Info + Jump To */}
      <div className="flex items-center space-x-4">
        <span className="text-sm text-gray-600">
          Page {currentPage + 1} of {totalPages}
        </span>
        <div className="flex items-center space-x-1">
          <span className="text-sm text-gray-500">Go to:</span>
          <input
            type="number"
            min="1"
            max={totalPages}
            value={currentPage + 1}
            onChange={(e) => goToPage(parseInt(e.target.value, 10) - 1)}
            className="w-16 px-2 py-1 text-sm border border-gray-300 rounded focus:ring-2 focus:ring-blue-400"
          />
        </div>
      </div>

      {/* Next Button */}
      <button
        onClick={goToNextPage}
        disabled={currentPage === totalPages - 1}
        className="flex items-center px-3 py-1 rounded bg-gray-200 hover:bg-gray-300 disabled:opacity-50"
      >
        <span className="mr-1">Next</span>
        <ChevronRight className="w-4 h-4" />
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* 🔹 Top Navigation */}
      <NavigationControls />

      {/* 🔹 Page Thumbnails */}
      <div className="flex justify-center">
        <div className="flex space-x-2 overflow-x-auto pb-4 max-w-full">
          {pages.map((_, index) => (
            <button
              key={index}
              onClick={() => goToPage(index)}
              className={`flex-shrink-0 w-16 h-20 border-2 rounded flex items-center justify-center text-xs font-medium transition-all
                ${
                  index === currentPage
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-300 hover:border-gray-400"
                }`}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>

      {/* 🔹 Current Page (Always with common design/logo) */}
      <div className="flex justify-center">
        <div className="max-w-4xl w-full shadow-lg border border-gray-200 rounded-lg bg-white">
          <PDFPage
            page={pages[currentPage]}
            common={common}       // ✅ Apply design + logo to every page
            pageNumber={currentPage + 1}
            isEditing={isEditing} // 🔒 Editing indicators if enabled
          />
        </div>
      </div>

      {/* 🔹 Bottom Navigation */}
      <NavigationControls />
    </div>
  );
};

export default PDFViewer;
