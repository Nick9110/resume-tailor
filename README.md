# Resume Tailor Studio 🚀

Resume Tailor Studio is a modern, AI-powered web application that automatically tailors your LaTeX resume for specific job applications. It supports dynamic multi-model routing so you can choose the right AI for the job.

With a beautiful dark-mode glassmorphic interface, it seamlessly rewrites your content to highlight relevant skills and experiences while **strictly preserving** your original LaTeX formatting, alignment, and document structure.

---

## ✨ Key Features

- **Multi-Model Support**: Use the best models from Google Gemini (including 3.1 Pro & 2.5 series), OpenAI, Anthropic Claude, xAI Grok, and Groq.
- **Flawless LaTeX Preservation**: Specially prompted to preserve your Overleaf formatting, alignment environments (tabular, itemize, etc.), and custom macros while escaping special characters.
- **Smart Formatting Extraction**: Dynamically reorders existing skills to favor those mentioned in the Job Description, and naturally injects keywords into bullet points using strong action verbs.
- **One-Click Delivery**: Direct "Open in Overleaf" button via Overleaf's snippet API, plus one-click copy and download options.
- **Autosave & History Retrieval**: Automatically caches your paste progress locally and tracks past generations allowing you to quickly reload previous states.

---

## 🛠️ Setup & Installation

### 1. Clone & Install Dependencies
\`\`\`bash
git clone <your-repo-url>
cd resume-tailor
npm install
\`\`\`

### 2. Environment Variables
Copy the example environment file and add the API keys for the providers you want to enable. 
*(You only need to configure the keys for the providers you want to use.)*

\`\`\`bash
cp .env.local.example .env.local
\`\`\`

**Available Keys in `.env.local`**:
\`\`\`env
# Optional: Add any mix of the following keys
OPENAI_API_KEY="sk-proj-..."
ANTHROPIC_API_KEY="sk-ant-..."
GEMINI_API_KEY="AIza..."
GROQ_API_KEY="gsk_..."
XAI_API_KEY="xai-..."
\`\`\`

### 3. Run the Development Server
\`\`\`bash
npm run dev
\`\`\`
Visit [http://localhost:3000](http://localhost:3000) to view the app!

---

## 💡 How it Works

1. **Import your LaTeX Resume**: Copy your raw `.tex` source code from Overleaf and paste it into Step 1.
2. **Provide Job Details**: Input the target company, role, and paste the job description.
3. **Select Provider & Model**: Choose from any of the AI providers you configured via environment keys (e.g., Gemini 3.1 Pro Preview).
4. **Generate & Export**: Click "Tailor" and export your revised output directly back into Overleaf, safely compiled and ready to send.

---

## 🧠 AI Prompting Strategy (The "Secret Sauce")
The backend prompts are heavily optimized strictly for LaTeX. The AI is informed to:
- Preserve original `\begin{tabular}`, `\hfill`, `\hspace` indentations to not break visual structure.
- Escape special LaTeX characters (`\&`, `\%`, `\$`) that inevitably appear in organic text.
- Omit markdown code blocks entirely to ensure parsing purity.
- Modify *only* content (descriptions, skill rankings, summaries) while leaving all personal information and contact formatting perfectly untouched.

---

## 📂 Project Structure

\`\`\`text
app/
  page.tsx          ← Main Client Application & UI State
  page.css          ← Premium Glassmorphism Theme & Micro-animations
  layout.tsx        ← Next.js Root Layout
  api/
    tailor/
      route.ts      ← Multi-Agent Provider Router & Calling logic
\`\`\`

---

## 🎨 Built With
- **Next.js 14** (App Router)
- **React 18**
- **Vanilla CSS** (Custom Design System with responsive flex/grid layouts)
- AI SDKs & Native Fetch implementation for **OpenAI, Claude, Gemini, Groq, and xAI**.

---

*Build faster, apply smarter, and land the interview!*
