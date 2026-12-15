/**
 * English interface string → Arabic. Taken from the ar-SA locale files of
 * Quartz core and the enabled community plugins; entries those files lack are
 * hand-written (marked "added").
 */
export const AR: Record<string, string> = {
  // site title (configuration.pageTitle)
  "Mohamed's Digital Garden": "حديقة محمد الرقمية",
  // core
  Untitled: "غير معنون",
  "No description provided": "لم يتم تقديم أي وصف",
  "Link to original": "وصلة للملاحظة الرئيسة",
  "Recent Notes": "آخر الملاحظات",
  "Recent notes": "آخر الملاحظات",
  "Not Found": "غير موجود",
  "Either this page is private or doesn't exist.": "إما أن هذه الصفحة خاصة أو غير موجودة.",
  "Return to Homepage": "العودة للصفحة الرئيسية",
  Folder: "مجلد",
  Tag: "الوسم",
  "Tag Index": "فهرس الوسوم",
  // plugins
  Explorer: "المستعرض",
  Search: "بحث",
  "Search for something": "ابحث عن شيء ما",
  "Search for something...": "ابحث عن شيء ما...",
  "No results.": "لا توجد نتائج.", // added
  "Try another search term?": "جرّب كلمة بحث أخرى؟", // added
  "Filter by tag": "تصفية حسب الوسم", // added
  "No matching tags": "لا توجد وسوم مطابقة", // added
  "Table of Contents": "فهرس المحتويات",
  Backlinks: "الروابط الواردة",
  "No backlinks found": "لا توجد روابط واردة",
  "Graph View": "التمثيل التفاعلي",
  "Global Graph": "التمثيل الكامل",
  "Graph could not load. Check your network connection.": "تعذّر تحميل التمثيل. تحقّق من اتصالك بالشبكة.",
  "Dark mode": "الوضع الليلي",
  "Light mode": "الوضع النهاري",
  "Reader mode": "وضع القارئ",
  "Created with": "أُنشئ باستخدام",
  Properties: "الخصائص", // added
  Home: "الرئيسية", // added (breadcrumbs root)
  "Switch language": "تبديل اللغة", // added (this plugin)
};

export const AR_TEMPLATES: Array<{ en: RegExp; ar: (m: RegExpMatchArray) => string }> = [
  {
    en: /^(\d+) min read$/,
    ar: (m) => (m[1] === "1" ? "دقيقة أو أقل للقراءة" : m[1] === "2" ? "دقيقتان للقراءة" : `${m[1]} دقائق للقراءة`),
  },
  { en: /^1 item under this folder\.$/, ar: () => "يوجد عنصر واحد فقط تحت هذا المجلد" },
  { en: /^(\d+) items under this folder\.$/, ar: (m) => `يوجد ${m[1]} عناصر تحت هذا المجلد.` },
  { en: /^1 item with this tag\.$/, ar: () => "يوجد عنصر واحد فقط تحت هذا الوسم" },
  { en: /^(\d+) items with this tag\.$/, ar: (m) => `يوجد ${m[1]} عناصر تحت هذا الوسم.` },
  { en: /^Showing first (\d+) tags\.$/, ar: (m) => `إظهار أول ${m[1]} وسوم.` },
  { en: /^Found (\d+) total tags\.$/, ar: (m) => `يوجد ${m[1]} وسوم.` },
  { en: /^See (\d+) more →$/, ar: (m) => `تصفح ${m[1]} أكثر ←` },
  { en: /^Last (\d+) notes$/, ar: (m) => `آخر ${m[1]} ملاحظة` },
  { en: /^Transclude of (.+)$/, ar: (m) => `مقتبس من ${m[1]}` },
];
