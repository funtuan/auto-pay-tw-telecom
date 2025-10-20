/**
 * 使用 Gemini 2.5 Flash 辨識驗證碼
 * @param {string} geminiToken - Gemini API Token
 * @param {string} base64Image - Base64 編碼的圖片（可包含 data URL 前綴）
 * @returns {Promise<string>} 辨識出的驗證碼（6位數字）或 'FAILED'
 */
export async function recognizeCaptchaWithGemini(geminiToken, base64Image) {
  try {
    // 移除 data URL 前綴並提取 MIME type 和 base64 資料
    let base64Data = base64Image;
    let mimeType = 'image/jpeg';

    if (base64Image.startsWith('data:image')) {
      const match = base64Image.match(/^data:(image\/[^;]+);base64,(.+)$/);
      if (match) {
        mimeType = match[1];
        base64Data = match[2];
      }
    }

    // 使用 Gemini 2.5 Flash API with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 秒超時

    try {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${geminiToken}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            contents: [{
              parts: [
                {
                  inline_data: {
                    mime_type: mimeType,
                    data: base64Data
                  }
                },
                {
                  text: 'Read the 6-digit number in this image. Output format: 6 digits only, no other text.'
                }
              ]
            }],
            generationConfig: {
              temperature: 0,
              maxOutputTokens: 1000,
              topP: 1,
              topK: 1
            }
          }),
          signal: controller.signal
        }
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[Captcha] Gemini API error:', errorText);
        throw new Error(`Gemini API failed: ${response.status} ${errorText}`);
      }

      const result = await response.json();
      console.log('[Captcha] Gemini raw response:', JSON.stringify(result));

      // 檢查是否有錯誤
      if (result.candidates?.[0]?.finishReason === 'MAX_TOKENS') {
        console.warn('[Captcha] Response was truncated due to MAX_TOKENS');
      }

      // 提取文字內容 - 嘗試多種可能的位置
      const candidate = result.candidates?.[0];
      let text = '';

      if (candidate?.content?.parts) {
        // 嘗試找到包含文字的 part
        for (const part of candidate.content.parts) {
          if (part.text) {
            text = part.text;
            break;
          }
        }
      }

      // 如果沒有找到文字，檢查是否有其他格式
      if (!text && candidate?.text) {
        text = candidate.text;
      }

      const cleaned = text.trim().replace(/[^0-9]/g, '').substring(0, 6);

      console.log('[Captcha] Extracted text:', text);
      console.log('[Captcha] Cleaned captcha text:', cleaned);

      if (!cleaned || cleaned.length < 6) {
        console.error('[Captcha] Failed to extract valid 6-digit captcha');
        return 'FAILED';
      }

      return cleaned;

    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        console.error('[Captcha] Gemini API timeout');
        throw new Error('Gemini API request timed out');
      }
      throw fetchError;
    }

  } catch (error) {
    console.error('[Captcha] Recognition error:', error);
    return 'FAILED';
  }
}
