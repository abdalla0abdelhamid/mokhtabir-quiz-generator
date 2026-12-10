<div align="center">

# 🎓 مُختبِر | Mokhtabir
### AI-Powered Study Quiz Generator for Lecture Slides

Turn lecture slides (**PDF**, **PPTX**, **TXT**) and study notes into interactive **Multiple Choice (MCQ)** and **True / False (T/F)** quizzes with instant grading and clear explanations.

[Features](#-key-features) • [Project Structure](#-project-structure) • [Tech Stack](#-tech-stack) • [Deployment](#-deployment-guide) • [Developer](#-developer)

</div>

---

## ✨ Key Features | أبرز المميزات

| Feature | Description | الوصف |
| :--- | :--- | :--- |
| **📄 Multi-Format Parsing** | Extracts text directly in the browser from `PDF`, `PPTX`, and `TXT` files or pasted notes. | استخراج النص مباشرة من ملفات `PDF` و `PPTX` و `TXT` أو لصق النص يدوياً. |
| **🌐 Bilingual Support** | Automatically detects Arabic or English content and generates questions & explanations in the same language. | يتعرف تلقائياً على لغة المحاضرة (عربي أو إنجليزي) ويولد الأسئلة والشرح بنفس اللغة. |
| **⚙️ Custom Quiz Builder** | Choose question type (`Mixed`, `MCQ`, `T/F`), count (`5`, `10`, `15`, `30`, `45`), and difficulty (`Easy`, `Medium`, `Hard`). | تخصيص نوع الأسئلة، وعددها (`5` إلى `45` سؤالاً)، ومستوى الصعوبة. |
| **⚡ Instant Grading & Review** | Displays score, percentage, right/wrong breakdown, and detailed explanations after submission. | تصحيح فوري، عرض النسبة المئوية، وتوضيح سبب الإجابة الصحيحة لكل سؤال. |
| **🔒 Secure API Proxy** | Keeps your Gemini API key hidden on the server via Vercel Environment Variables. | حماية مفتاح `API` عبر مسار سيرفر خلفي ومتغيرات البيئة على `Vercel`. |

---

## 📁 Project Structure | هيكل المشروع

```text
mokhtabir/
├── api/
│   └── generate.js      # Serverless proxy endpoint communicating with Gemini API
├── index.html           # Complete student interface, file parsers & quiz engine
└── README.md            # Project documentation
```

---

## 🛠️ Tech Stack | التقنيات المستخدمة

- **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript (ES6+)
- **Document & Slide Parsers:** `PDF.js` (PDF text extraction) & `JSZip` (PPTX XML extraction)
- **Serverless Function & Hosting:** Vercel Serverless Functions
- **AI Model:** Google Gemini API (`gemini-3-flash-preview`)
- **Typography & Icons:** `Cairo` & `Inter` Google Fonts, Phosphor Icons

---

## 👨‍💻 Developer | المطور

**Abdalla Abdelhameid**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=flat-square&logo=linkedin)](https://www.linkedin.com/in/abdalla-abdelhameid)
[![GitHub](https://img.shields.io/badge/GitHub-Profile-181717?style=flat-square&logo=github)](https://github.com/abdalla0abdelhamid)
