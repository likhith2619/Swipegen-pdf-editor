import React from "react";
import { Phone, Mail, Globe } from "lucide-react";

const PDFPage = ({ page, common, pageNumber, isEditing }) => {
  if (!page) return null;

  // 🔹 Render text sections (About, COE, etc.)
  const renderSections = (sections) => (
    <div className="space-y-4">
      {sections.map((s) => (
        <p key={s.id} className="text-sm text-gray-800 leading-relaxed">
          {s.value}
        </p>
      ))}
    </div>
  );

  // 🔹 Render bullet/numbered list (Clients, Add-ons, Custom programs)
  const renderList = (list) => (
    <ul className="list-disc pl-6 space-y-2 text-sm text-gray-800">
      {list.map((item) => (
        <li key={item.id}>{item.value}</li>
      ))}
    </ul>
  );

  // 🔹 Render tables (Seminars, Workshops)
  const renderTable = (table) => (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse border border-gray-300 text-sm">
        <thead>
          <tr className="bg-Swipegen-blue text-white">
            {table.columns.map((col, i) => (
              <th
                key={i}
                className="border px-4 py-2 text-left font-bold whitespace-nowrap"
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row) => (
            <tr key={row.id}>
              {Object.values(row).map((val, i) =>
                i === 0 ? null : ( // skip `id`
                  <td
                    key={i}
                    className={`border px-4 py-2 ${
                      i === table.columns.length - 1
                        ? "bg-blue-50"
                        : "bg-gray-50"
                    }`}
                  >
                    {val}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  // 🔹 Main Page Renderer
  const renderContent = () => (
    <div className="space-y-6">
      {page.title && (
        <h1 className="font-bold text-gray-900 text-xl text-center">
          {page.title}
        </h1>
      )}
      {page.sections && renderSections(page.sections)}
      {page.list && renderList(page.list)}
      {page.table && renderTable(page.table)}
    </div>
  );

  return (
    <div className="pdf-page relative">
      {/* ✅ Header */}
      {common?.headerImage && (
        <img
          src={common.headerImage.src}
          alt="Header"
          className="absolute top-0 left-0 w-full object-cover"
          style={{
            height: common.headerImage.height,
            maxHeight: common.headerImage.height,
          }}
        />
      )}

      {/* ✅ Logo (supports right alignment if provided) */}
      {common?.logo && (
        <img
          src={common.logo.src}
          alt="Logo"
          className="absolute object-contain"
          style={{
            top: common.logo.position?.y,
            ...(common.logo.position?.right !== undefined
              ? { right: common.logo.position.right }
              : { left: common.logo.position?.x }),
            width: common.logo.width,
            height: common.logo.height,
          }}
        />
      )}

      {/* ✅ Main Content */}
      <div className="pdf-page-content mt-24 mb-16 px-8">
        {renderContent()}
      </div>

      {/* ✅ Footer */}
      {common?.footerImage && (
        <img
          src={common.footerImage.src}
          alt="Footer"
          className="absolute bottom-0 left-0 w-full object-cover"
          style={{
            height: common.footerImage.height,
            maxHeight: common.footerImage.height,
          }}
        />
      )}

      {/* ✅ Contact Info */}
      <div className="absolute bottom-2 right-4 text-xs text-gray-700 space-y-1">
        <div className="flex items-center space-x-1">
          <Phone className="w-3 h-3" />
          <span>{common?.contact?.phone}</span>
        </div>
        <div className="flex items-center space-x-1">
          <Mail className="w-3 h-3" />
          <span>{common?.contact?.email}</span>
        </div>
        <div className="flex items-center space-x-1">
          <Globe className="w-3 h-3" />
          <span>{common?.contact?.website}</span>
        </div>
      </div>

      {/* ✅ Page Number */}
      <div className="absolute bottom-2 left-4 text-xs text-gray-500">
        Page {pageNumber}
      </div>

      {/* 🔒 Locked Indicators (only when editing) */}
      {isEditing && (
        <>
          <div className="absolute top-2 left-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
            Header Locked
          </div>
          <div className="absolute bottom-10 left-2 bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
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
    </div>
  );
};

export default PDFPage;
