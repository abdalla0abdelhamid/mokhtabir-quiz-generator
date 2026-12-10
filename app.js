// إعداد مكتبة PDF.js لتشغيل عامل الاستخراج في الخلفية
if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// حالة التطبيق المركزية (Application State)
const state = {
    extractedText: '',
    fileName: '',
    questionType: 'mixed', // 'mixed', 'mcq', 'tf'
    questionCount: 5,
    difficulty: 'متوسط (فهم واستيعاب)',
    questions: [],
    userAnswers: {}, // { questionIndex: selectedOptionIndex }
    isSubmitted: false,
    isGenerating: false
};

// عناصر الواجهة الرئيسية
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const slidesTextarea = document.getElementById('slides-textarea');

// نظام التنبيهات المخصص (Toast) كبديل لـ alert
function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');

    const colors = {
        info: 'bg-slate-800 text-white border-slate-700',
        success: 'bg-emerald-600 text-white border-emerald-500',
        error: 'bg-red-600 text-white border-red-500',
        warning: 'bg-amber-500 text-white border-amber-400'
    };
    const icons = {
        info: 'ph-info',
        success: 'ph-check-circle',
        error: 'ph-warning-circle',
        warning: 'ph-warning'
    };

    toast.className = `${colors[type] || colors.info} border px-4 py-3 rounded-xl shadow-lg flex items-center gap-3 text-sm font-semibold pointer-events-auto transition-all duration-300 transform translate-y-0 opacity-100`;
    toast.innerHTML = `<i class="ph-fill ${icons[type] || icons.info} text-xl shrink-0"></i><span>${escapeHtml(message)}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('opacity-0', '-translate-y-2');
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

// التبديل بين تبويب رفع ملف وتبويب لصق نص
function switchInputTab(tab) {
    const tabFileBtn = document.getElementById('tab-file');
    const tabTextBtn = document.getElementById('tab-text');
    const fileView = document.getElementById('input-file-view');
    const textView = document.getElementById('input-text-view');

    if (tab === 'file') {
        tabFileBtn.className = 'flex-1 py-2.5 text-sm font-bold rounded-lg bg-white text-primary-600 shadow-sm transition flex items-center justify-center gap-2';
        tabTextBtn.className = 'flex-1 py-2.5 text-sm font-bold rounded-lg text-slate-600 hover:text-slate-800 transition flex items-center justify-center gap-2';
        fileView.classList.remove('hidden');
        textView.classList.add('hidden');
    } else {
        tabTextBtn.className = 'flex-1 py-2.5 text-sm font-bold rounded-lg bg-white text-primary-600 shadow-sm transition flex items-center justify-center gap-2';
        tabFileBtn.className = 'flex-1 py-2.5 text-sm font-bold rounded-lg text-slate-600 hover:text-slate-800 transition flex items-center justify-center gap-2';
        textView.classList.remove('hidden');
        fileView.classList.add('hidden');
    }
}

// أحداث السحب والإفلات واختيار الملفات والكتابة
if (dropZone && fileInput) {
    dropZone.addEventListener('click', () => fileInput.click());

    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-active');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-active');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-active');
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleFileUpload(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files.length > 0) {
            handleFileUpload(e.target.files[0]);
            e.target.value = '';
        }
    });
}

if (slidesTextarea) {
    slidesTextarea.addEventListener('input', (e) => {
        const text = e.target.value;
        state.extractedText = text;
        document.getElementById('char-count').textContent = `${text.length} حرف`;
    });
}

// معالجة الملف المرفوع (PDF, PPTX, TXT)
async function handleFileUpload(file) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'pptx', 'txt'].includes(ext)) {
        showToast('صيغة الملف غير مدعومة. يرجى رفع ملف PDF أو PPTX أو TXT.', 'error');
        return;
    }

    showToast('جاري استخراج النص من السلايدز...', 'info');
    state.fileName = file.name;

    try {
        let text = '';
        if (ext === 'txt') {
            text = await file.text();
        } else if (ext === 'pdf') {
            text = await extractTextFromPDF(file);
        } else if (ext === 'pptx') {
            text = await extractTextFromPPTX(file);
        }

        text = text.trim();
        const cleanText = text.replace(/--- Slide \d+ ---/g, '').trim();

        if (!cleanText || cleanText.length < 30) {
            showToast('لم يتم العثور على نص قابل للنسخ في هذا الملف (قد يكون ملفاً مصوراً Scan). يرجى رفع ملف سلايدز نصي أو لصق المحتوى يدوياً.', 'warning');
            return;
        }

        state.extractedText = text;
        slidesTextarea.value = text;
        document.getElementById('char-count').textContent = `${text.length.toLocaleString()} حرف`;

        const wordCount = cleanText.split(/\s+/).filter(Boolean).length;
        document.getElementById('file-name-display').textContent = file.name;
        document.getElementById('file-stats-display').textContent = `تم استخراج حوالي ${wordCount.toLocaleString()} كلمة بنجاح`;
        document.getElementById('file-info-card').classList.remove('hidden');

        showToast('تم قراءة السلايدز بنجاح! اضغط على "توليد الاختبار الآن".', 'success');
    } catch (error) {
        console.error('File parsing error:', error);
        showToast('حدث خطأ أثناء قراءة الملف. تأكد من أن الملف سليم وغير محمي بكلمة مرور.', 'error');
    }
}

// استخراج النص من ملفات PDF باستخدام PDF.js
async function extractTextFromPDF(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    let fullText = '';

    for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map(item => item.str).join(' ');
        fullText += `\n--- Slide ${i} ---\n` + pageText;
    }
    return fullText;
}

// استخراج النص من ملفات PowerPoint (.pptx) باستخدام JSZip
async function extractTextFromPPTX(file) {
    const arrayBuffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(arrayBuffer);
    let fullText = '';

    const slideFiles = Object.keys(zip.files)
        .filter(name => name.match(/^ppt\/slides\/slide\d+\.xml$/))
        .sort((a, b) => {
            const numA = parseInt(a.match(/slide(\d+)\.xml/)[1]);
            const numB = parseInt(b.match(/slide(\d+)\.xml/)[1]);
            return numA - numB;
        });

    const parser = new DOMParser();
    for (let i = 0; i < slideFiles.length; i++) {
        const xmlString = await zip.files[slideFiles[i]].async('string');
        const xmlDoc = parser.parseFromString(xmlString, 'application/xml');
        const textNodes = xmlDoc.getElementsByTagName('a:t');
        let slideText = '';
        for (let j = 0; j < textNodes.length; j++) {
            slideText += textNodes[j].textContent + ' ';
        }
        if (slideText.trim()) {
            fullText += `\n--- Slide ${i + 1} ---\n` + slideText.trim();
        }
    }
    return fullText;
}

// مسح الملف المرفوع
function clearUploadedFile() {
    fileInput.value = '';
    state.extractedText = '';
    state.fileName = '';
    slidesTextarea.value = '';
    document.getElementById('char-count').textContent = '0 حرف';
    document.getElementById('file-info-card').classList.add('hidden');
}

// مسح النص اليدوي
function clearText() {
    slidesTextarea.value = '';
    state.extractedText = '';
    document.getElementById('char-count').textContent = '0 حرف';
}

// اختيار إعدادات الاختبار
function selectOption(category, value, btnElement) {
    if (category === 'type') state.questionType = value;
    if (category === 'count') state.questionCount = value;
    if (category === 'difficulty') state.difficulty = value;

    const groupButtons = document.querySelectorAll(`.setting-btn-${category}`);
    groupButtons.forEach(btn => {
        btn.classList.remove('border-2', 'border-primary-600', 'bg-primary-50', 'text-primary-700', 'font-bold');
        btn.classList.add('border', 'border-slate-200', 'bg-white', 'text-slate-600', 'font-semibold');
    });

    btnElement.classList.remove('border', 'border-slate-200', 'bg-white', 'text-slate-600', 'font-semibold');
    btnElement.classList.add('border-2', 'border-primary-600', 'bg-primary-50', 'text-primary-700', 'font-bold');
}

// توليد الأسئلة عبر المسار الآمن على السيرفر (/api/generate)
async function generateQuiz() {
    if (state.isGenerating) return;

    const content = state.extractedText.trim();
    if (!content || content.length < 30) {
        showToast('يرجى رفع ملف سلايدز نصي أو لصق محتوى المحاضرة (30 حرفاً على الأقل).', 'warning');
        return;
    }

    state.isGenerating = true;
    const generateBtn = document.getElementById('generate-btn');
    if (generateBtn) generateBtn.disabled = true;

    document.getElementById('setup-section').classList.add('hidden');
    document.getElementById('quiz-section').classList.add('hidden');
    document.getElementById('loading-section').classList.remove('hidden');

    const loadingTitle = document.getElementById('loading-title');
    const loadingSubtitle = document.getElementById('loading-subtitle');
    const loadingBar = document.getElementById('loading-bar');

    loadingTitle.textContent = `جاري صياغة ${state.questionCount} سؤال من السلايدز...`;
    loadingSubtitle.textContent = state.questionCount >= 30
        ? 'قد يستغرق توليد هذا العدد الكبير من الأسئلة بضع ثوانٍ إضافية لضمان الدقة وتغطية كافة أجزاء المحاضرة'
        : 'يقوم الذكاء الاصطناعي بقراءة المفاهيم الأساسية وإعداد اختبار مخصص لك';
    loadingBar.style.width = '45%';

    const apiUrl = '/api/generate';

    try {
        let typeInstruction = '';
        if (state.questionType === 'mcq') {
            typeInstruction = 'Generate ONLY Multiple Choice Questions (type: "mcq"), each with exactly 4 distinct options.';
        } else if (state.questionType === 'tf') {
            typeInstruction = 'Generate ONLY True/False Questions (type: "tf"), each with exactly 2 options: ["True", "False"] if the material is in English, or ["صح", "خطأ"] if the material is in Arabic.';
        } else {
            typeInstruction = 'Generate a balanced mix of Multiple Choice Questions (type: "mcq" with 4 options) and True/False Questions (type: "tf" with 2 options: ["True", "False"] for English or ["صح", "خطأ"] for Arabic).';
        }

        const systemPrompt = `You are an expert university professor and educational assessment designer.
Your task is to analyze the provided lecture slides or study notes and create an accurate, comprehensive, and engaging quiz for students.
Rules:
1. Detect the primary language of the provided text (Arabic or English). Generate the questions, options, and explanations in that SAME language! (If text is English, write questions & explanations in English; if Arabic, write them in Arabic).
2. Generate ${state.questionCount} distinct, non-repetitive questions covering all parts of the provided content thoroughly.
3. ${typeInstruction}
4. Difficulty level: ${state.difficulty}.
5. For every question, provide a clear, helpful, and concise explanation clarifying why the correct answer is right based on the material.
6. Ensure 'correctIndex' is a valid 0-based integer index within the bounds of the 'options' array.`;

        const truncatedContent = content.slice(0, 32000);

        const payload = {
            contents: [{
                role: 'user',
                parts: [{ text: `Create a comprehensive ${state.questionCount}-question quiz covering the entire following lecture content:\n\n${truncatedContent}` }]
            }],
            systemInstruction: { parts: [{ text: systemPrompt }] },
            generationConfig: {
                responseMimeType: 'application/json',
                maxOutputTokens: 8192,
                responseSchema: {
                    type: 'OBJECT',
                    properties: {
                        quizTitle: { type: 'STRING', description: 'A short, descriptive title for the quiz based on the topic' },
                        questions: {
                            type: 'ARRAY',
                            items: {
                                type: 'OBJECT',
                                properties: {
                                    type: { type: 'STRING', enum: ['mcq', 'tf'] },
                                    question: { type: 'STRING' },
                                    options: {
                                        type: 'ARRAY',
                                        items: { type: 'STRING' }
                                    },
                                    correctIndex: { type: 'INTEGER' },
                                    explanation: { type: 'STRING' }
                                },
                                required: ['type', 'question', 'options', 'correctIndex', 'explanation']
                            }
                        }
                    },
                    required: ['quizTitle', 'questions']
                }
            }
        };

        const data = await fetchWithBackoff(apiUrl, payload);
        loadingBar.style.width = '100%';

        const textResponse = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!textResponse) throw new Error('لم يتم استلام استجابة صالحة من الذكاء الاصطناعي.');

        const cleanJsonStr = textResponse.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
        const parsedQuiz = JSON.parse(cleanJsonStr);

        if (!parsedQuiz.questions || !Array.isArray(parsedQuiz.questions) || parsedQuiz.questions.length === 0) {
            throw new Error('لم يتم توليد أي أسئلة.');
        }

        const validQuestions = parsedQuiz.questions.filter(q =>
            q && q.question && Array.isArray(q.options) && q.options.length >= 2 &&
            typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex < q.options.length
        );

        if (validQuestions.length === 0) {
            throw new Error('حدث خلل في تنسيق الأسئلة المولدة. يرجى المحاولة مرة أخرى.');
        }

        state.questions = validQuestions;
        state.userAnswers = {};
        state.isSubmitted = false;

        document.getElementById('quiz-title-display').textContent = parsedQuiz.quizTitle || 'اختبار المراجعة';
        renderQuiz();

        setTimeout(() => {
            document.getElementById('loading-section').classList.add('hidden');
            document.getElementById('quiz-section').classList.remove('hidden');
            document.getElementById('nav-reset-btn').classList.remove('hidden');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 400);

    } catch (error) {
        console.error('Quiz Generation Error:', error);
        document.getElementById('loading-section').classList.add('hidden');
        document.getElementById('setup-section').classList.remove('hidden');
        showToast(error.message || 'حدث خطأ أثناء توليد الأسئلة. يرجى المحاولة مرة أخرى.', 'error');
    } finally {
        state.isGenerating = false;
        if (generateBtn) generateBtn.disabled = false;
    }
}

// الاتصال بالـ API مع إعادة المحاولة التلقائية (Exponential Backoff)
async function fetchWithBackoff(url, payload, retries = 4, delay = 1000) {
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                let errDetail = `خطأ في الخادم (${response.status})`;
                try {
                    const errJson = await response.json();
                    if (errJson?.error?.message) errDetail = errJson.error.message;
                } catch (_) {}
                throw new Error(errDetail);
            }
            return await response.json();
        } catch (err) {
            if (attempt === retries) throw err;
            await new Promise(res => setTimeout(res, delay * Math.pow(2, attempt)));
        }
    }
}

// عرض بطاقات الأسئلة في الواجهة
function renderQuiz() {
    const container = document.getElementById('questions-container');
    container.innerHTML = '';

    document.getElementById('results-banner').classList.add('hidden');
    document.getElementById('submit-quiz-container').classList.remove('hidden');
    updateProgress();

    const arabicLetters = ['أ', 'ب', 'ج', 'د'];

    state.questions.forEach((q, qIndex) => {
        const isTF = q.type === 'tf';
        const badgeText = isTF ? 'صح أو خطأ' : 'اختيار من متعدد';
        const badgeColor = isTF ? 'bg-purple-100 text-purple-700' : 'bg-indigo-100 text-indigo-700';

        const card = document.createElement('div');
        card.id = `question-card-${qIndex}`;
        card.className = 'glass-card rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 transition-all duration-300';

        let optionsHtml = '';
        q.options.forEach((opt, optIndex) => {
            const letter = isTF ? (optIndex === 0 ? '✓' : '✕') : arabicLetters[optIndex] || (optIndex + 1);
            optionsHtml += `
                <button type="button"
                    id="opt-btn-${qIndex}-${optIndex}"
                    onclick="selectAnswer(${qIndex}, ${optIndex})"
                    class="option-btn-${qIndex} w-full text-right p-3.5 sm:p-4 rounded-xl border-2 border-slate-200 bg-white hover:border-primary-300 hover:bg-slate-50 transition-all duration-150 flex items-center gap-3.5 group cursor-pointer">
                    <span id="opt-badge-${qIndex}-${optIndex}" class="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 group-hover:bg-primary-100 group-hover:text-primary-700 font-bold text-sm flex items-center justify-center shrink-0 transition">
                        ${letter}
                    </span>
                    <span class="font-semibold text-sm sm:text-base text-slate-700 flex-grow auto-dir">${escapeHtml(opt)}</span>
                    <span id="opt-icon-${qIndex}-${optIndex}" class="hidden text-xl shrink-0"></span>
                </button>
            `;
        });

        card.innerHTML = `
            <div class="flex items-center justify-between gap-2 mb-3">
                <span class="text-xs font-extrabold text-slate-400">السؤال ${qIndex + 1} من ${state.questions.length}</span>
                <span class="px-2.5 py-1 rounded-lg text-xs font-bold ${badgeColor}">${badgeText}</span>
            </div>
            <h4 class="font-bold text-base sm:text-lg text-slate-800 mb-4 leading-relaxed auto-dir">${escapeHtml(q.question)}</h4>
            <div class="grid grid-cols-1 ${isTF ? 'sm:grid-cols-2' : ''} gap-3">
                ${optionsHtml}
            </div>
            <div id="explanation-box-${qIndex}" class="hidden mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1">
                <div class="flex items-center gap-1.5 font-bold text-primary-700">
                    <i class="ph-fill ph-lightbulb text-lg text-amber-500"></i>
                    <span>التوضيح والشرح:</span>
                </div>
                <p class="text-slate-600 leading-relaxed auto-dir">${escapeHtml(q.explanation)}</p>
            </div>
        `;

        container.appendChild(card);
    });
}

// اختيار إجابة لسؤال معين
function selectAnswer(qIndex, optIndex) {
    if (state.isSubmitted) return;

    state.userAnswers[qIndex] = optIndex;

    const allButtons = document.querySelectorAll(`.option-btn-${qIndex}`);
    allButtons.forEach((btn, idx) => {
        const badge = document.getElementById(`opt-badge-${qIndex}-${idx}`);
        if (idx === optIndex) {
            btn.className = `option-btn-${qIndex} w-full text-right p-3.5 sm:p-4 rounded-xl border-2 border-primary-600 bg-primary-50/70 transition-all duration-150 flex items-center gap-3.5 cursor-pointer shadow-sm`;
            badge.className = `w-8 h-8 rounded-lg bg-primary-600 text-white font-bold text-sm flex items-center justify-center shrink-0 transition`;
        } else {
            btn.className = `option-btn-${qIndex} w-full text-right p-3.5 sm:p-4 rounded-xl border-2 border-slate-200 bg-white hover:border-primary-300 hover:bg-slate-50 transition-all duration-150 flex items-center gap-3.5 group cursor-pointer`;
            badge.className = `w-8 h-8 rounded-lg bg-slate-100 text-slate-600 font-bold text-sm flex items-center justify-center shrink-0 transition`;
        }
    });

    updateProgress();
}

// تحديث شريط التقدم وعداد الأسئلة المجابة
function updateProgress() {
    const total = state.questions.length;
    const answered = Object.keys(state.userAnswers).length;
    const percent = total > 0 ? Math.round((answered / total) * 100) : 0;

    document.getElementById('answered-counter').textContent = `${answered} / ${total} مجاب`;
    document.getElementById('quiz-progress-bar').style.width = `${percent}%`;
}

// تسليم الاختبار وتصحيح الإجابات
function submitQuiz() {
    const total = state.questions.length;
    const answered = Object.keys(state.userAnswers).length;

    if (answered < total) {
        const remaining = total - answered;
        showToast(`تبقى لديك ${remaining} سؤال بدون إجابة! أجب عليها جميعاً أولاً.`, 'warning');
        for (let i = 0; i < total; i++) {
            if (state.userAnswers[i] === undefined) {
                document.getElementById(`question-card-${i}`).scrollIntoView({ behavior: 'smooth', block: 'center' });
                break;
            }
        }
        return;
    }

    state.isSubmitted = true;
    let score = 0;

    state.questions.forEach((q, qIndex) => {
        const userChoice = state.userAnswers[qIndex];
        const correctChoice = q.correctIndex;
        const isCorrect = userChoice === correctChoice;
        if (isCorrect) score++;

        const card = document.getElementById(`question-card-${qIndex}`);
        card.classList.remove('border-slate-200/80');
        card.classList.add(isCorrect ? 'border-emerald-300' : 'border-red-300');

        q.options.forEach((_, optIndex) => {
            const btn = document.getElementById(`opt-btn-${qIndex}-${optIndex}`);
            const badge = document.getElementById(`opt-badge-${qIndex}-${optIndex}`);
            const icon = document.getElementById(`opt-icon-${qIndex}-${optIndex}`);

            btn.classList.remove('cursor-pointer', 'hover:border-primary-300', 'hover:bg-slate-50');
            btn.classList.add('cursor-default');

            if (optIndex === correctChoice) {
                btn.className = `option-btn-${qIndex} w-full text-right p-3.5 sm:p-4 rounded-xl border-2 border-emerald-500 bg-emerald-50 flex items-center gap-3.5`;
                badge.className = `w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold text-sm flex items-center justify-center shrink-0`;
                icon.innerHTML = '<i class="ph-fill ph-check-circle text-emerald-600"></i>';
                icon.classList.remove('hidden');
            } else if (optIndex === userChoice && !isCorrect) {
                btn.className = `option-btn-${qIndex} w-full text-right p-3.5 sm:p-4 rounded-xl border-2 border-red-400 bg-red-50 flex items-center gap-3.5`;
                badge.className = `w-8 h-8 rounded-lg bg-red-500 text-white font-bold text-sm flex items-center justify-center shrink-0`;
                icon.innerHTML = '<i class="ph-fill ph-x-circle text-red-500"></i>';
                icon.classList.remove('hidden');
            } else {
                btn.className = `option-btn-${qIndex} w-full text-right p-3.5 sm:p-4 rounded-xl border border-slate-200 bg-white/60 opacity-70 flex items-center gap-3.5`;
            }
        });

        const expBox = document.getElementById(`explanation-box-${qIndex}`);
        expBox.classList.remove('hidden');
        if (!isCorrect) {
            expBox.classList.remove('bg-slate-50', 'border-slate-200');
            expBox.classList.add('bg-amber-50/70', 'border-amber-200');
        }
    });

    const wrongCount = total - score;
    const percentage = Math.round((score / total) * 100);
    document.getElementById('score-percentage').textContent = `${percentage}%`;
    document.getElementById('score-fraction').textContent = `${score} من ${total}`;
    document.getElementById('correct-count-pill').innerHTML = `<i class="ph-fill ph-check-circle"></i> ${score} صحيحة`;
    document.getElementById('wrong-count-pill').innerHTML = `<i class="ph-fill ph-x-circle"></i> ${wrongCount} خاطئة`;

    const badgeEl = document.getElementById('result-badge');
    const titleEl = document.getElementById('result-title');
    const msgEl = document.getElementById('result-message');

    if (percentage >= 85) {
        badgeEl.className = 'inline-block px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700';
        badgeEl.textContent = '🌟 امتياز وتفوق';
        titleEl.textContent = 'مذهل! أنت مستعد تماماً للامتحان';
        msgEl.textContent = 'استيعابك لمحتوى المحاضرة رائع جداً. استمر على هذا المستوى المميز!';
    } else if (percentage >= 60) {
        badgeEl.className = 'inline-block px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-700';
        badgeEl.textContent = '👍 جيد جداً';
        titleEl.textContent = 'أداء جيد! اقتربت من الإتقان الكامل';
        msgEl.textContent = 'راجع الشرح الموضح تحت الأسئلة التي أخطأت فيها لتثبيت المعلومة قبل الامتحان.';
    } else {
        badgeEl.className = 'inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-700';
        badgeEl.textContent = '💪 فرصة للمراجعة';
        titleEl.textContent = 'لا بأس! الممارسة تصنع التفوق';
        msgEl.textContent = 'اقرأ التوضيحات لكل سؤال بعناية، ثم أعد المحاولة مرة أخرى لترى تحسن مستواك فوراً.';
    }

    document.getElementById('results-banner').classList.remove('hidden');
    document.getElementById('submit-quiz-container').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast(`تم تصحيح الاختبار! نتيجتك: ${score} من ${total}`, 'success');
}

// إعادة نفس الاختبار
function retakeSameQuiz() {
    state.userAnswers = {};
    state.isSubmitted = false;
    renderQuiz();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    showToast('تمت إعادة ضبط الاختبار. حظاً موفقاً!', 'info');
}

// العودة للشاشة الرئيسية
function resetToHome() {
    document.getElementById('quiz-section').classList.add('hidden');
    document.getElementById('loading-section').classList.add('hidden');
    document.getElementById('setup-section').classList.remove('hidden');
    document.getElementById('nav-reset-btn').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

// حماية النصوص من حقن HTML
function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}