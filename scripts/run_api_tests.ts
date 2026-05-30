// scripts/run_api_tests.ts
import fetch from 'node-fetch';

const base = 'http://localhost:5001';
const endpoints = [
  '/properties-hyderabad',
  '/seo/metadata?url=http://localhost:5001',
  '/sitemap.xml',
  '/api/health',
  '/api/zoho-token/status',
  '/api/zoho/token-status',
  '/api/calendar/availability',
  '/api/wizard-properties',
  '/api/payment/status/12345',
];

async function test() {
  for (const ep of endpoints) {
    try {
      const res = await fetch(base + ep);
      const text = await res.text();
      console.log(`${ep} => ${res.status}`);
      if (res.ok) {
        console.log('   length', text.length);
      } else {
        console.error('   error body', text.slice(0,200));
      }
    } catch (e) {
      console.error(`${ep} fetch error:`, e);
    }
  }
}

test();
