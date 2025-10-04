# 🔧 Font & Layout Fix Setup Guide

## ✅ **Option 1: Use Original Fonts**

### Step 1: Add Font Files
1. Create a `fonts` folder in your `public` directory:
   ```
   public/
   └── fonts/
       ├── OpenSans-Regular.ttf
       ├── OpenSans-Bold.ttf
       ├── Roboto-Regular.ttf
       ├── Roboto-Bold.ttf
       ├── Arial-Regular.ttf
       └── Arial-Bold.ttf
   ```

2. **Download fonts from:**
   - **Open Sans**: https://fonts.google.com/specimen/Open+Sans
   - **Roboto**: https://fonts.google.com/specimen/Roboto
   - **Arial**: Usually available on Windows/Mac systems

3. **Font priority order** (the app will use the first available):
   - OpenSans-Regular.ttf (best for web)
   - Roboto-Regular.ttf (good alternative)
   - Arial-Regular.ttf (system font)
   - Helvetica (fallback)

### Step 2: Test Font Loading
- Open browser console and look for messages like:
  - ✅ `Using OpenSans-Regular`
  - ✅ `Using OpenSans-Bold`
  - ❌ `Using Helvetica fallback` (if fonts not found)

---

## ✅ **Option 2: Use Background Images (Recommended)**

### Step 1: Export Page Images
1. **From your original brochure PDF:**
   - Export each page as PNG (300 DPI recommended)
   - Save as: `page1_background.png`, `page2_background.png`, etc.

2. **Create images folder:**
   ```
   public/
   └── images/
       ├── page1_background.png
       ├── page2_background.png
       ├── page3_background.png
       └── ...
   ```

### Step 2: Adjust Text Positions
Edit the `textPositions` object in `App.jsx` (around line 239):

```javascript
const textPositions = {
  0: { // Page 1
    title: { x: 50, y: height - 140, maxWidth: 500 },
    body: { x: 50, y: height - 180, maxWidth: 500 },
    greeting: { x: 50, y: height - 220, maxWidth: 500 },
  },
  1: { // Page 2
    title: { x: 50, y: height - 140, maxWidth: 500 },
    body: { x: 50, y: height - 180, maxWidth: 500 },
  },
  // Add more pages as needed
};
```

**Adjust coordinates based on your layout:**
- `x`: Horizontal position (left to right)
- `y`: Vertical position (top to bottom, PDF uses bottom-left origin)
- `maxWidth`: Maximum text width before wrapping

---

## 🎯 **How It Works Now**

### **With Background Images (Option 2):**
1. ✅ **Original layout preserved** - Background image maintains exact design
2. ✅ **Fonts preserved** - Original fonts stay intact in background
3. ✅ **Only editable text overlaid** - Clean, precise positioning
4. ✅ **No overlapping issues** - Text positioned exactly where needed

### **With Original Fonts (Option 1):**
1. ✅ **Better font matching** - Uses actual fonts instead of Helvetica
2. ✅ **Improved spacing** - Proper line height and kerning
3. ✅ **Multiple font fallbacks** - Tries OpenSans → Roboto → Arial → Helvetica
4. ✅ **Enhanced text metrics** - Better line spacing calculations

---

## 🚀 **Quick Setup (Recommended)**

1. **Export your brochure pages as PNG images**
2. **Place them in `public/images/` as `page1_background.png`, etc.**
3. **Test the PDF generation** - it will automatically use background images
4. **Adjust text positions** in the code if needed

This approach gives you **perfect layout preservation** with **exact font matching**!

---

## 🔍 **Debugging**

Check browser console for:
- `Loaded background image for page X` ✅
- `Using background image for page X` ✅
- `Using OpenSans-Regular` ✅
- `No background image for page X, using text-only layout` (fallback)

---

## 📝 **Notes**

- **Background images are prioritized** - if found, they override text-only layout
- **Font loading is automatic** - tries multiple fonts in order
- **Text positioning is customizable** - adjust coordinates as needed
- **Both options work together** - background images + better fonts = best results

