export default async function handler(req, res) {
    // السماح بطلبات POST فقط
    if (req.method !== 'POST') {
        return res.status(405).json({ error: { message: 'Method Not Allowed' } });
    }

    // جلب المفتاح السري من إعدادات Vercel Environment Variables
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        return res.status(500).json({ 
            error: { message: 'مفتاح GEMINI_API_KEY غير مُضاف في إعدادات البيئة على Vercel.' } 
        });
    }

    try {
        const googleApiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;
        
        const response = await fetch(googleApiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(req.body)
        });

        const data = await response.json();
        return res.status(response.status).json(data);
    } catch (error) {
        return res.status(500).json({ 
            error: { message: 'حدث خطأ أثناء الاتصال بخوادم الذكاء الاصطناعي.' } 
        });
    }
}