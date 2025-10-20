import { handleAptgPayment } from './telecom/aptg';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 只處理 POST 請求
    if (request.method !== 'POST') {
      return new Response(JSON.stringify({
        error: 'Method not allowed. Use POST request.'
      }), {
        status: 405,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    try {
      // 路由處理 - 根據路徑區分電信公司
      switch (url.pathname) {
        case '/aptg':
          return await handleAptgPayment(request, env);
        
        // 未來可以加入其他電信
        // case '/chunghwa':
        //   return await handleChunghwaPayment(request, env);
        // case '/taiwanmobile':
        //   return await handleTaiwanMobilePayment(request, env);
        // case '/fetnet':
        //   return await handleFetnetPayment(request, env);
        
        case '/':
          return new Response(JSON.stringify({
            message: 'Auto Pay Telecom API',
            version: '1.0.0',
            availableEndpoints: [
              '/aptg - 亞太電信繳費'
              // 未來會加入更多電信
            ]
          }), {
            headers: { 'Content-Type': 'application/json' }
          });
        
        default:
          return new Response(JSON.stringify({
            error: 'Unknown endpoint',
            availableEndpoints: ['/aptg']
          }), {
            status: 404,
            headers: { 'Content-Type': 'application/json' }
          });
      }
    } catch (error) {
      console.error('Request error:', error);
      return new Response(JSON.stringify({
        error: error.message,
        stack: error.stack
      }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
};
