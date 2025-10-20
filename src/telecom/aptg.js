import { launch } from '@cloudflare/playwright';
import { recognizeCaptchaWithGemini } from '../utils/captcha';

/**
 * 處理亞太電信繳費請求
 */
export async function handleAptgPayment(request, env) {
  try {
    const { idNumber, phoneNumber, bankCode, accountNumber, geminiToken } = await request.json();

    // 驗證必要參數
    if (!idNumber || !phoneNumber) {
      return new Response(JSON.stringify({
        error: '缺少必要參數：idNumber 和 phoneNumber'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    if (!geminiToken) {
      return new Response(JSON.stringify({
        error: '缺少必要參數：geminiToken'
      }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // TODO: 銀行資訊將在未來版本中變為必要參數
    if (!bankCode || !accountNumber) {
      console.warn('[APTG] 缺少銀行資訊，流程將無法完成');
      // 暫時允許繼續，但會在後續步驟失敗
    }

    // 啟動瀏覽器會話
    const browser = await launch(env.MYBROWSER);

    // 執行自動化流程
    const result = await automateAptgPayment(
      browser, 
      geminiToken, 
      idNumber, 
      phoneNumber,
      bankCode,
      accountNumber
    );

    return new Response(JSON.stringify(result), {
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('APTG payment error:', error);
    return new Response(JSON.stringify({
      error: error.message,
      stack: error.stack
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * 亞太電信自動繳費流程
 */
async function automateAptgPayment(browser, geminiToken, idNumber, phoneNumber) {
  const page = await browser.newPage();

  try {
    console.log('[APTG] Starting payment automation');

    // 1. 造訪繳費頁面
    await page.goto('https://www.aptg.com.tw/Payment/#/quickPay/quickPayIndex', {
      waitUntil: 'domcontentloaded',
      timeout: 30000
    });
    await page.waitForSelector('div.btn_info', { timeout: 10000 });
    console.log('[APTG] Page loaded');

    // 2. 點擊「銀行帳戶繳款」
    const paymentButton = page.locator('div.btn_info')
      .filter({ hasText: '銀行帳戶繳款' })
      .locator('span')
      .filter({ hasText: '立即繳款' });
    await paymentButton.waitFor({ timeout: 5000 });
    await paymentButton.click();
    await page.waitForTimeout(1500);
    console.log('[APTG] Clicked bank payment button');

    // 3. 填寫身分證
    await page.locator('input#idNumber').fill(idNumber);
    console.log('[APTG] Filled ID number');

    // 4. 填寫門號
    await page.locator('input#mdn').fill(phoneNumber);
    console.log('[APTG] Filled phone number');

    // 5. 讀取驗證碼圖片
    const captchaImage = await page.locator('div.gcode img.code').getAttribute('src');
    console.log('[APTG] Captcha image retrieved, length:', captchaImage?.length);

    // 6. 使用 Gemini 辨識驗證碼
    const captchaText = await recognizeCaptchaWithGemini(geminiToken, captchaImage);
    console.log('[APTG] Captcha recognized:', captchaText);

    if (captchaText === 'FAILED') {
      await browser.close();
      return {
        success: false,
        error: '驗證碼辨識失敗',
        captchaRecognized: captchaText
      };
    }

    // 7. 填寫驗證碼
    await page.locator('input[name="title"][maxlength="6"]').fill(captchaText);
    console.log('[APTG] Filled captcha');

    // 8. 點擊銀行帳戶繳款按鈕
    const submitButton = page.locator('button.btn-apply').filter({ hasText: '銀行帳戶繳款' });
    await submitButton.waitFor({ timeout: 5000 });
    await submitButton.click();
    console.log('[APTG] Clicked submit button');

    // 9. 等待錯誤訊息或同意按鈕出現
    try {
      await Promise.race([
        page.locator('td.align-center p.txt-red').waitFor({ timeout: 5000 }),
        page.locator('a.btn-apply').filter({ hasText: '同意' }).waitFor({ timeout: 5000 })
      ]);
    } catch (e) {
      console.log('[APTG] Neither error message nor agree button appeared');
    }

    // 10. 檢查是否出現錯誤訊息
    const errorContainer = page.locator('td.align-center').filter({
      has: page.locator('p.txt-red')
    });
    const hasError = await errorContainer.isVisible().catch(() => false);

    if (hasError) {
      const errorTitle = await errorContainer.locator('p.txt-red').textContent().catch(() => '');
      const errorDetail = await errorContainer.locator('p:not(.txt-red)').textContent().catch(() => '');
      const fullError = `${errorTitle} ${errorDetail}`.trim();

      console.log('[APTG] Payment failed:', fullError);
      await browser.close();

      return {
        success: false,
        error: fullError || '繳款失敗',
        captchaRecognized: captchaText
      };
    }

    // 11. 點擊同意按鈕
    const agreeButton = page.locator('a.btn-apply').filter({ hasText: '同意' });
    const agreeButtonVisible = await agreeButton.isVisible().catch(() => false);

    if (!agreeButtonVisible) {
      console.log('[APTG] Agree button not found');
      await browser.close();
      return {
        success: false,
        error: 'Agree button not found - 可能已在錯誤頁面或流程異常',
        captchaRecognized: captchaText
      };
    }

    await agreeButton.click();
    console.log('[APTG] Clicked agree button');

    // 12. 等待成功頁面標題出現
    try {
      await page.locator('h1').filter({ hasText: '資費帳單快速繳款' }).waitFor({ timeout: 10000 });
      console.log('[APTG] Success page detected');
      await browser.close();

      return {
        success: true,
        message: '亞太電信繳費流程已完成',
        captchaRecognized: captchaText,
        telecom: 'aptg'
      };
    } catch (e) {
      console.log('[APTG] Success page not found within timeout');
      await browser.close();

      return {
        success: false,
        error: 'Success page not found - 流程可能未完成',
        captchaRecognized: captchaText
      };
    }

  } catch (error) {
    console.error('[APTG] Automation error:', error);
    await browser.close();
    throw error;
  }
}
