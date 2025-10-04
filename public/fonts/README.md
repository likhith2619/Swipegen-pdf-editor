# Font Setup Instructions

## 🎯 **Two Powerful Approaches to Fix Font Issues**

Your PDF editor now supports **both template-based and enhanced font embedding** approaches:

### ✅ **Approach 1: Template-based (Recommended)**
- Uses your original PDF as a template
- **Preserves ALL original fonts perfectly**
- No font substitution issues
- Perfect layout consistency

### ✅ **Approach 2: Enhanced Font Embedding**
- Embeds Calibri fonts to match your brochure
- Falls back to other fonts if Calibri not available
- Good for rebuilding from JSON data

---

## 🚀 **Quick Setup**

### **For Template-based Approach (Recommended)**
1. **Place your original brochure PDF** in `/public/template.pdf`
2. **That's it!** The editor will use it as a template and preserve all fonts

### **For Enhanced Font Embedding**
1. **Add these font files to `public/fonts/`:**

**Required (for exact match):**
- `Calibri.ttf` - **Primary font for your brochure**
- `Calibri-Bold.ttf` - **Bold headings**

**Optional (fallbacks):**
- `OpenSans-Regular.ttf`
- `OpenSans-Bold.ttf` 
- `Roboto-Regular.ttf`
- `Arial-Regular.ttf`

---

## 📥 **Where to Get Fonts**

### **Calibri Fonts (Exact Match)**
- **Google Fonts**: [Calibri](https://fonts.google.com/specimen/Calibri)
- **Microsoft Fonts**: Download from Microsoft's font collection
- **System Fonts**: Copy from Windows/Mac system fonts

### **Fallback Fonts**
- **Google Fonts**: [Open Sans](https://fonts.google.com/specimen/Open+Sans)
- **Google Fonts**: [Roboto](https://fonts.google.com/specimen/Roboto)

---

## 🔍 **Font Analysis Tool**

Use the **"🔍 Analyze Fonts"** button in the editor to:
- Detect fonts in your template PDF
- Get recommendations for exact font files needed
- See which fonts are used on each page

---

## 📊 **Expected Results**

### **Template-based Approach:**
- ✅ **Perfect font preservation** - Uses exact same fonts as original
- ✅ **Perfect layout** - Maintains original spacing and positioning
- ✅ **No font substitution** - No Helvetica fallbacks
- ✅ **100% visual consistency**

### **Enhanced Font Embedding:**
- ✅ **Calibri fonts** - Matches your brochure exactly
- ✅ **Smart fallbacks** - Uses OpenSans/Roboto if Calibri missing
- ✅ **Better spacing** - Proper line heights and text wrapping
- ✅ **Font consistency** - Same fonts throughout document

---

## 🛠️ **Troubleshooting**

### **If fonts still look wrong:**
1. Check browser console for font loading errors
2. Verify font files are in `public/fonts/`
3. Make sure font filenames match exactly (case-sensitive)
4. Try template-based approach for maximum fidelity

### **If template approach fails:**
1. Make sure `/public/template.pdf` exists
2. Check template PDF is not corrupted
3. Verify template PDF has embedded fonts
4. Fallback to enhanced font embedding

### **If Save button doesn't work:**
1. Make sure you're editing text (click on text fields)
2. Check browser console for errors
3. Try "Save As" instead of "Save"

---

## 🎉 **Success Indicators**

You'll know it's working when you see these console messages:

### **Template-based:**
```
🎯 Using Template-based approach (Solution 1)
✅ Template loaded successfully
🎯 Using original font: [FontName]
✅ Template-based PDF generated successfully!
🎉 Original fonts and layout preserved!
```

### **Enhanced Font Embedding:**
```
🎯 Using Enhanced Font Embedding approach (Solution 2)
🎯 Using Calibri - EXACT MATCH for your brochure! Perfect spacing!
🎯 Using Calibri-Bold - EXACT MATCH for your brochure headings! Perfect spacing!
✅ Enhanced font PDF generated successfully!
```

---

## 💡 **Pro Tips**

1. **Use Template-based** for maximum fidelity
2. **Use Font Analysis** to understand your PDF's fonts
3. **Keep Calibri fonts** as backup for enhanced embedding
4. **Check console logs** for detailed font information
5. **Test both approaches** to see which works best for your use case

---

**Need Help?** Check the browser console for detailed font loading logs and recommendations!

