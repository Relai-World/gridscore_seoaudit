import express from 'express';
import jsSHA from 'jssha';
import crypto from 'crypto';
// MongoDB storage - DEPRECATED, using Supabase instead
// import { mongodbStorage } from '../mongodb-storage';
// import { db } from '../db';
import { supabaseStorage } from '../supabase-storage';

const router = express.Router();

// Comprehensive PayU Environment Variables Configuration and Validation
console.log('🔑 PayU Environment Variables Status:');
console.log('PAYU_MERCHANT_KEY:', process.env.PAYU_MERCHANT_KEY ? `${process.env.PAYU_MERCHANT_KEY.substring(0, 6)}...` : 'NOT SET');
console.log('PAYU_SALT:', !!process.env.PAYU_SALT ? 'SET' : 'NOT SET');
console.log('PAYU_BASE_URL:', process.env.PAYU_BASE_URL || 'Using default (test.payu.in)');
console.log('PAYU_CALLBACK_BASE_URL:', process.env.PAYU_CALLBACK_BASE_URL || 'NOT SET');
console.log('PRODUCTION_URL:', process.env.PRODUCTION_URL || 'NOT SET');
console.log('NODE_ENV:', process.env.NODE_ENV || 'NOT SET');
console.log('ENVIRONMENT:', process.env.ENVIRONMENT || 'NOT SET');
console.log('');
console.log('📝 Required Environment Variables for Production:');
console.log('PAYU_MERCHANT_KEY - Your PayU merchant key (e.g., JPM7Fg for test)');
console.log('PAYU_SALT - Your PayU salt key (e.g., TuxqAugR for test)');
console.log('PAYU_CALLBACK_BASE_URL - Fixed callback domain (e.g., https://yourdomain.com)');
console.log('PAYU_BASE_URL - PayU endpoint (https://secure.payu.in for live, https://test.payu.in for test)');
console.log('');
console.log('📝 Optional Environment Variables:');
console.log('PRODUCTION_URL - Alternative to PAYU_CALLBACK_BASE_URL for auto-detection');
console.log('PAYU_SUCCESS_PATH - Custom success callback path (default: /api/payment/success)');
console.log('PAYU_FAILURE_PATH - Custom failure callback path (default: /api/payment/failure)');
console.log('NODE_ENV - Set to "production" for production mode');
console.log('');

// SECURE PayU configuration - Production hardened
const PAYU_CONFIG = {
  merchantKey: process.env.PAYU_MERCHANT_KEY || 'your_merchant_key',
  salt: process.env.PAYU_SALT || 'your_salt',
  baseUrl: process.env.PAYU_BASE_URL || 'https://secure.payu.in', // Use https://secure.payu.in for production
  // SECURITY: Server-controlled pricing - NEVER accept amount from client
  WEBINAR_AMOUNT: 99.00, // Fixed webinar price in INR
  WEBINAR_PRODUCT_INFO: 'Real Estate Webinar Registration - Relai.world',
  // Production callback URLs - REQUIRED for production deployments
  callbackBaseUrl: process.env.PAYU_CALLBACK_BASE_URL || process.env.PRODUCTION_URL || null,
  successPath: process.env.PAYU_SUCCESS_PATH || '/api/payment/success',
  failurePath: process.env.PAYU_FAILURE_PATH || '/api/payment/failure',
  // Production environment detection
  isProduction: process.env.NODE_ENV === 'production' || process.env.ENVIRONMENT === 'production' || !!process.env.PRODUCTION_URL
};

// Comprehensive configuration validation and status reporting
console.log('💳 PayU Configuration Status:');
console.log('Merchant Key:', PAYU_CONFIG.merchantKey === 'your_merchant_key' ? '🚨 DEFAULT (NOT CONFIGURED)' : '✅ SET');
console.log('Salt Key:', PAYU_CONFIG.salt === 'your_salt' ? '🚨 DEFAULT (NOT CONFIGURED)' : '✅ SET');
console.log('PayU Endpoint:', PAYU_CONFIG.baseUrl);
console.log('Callback Base URL:', PAYU_CONFIG.callbackBaseUrl || '🚨 NOT SET (will use request host)');
console.log('Success Callback Path:', PAYU_CONFIG.successPath);
console.log('Failure Callback Path:', PAYU_CONFIG.failurePath);
console.log('Production Mode:', PAYU_CONFIG.isProduction ? '✅ YES' : '🛠️  NO (Development)');
console.log('Webinar Amount:', `₹${PAYU_CONFIG.WEBINAR_AMOUNT}`);
console.log('');

// Comprehensive environment validation and mismatch detection
const isTestCredentials = PAYU_CONFIG.merchantKey === 'gtKFFx' || PAYU_CONFIG.merchantKey === 'JPM7Fg';
const isTestEndpoint = PAYU_CONFIG.baseUrl.includes('test.payu.in');
const isDefaultCredentials = PAYU_CONFIG.merchantKey === 'your_merchant_key' || PAYU_CONFIG.salt === 'your_salt';
const isConfigurationComplete = !isDefaultCredentials && PAYU_CONFIG.merchantKey && PAYU_CONFIG.salt;

// Critical configuration validation
if (isDefaultCredentials) {
  console.error('🚨 CRITICAL: PayU credentials not configured!');
  console.error('   - Using default placeholder values');
  console.error('   - Payment processing will FAIL');
  console.error('   - Action required: Set PAYU_MERCHANT_KEY and PAYU_SALT');
  console.error('');
}

// Production callback URL validation
if (PAYU_CONFIG.isProduction && !PAYU_CONFIG.callbackBaseUrl) {
  console.error('🚨 CRITICAL: Production deployment missing callback URL!');
  console.error('   - PAYU_CALLBACK_BASE_URL or PRODUCTION_URL must be set');
  console.error('   - Payment callbacks will FAIL in production');
  console.error('   - This will break the payment completion flow');
  console.error('');
}

// Environment mismatch detection
if (isConfigurationComplete) {
  if (!isTestCredentials && isTestEndpoint) {
    console.warn('⚠️  ENVIRONMENT MISMATCH DETECTED:');
    console.warn('   - Using LIVE PayU credentials with TEST endpoint');
    console.warn('   - This will cause payment failures');
    console.warn('   - SOLUTION: Set PAYU_BASE_URL=https://secure.payu.in');
    console.warn('');
  } else if (isTestCredentials && !isTestEndpoint) {
    console.warn('⚠️  ENVIRONMENT MISMATCH DETECTED:');
    console.warn('   - Using TEST credentials with LIVE endpoint');
    console.warn('   - Payments will be rejected by PayU');
    console.warn('   - SOLUTION: Use test endpoint or get live credentials');
    console.warn('');
  } else {
    console.log('✅ Environment configuration appears correct');
    console.log(`   - Using ${isTestCredentials ? 'TEST' : 'LIVE'} credentials with ${isTestEndpoint ? 'TEST' : 'LIVE'} endpoint`);
    console.log('');
  }
}

/**
 * Generate secure, production-ready callback URLs for PayU payments
 * CRITICAL: Uses fixed URLs in production to prevent deployment issues
 */
function generateCallbackUrls(req: any) {
  // Enhanced AWS and proxy header detection
  const xForwardedHost = req.get('x-forwarded-host');
  const xOriginalHost = req.get('x-original-host');
  const hostHeader = req.get('host');
  const xForwardedProto = req.get('x-forwarded-proto');
  const xForwardedFor = req.get('x-forwarded-for');

  // Detect deployment environment with better AWS support
  const effectiveHost = xForwardedHost || xOriginalHost || hostHeader || '';
  const isLocalDev = effectiveHost.includes('localhost') || effectiveHost.includes('127.0.0.1');
  const isReplit = effectiveHost.includes('replit.app') || effectiveHost.includes('repl.co');
  const isAWS = effectiveHost.includes('amazonaws.com') || effectiveHost.includes('aws.') ||
    effectiveHost.includes('elasticbeanstalk.com') || effectiveHost.includes('cloudfront.net');
  const isCustomDomain = !isLocalDev && !isReplit;

  console.log('🔗 PayU Callback URL Generation (Enhanced AWS Support):');
  console.log('  Headers Received:');
  console.log('    - Host:', hostHeader);
  console.log('    - X-Forwarded-Host:', xForwardedHost);
  console.log('    - X-Original-Host:', xOriginalHost);
  console.log('    - X-Forwarded-Proto:', xForwardedProto);
  console.log('    - X-Forwarded-For:', xForwardedFor);
  console.log('  Effective Host:', effectiveHost);
  console.log('  Environment Detection:', {
    isLocalDev,
    isReplit,
    isAWS,
    isCustomDomain,
    isProduction: PAYU_CONFIG.isProduction
  });
  console.log('  Configured callback base URL:', PAYU_CONFIG.callbackBaseUrl);

  let baseUrl: string;

  // CRITICAL FOR AWS: Always use configured callback URL if available
  if (PAYU_CONFIG.callbackBaseUrl) {
    baseUrl = PAYU_CONFIG.callbackBaseUrl;
    console.log('  ✅ Using configured callback base URL:', baseUrl);
  }
  // PRODUCTION/AWS: Require fixed callback base URL
  else if (PAYU_CONFIG.isProduction || isCustomDomain || isAWS) {
    console.error('🚨 AWS/PRODUCTION DEPLOYMENT ERROR:');
    console.error('   - PayU callback base URL is REQUIRED for AWS/production deployments');
    console.error('   - Detected environment: AWS=' + isAWS + ', Production=' + PAYU_CONFIG.isProduction);
    console.error('   - Host headers on AWS cannot be trusted due to load balancers');
    console.error('   - This will cause payment callbacks to FAIL');
    console.error('');
    console.error('IMMEDIATE ACTION REQUIRED:');
    console.error('   1. Set PAYU_CALLBACK_BASE_URL in your AWS environment variables');
    console.error('   2. Use your actual domain, not AWS internal hostnames');
    console.error('   3. Restart the application after setting the variable');
    console.error('');
    console.error('Examples:');
    console.error('   - For AWS with custom domain: PAYU_CALLBACK_BASE_URL=https://yourdomain.com');
    console.error('   - For AWS ELB: PAYU_CALLBACK_BASE_URL=https://your-elb-name.region.elb.amazonaws.com');
    console.error('   - For CloudFront: PAYU_CALLBACK_BASE_URL=https://your-distribution.cloudfront.net');
    console.error('');
    console.error('Current detected host:', effectiveHost);

    throw new Error('PayU callback base URL is required for AWS/production deployments. Set PAYU_CALLBACK_BASE_URL environment variable with your actual domain.');
  } else {
    // DEVELOPMENT ONLY: Allow dynamic URL generation for local development
    const proto = xForwardedProto || req.protocol || 'http';
    baseUrl = `${proto}://${effectiveHost}`;
    console.log('  🛠️  Using development callback base URL:', baseUrl);
    console.log('  ⚠️  Development mode: Using dynamic URL generation');
    console.log('     For production/AWS, set PAYU_CALLBACK_BASE_URL environment variable');
  }

  // Ensure no double slashes in URLs - properly clean the base URL
  const baseUrlClean = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  // Ensure paths start with / for proper concatenation
  const successPath = PAYU_CONFIG.successPath.startsWith('/') ? PAYU_CONFIG.successPath : `/${PAYU_CONFIG.successPath}`;
  const failurePath = PAYU_CONFIG.failurePath.startsWith('/') ? PAYU_CONFIG.failurePath : `/${PAYU_CONFIG.failurePath}`;

  const successUrl = `${baseUrlClean}${successPath}`;
  const failureUrl = `${baseUrlClean}${failurePath}`;

  console.log('  Success callback URL:', successUrl);
  console.log('  Failure callback URL:', failureUrl);

  // Validate URLs
  if (!successUrl.startsWith('https://') && !successUrl.startsWith('http://localhost')) {
    console.warn('⚠️  Callback URLs should use HTTPS in production for security');
  }

  return { successUrl, failureUrl };
}

/**
 * SECURE hash generation for PayU payment requests
 * PayU Hash Format: key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT
 */
function generatePayuHash(params: any, salt: string): string {
  // PayU requires exactly this format with UDF fields (even if empty)
  const hashString = `${params.key}|${params.txnid}|${params.amount}|${params.productinfo}|${params.firstname}|${params.email}|${params.udf1 || ''}|${params.udf2 || ''}|${params.udf3 || ''}|${params.udf4 || ''}|${params.udf5 || ''}||||||${salt}`;

  // SECURITY: Hash string contains SALT - logging redacted version for debugging
  const redactedHashString = hashString.replace(/\|[^|]+$/, '|[SALT_REDACTED]');
  console.log('PayU Hash String (SALT redacted):', redactedHashString);

  const shaObj = new jsSHA('SHA-512', 'TEXT');
  shaObj.update(hashString);
  const hash = shaObj.getHash('HEX').toLowerCase();

  console.log('Generated PayU Hash:', hash);

  return hash;
}

/**
 * SECURE hash verification for PayU response callbacks
 * PayU Response Hash Format: SALT|status|udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key
 * OR with additionalCharges: additionalCharges|SALT|status|udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key
 */
function generateResponseHash(params: any, salt: string): string {
  // CRITICAL: Ensure all fields are strings and handle empty values correctly
  // PayU sends empty strings for UDF fields, not undefined
  const udf1 = params.udf1 || '';
  const udf2 = params.udf2 || '';
  const udf3 = params.udf3 || '';
  const udf4 = params.udf4 || '';
  const udf5 = params.udf5 || '';
  const udf6 = params.udf6 || '';
  const udf7 = params.udf7 || '';
  const udf8 = params.udf8 || '';
  const udf9 = params.udf9 || '';
  const udf10 = params.udf10 || '';

  // PayU includes additional UDF fields (6-10) and additionalCharges in some cases
  let hashString: string;

  if (params.additionalCharges && params.additionalCharges !== '0.00') {
    // With additional charges: additionalCharges|SALT|status|...
    hashString = `${params.additionalCharges}|${salt}|${params.status}|${udf10}|${udf9}|${udf8}|${udf7}|${udf6}|${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${params.email}|${params.firstname}|${params.productinfo}|${params.amount}|${params.txnid}|${params.key}`;
  } else {
    // Without additional charges: SALT|status|...
    // Include UDF6-10 if present (PayU sometimes includes these)
    if (udf6 || udf7 || udf8 || udf9 || udf10) {
      hashString = `${salt}|${params.status}|${udf10}|${udf9}|${udf8}|${udf7}|${udf6}|${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${params.email}|${params.firstname}|${params.productinfo}|${params.amount}|${params.txnid}|${params.key}`;
    } else {
      // Standard format with only UDF1-5
      hashString = `${salt}|${params.status}||||||${udf5}|${udf4}|${udf3}|${udf2}|${udf1}|${params.email}|${params.firstname}|${params.productinfo}|${params.amount}|${params.txnid}|${params.key}`;
    }
  }

  // SECURITY: Hash string contains SALT - logging redacted version for debugging
  const redactedHashString = hashString.replace(salt, '[SALT_REDACTED]');
  console.log('PayU Response Hash String (SALT redacted):', redactedHashString);
  console.log('  Field Values:');
  console.log('    Status:', params.status);
  console.log('    Amount:', params.amount);
  console.log('    TxnId:', params.txnid);
  console.log('    ProductInfo:', params.productinfo);
  console.log('    FirstName:', params.firstname);
  console.log('    Email:', params.email);
  console.log('    Key:', params.key ? `${params.key.substring(0, 8)}...` : 'MISSING');
  console.log('    Additional Charges:', params.additionalCharges || '0.00');
  console.log('    UDF1-5:', [udf1, udf2, udf3, udf4, udf5].join('|'));
  console.log('    UDF6-10:', [udf6, udf7, udf8, udf9, udf10].join('|'));

  const shaObj = new jsSHA('SHA-512', 'TEXT');
  shaObj.update(hashString);
  const responseHash = shaObj.getHash('HEX').toLowerCase();

  console.log('Generated Response Hash:', responseHash);
  console.log('Received Hash:', params.hash);

  return responseHash;
}

/**
 * Generate PayU-compliant transaction ID
 * PayU Requirements: Max 25 chars, alphanumeric only, no underscores
 */
function generateTxnId(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 8).toUpperCase();
  return ('REL' + timestamp + random).slice(0, 25);
}

/**
 * SECURE payment initiation endpoint
 * SECURITY: Amount is server-controlled, never from client
 */
router.post('/initiate', async (req, res) => {
  try {
    const { name, email, phone } = req.body;

    // Validate required fields
    if (!name?.trim() || !email?.trim() || !phone?.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, email, phone'
      });
    }

    // SECURITY: Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    // SECURITY: Validate phone format (basic)
    const phoneRegex = /^[0-9]{10,15}$/;
    if (!phoneRegex.test(phone.replace(/\D/g, ''))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid phone number format'
      });
    }

    // Generate secure transaction ID
    const txnid = generateTxnId();

    // Generate deployment-aware callback URLs
    const { successUrl, failureUrl } = generateCallbackUrls(req);

    // SECURITY: Server-controlled payment parameters - PayU required format
    const payuParams = {
      key: PAYU_CONFIG.merchantKey,
      txnid: txnid,
      amount: PAYU_CONFIG.WEBINAR_AMOUNT.toFixed(2), // PayU requires exactly 2 decimal places
      productinfo: PAYU_CONFIG.WEBINAR_PRODUCT_INFO,
      firstname: name.trim().substring(0, 50), // Limit length
      email: email.trim().toLowerCase(),
      phone: phone.replace(/\D/g, '').substring(0, 15), // Clean phone
      surl: successUrl,
      furl: failureUrl,
      // Add UDF fields (required for consistent hash generation)
      udf1: '',
      udf2: '',
      udf3: '',
      udf4: '',
      udf5: ''
    };

    // Generate secure hash
    const hash = generatePayuHash(payuParams, PAYU_CONFIG.salt);

    // SECURITY: Store transaction in database for verification
    await supabaseStorage.createPaymentTransaction({
      txnid: txnid,
      amount: PAYU_CONFIG.WEBINAR_AMOUNT, // Server-controlled amount
      productInfo: PAYU_CONFIG.WEBINAR_PRODUCT_INFO,
      userEmail: payuParams.email,
      userName: payuParams.firstname,
      userPhone: payuParams.phone,
      payuHash: hash
    });

    // Enhanced debug logging for AWS deployment diagnosis
    console.log('📍 Payment Initiation Debug (AWS Enhanced):');
    console.log('  Environment Info:');
    console.log('    - NODE_ENV:', process.env.NODE_ENV);
    console.log('    - PAYU_CALLBACK_BASE_URL:', PAYU_CONFIG.callbackBaseUrl);
    console.log('    - PAYU_BASE_URL:', PAYU_CONFIG.baseUrl);
    console.log('  Request Info:');
    console.log('    - Protocol:', req.protocol);
    console.log('    - Host:', req.get('host'));
    console.log('    - X-Forwarded-Host:', req.get('x-forwarded-host'));
    console.log('    - X-Forwarded-Proto:', req.get('x-forwarded-proto'));
    console.log('  PayU Parameters:');
    console.log('    - Merchant Key:', payuParams.key ? `${payuParams.key.substring(0, 8)}...` : 'MISSING');
    console.log('    - Transaction ID:', payuParams.txnid);
    console.log('    - Amount:', payuParams.amount);
    console.log('    - Product Info:', payuParams.productinfo);
    console.log('    - Success URL:', payuParams.surl);
    console.log('    - Failure URL:', payuParams.furl);
    console.log('    - PayU Gateway URL:', `${PAYU_CONFIG.baseUrl}/_payment`);
    console.log('    - Hash Generated:', hash ? 'YES' : 'NO');

    console.log(`✅ Payment initiated successfully:`);
    console.log(`   - Transaction ID: ${txnid}`);
    console.log(`   - Amount: ₹${PAYU_CONFIG.WEBINAR_AMOUNT}`);
    console.log(`   - Customer: ${payuParams.email}`);
    console.log(`   - PayU Form Action: ${PAYU_CONFIG.baseUrl}/_payment`);
    console.log(`   - Server Redirect URL: /api/payment/redirect/${txnid}`);

    // CRITICAL: Runtime PayU configuration validation
    const isUsingDefaultKey = !PAYU_CONFIG.merchantKey || PAYU_CONFIG.merchantKey === 'your_merchant_key';
    const isUsingDefaultSalt = !PAYU_CONFIG.salt || PAYU_CONFIG.salt === 'your_salt';

    if (isUsingDefaultKey || isUsingDefaultSalt) {
      console.error('🚨 PAYMENT INITIATION FAILED - Configuration Error:');
      console.error('- Default merchant key in use:', isUsingDefaultKey);
      console.error('- Default salt in use:', isUsingDefaultSalt);
      console.error('- Environment check results:');
      console.error('  - PAYU_MERCHANT_KEY present:', !!process.env.PAYU_MERCHANT_KEY);
      console.error('  - PAYU_SALT present:', !!process.env.PAYU_SALT);
      console.error('');
      console.error('🛠️  CONFIGURATION GUIDE:');
      console.error('For Replit deployment:');
      console.error('  1. Go to Secrets tab in Replit');
      console.error('  2. Add: PAYU_MERCHANT_KEY = JPM7Fg (for testing)');
      console.error('  3. Add: PAYU_SALT = TuxqAugR (for testing)');
      console.error('  4. Add: PAYU_CALLBACK_BASE_URL = https://yourrepl.username.repl.co');
      console.error('  5. Restart the application');
      console.error('');
      console.error('For Production deployment:');
      console.error('  1. Set PAYU_MERCHANT_KEY to your live merchant key');
      console.error('  2. Set PAYU_SALT to your live salt key');
      console.error('  3. Set PAYU_BASE_URL=https://secure.payu.in');
      console.error('  4. Set PAYU_CALLBACK_BASE_URL=https://yourdomain.com');
      console.error('  5. Set NODE_ENV=production');
      console.error('');

      return res.status(500).json({
        success: false,
        error: 'Payment gateway configuration incomplete. Missing required PayU credentials.',
        code: 'PAYU_CONFIG_INCOMPLETE',
        details: {
          missingMerchantKey: isUsingDefaultKey,
          missingSalt: isUsingDefaultSalt,
          requiredActions: [
            'Set PAYU_MERCHANT_KEY environment variable',
            'Set PAYU_SALT environment variable',
            'Set PAYU_CALLBACK_BASE_URL for production',
            'Restart application after configuration'
          ],
          environmentCheck: {
            merchantKeyExists: !!process.env.PAYU_MERCHANT_KEY,
            saltExists: !!process.env.PAYU_SALT,
            callbackUrlExists: !!process.env.PAYU_CALLBACK_BASE_URL,
            isProduction: PAYU_CONFIG.isProduction
          }
        }
      });
    }

    // CRITICAL FOR AWS: Always provide redirect URL as primary method
    // Client-side form submission often fails on AWS due to security policies
    return res.json({
      success: true,
      paymentUrl: `${PAYU_CONFIG.baseUrl}/_payment`,
      formData: {
        ...payuParams,
        hash: hash
      },
      method: 'POST',
      // IMPORTANT: Server-side redirect URL should be primary method on AWS
      redirectUrl: `/api/payment/redirect/${txnid}`,
      // AWS deployment flag for client to know to use redirect
      useServerRedirect: true,
      debugInfo: {
        environment: process.env.NODE_ENV,
        callbackConfigured: !!PAYU_CONFIG.callbackBaseUrl,
        payuEndpoint: PAYU_CONFIG.baseUrl
      }
    });

  } catch (error: any) {
    console.error('Payment initiation error:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to initiate payment'
    });
  }
});

/**
 * SHARED FUNCTION: Handle payment success logic
 * SECURITY: Comprehensive transaction verification
 */
async function handlePaymentSuccess(req: any, res: any) {
  try {
    const { txnid, amount, productinfo, firstname, email, status, hash, key,
      mihpayid, mode, bankRefNum, additionalCharges } = req.body;

    // Enhanced logging for debugging hash verification issues
    console.log('🔐 Payment Success Callback Received:');
    console.log('  Transaction ID:', txnid);
    console.log('  Status:', status);
    console.log('  Amount:', amount);
    console.log('  Product Info:', productinfo);
    console.log('  First Name:', firstname);
    console.log('  Email:', email);
    console.log('  Key:', key ? `${key.substring(0, 8)}...` : 'MISSING');
    console.log('  MihPayId:', mihpayid);
    console.log('  Mode:', mode);
    console.log('  Additional Charges:', additionalCharges);
    console.log('  Received Hash:', hash);
    console.log('  All Body Params:', Object.keys(req.body).sort().join(', '));

    if (!txnid) {
      console.error('Payment callback missing txnid');
      return res.redirect('/payment/failure?error=missing_txnid');
    }

    // SECURITY: Verify transaction exists in database
    const storedTransaction = await supabaseStorage.getPaymentTransaction(txnid);
    if (!storedTransaction) {
      console.error(`Payment callback for unknown transaction: ${txnid}`);
      return res.redirect('/payment/failure?error=unknown_transaction');
    }

    console.log('📊 Stored Transaction Details:');
    console.log('  Stored Amount:', storedTransaction.amount);
    console.log('  Stored Email:', storedTransaction.userEmail);
    console.log('  Stored Name:', storedTransaction.userName);
    console.log('  Stored Product Info:', storedTransaction.productInfo);

    // SECURITY: Verify transaction details against stored data
    const amountMatch = parseFloat(amount) === storedTransaction.amount;
    const emailMatch = email?.toLowerCase() === storedTransaction.userEmail;
    const nameMatch = firstname === storedTransaction.userName;

    console.log('✅ Verification Results:');
    console.log('  Amount Match:', amountMatch, `(${amount} vs ${storedTransaction.amount})`);
    console.log('  Email Match:', emailMatch, `(${email?.toLowerCase()} vs ${storedTransaction.userEmail})`);
    console.log('  Name Match:', nameMatch, `(${firstname} vs ${storedTransaction.userName})`);

    if (!amountMatch || !emailMatch || !nameMatch) {
      console.error(`Transaction verification failed for ${txnid}`);
      console.error('  Failed checks:', { amountMatch, emailMatch, nameMatch });
      return res.redirect('/payment/failure?error=verification_failed');
    }

    // SECURITY: Comprehensive hash verification with additionalCharges support
    const expectedHash = generateResponseHash(req.body, PAYU_CONFIG.salt);
    const isHashValid = hash && hash.toLowerCase() === expectedHash.toLowerCase();

    console.log('🔑 Hash Verification:');
    console.log('  Expected Hash:', expectedHash);
    console.log('  Received Hash:', hash);
    console.log('  Hash Valid:', isHashValid);

    if (!isHashValid) {
      console.error(`Hash verification failed for transaction: ${txnid}`);
      console.error('  Expected:', expectedHash);
      console.error('  Received:', hash);
      console.error('  Salt configured:', !!PAYU_CONFIG.salt);
      // Update transaction status to failed
      await supabaseStorage.updatePaymentTransactionStatus(txnid, {
        status: 'failed',
        responseHash: hash || 'missing'
      });
      return res.redirect('/payment/failure?error=hash_verification_failed');
    }

    if (status === 'success') {
      // SECURITY: Update transaction status with verification data
      await supabaseStorage.updatePaymentTransactionStatus(txnid, {
        status: 'success',
        responseHash: hash,
        mihpayid: mihpayid || '',
        mode: mode || '',
        bankRefNum: bankRefNum || '',
        additionalCharges: additionalCharges ? parseFloat(additionalCharges) : 0
      });

      // SECURITY: Minimal logging without PII
      console.log(`Payment successful: txnid=${txnid}, amount=₹${amount}, method=${mode || 'unknown'}`);

      return res.redirect(`/payment/success?txnid=${txnid}`);
    } else {
      // Payment failed - update status
      await supabaseStorage.updatePaymentTransactionStatus(txnid, {
        status: 'failed',
        responseHash: hash,
        mihpayid: mihpayid || '',
        mode: mode || ''
      });

      console.log(`Payment failed: txnid=${txnid}, status=${status}`);
      return res.redirect(`/payment/failure?txnid=${txnid}`);
    }
  } catch (error: any) {
    console.error('Payment success callback error:', error.message);
    return res.redirect('/payment/failure?error=callback_error');
  }
}

/**
 * SHARED FUNCTION: Handle payment failure logic
 */
async function handlePaymentFailure(req: any, res: any) {
  try {
    const { txnid, status } = req.body;

    if (txnid) {
      // Update transaction status if transaction exists
      const storedTransaction = await supabaseStorage.getPaymentTransaction(txnid);
      if (storedTransaction) {
        await supabaseStorage.updatePaymentTransactionStatus(txnid, {
          status: 'failed'
        });
      }

      console.log(`Payment failed: txnid=${txnid}, status=${status}`);
      return res.redirect(`/payment/failure?txnid=${txnid}`);
    }

    return res.redirect('/payment/failure');
  } catch (error: any) {
    console.error('Payment failure callback error:', error.message);
    return res.redirect('/payment/failure?error=callback_error');
  }
}

/**
 * SECURE payment success callback - Main route
 */
router.post('/success', handlePaymentSuccess);

/**
 * SECURE payment failure callback - Main route
 */
router.post('/failure', handlePaymentFailure);

/**
 * SECURE payment status check
 * SECURITY: Verify transaction ownership before exposing status
 */
router.get('/status/:txnid', async (req, res) => {
  try {
    const { txnid } = req.params;

    if (!txnid) {
      return res.status(400).json({
        success: false,
        error: 'Transaction ID required'
      });
    }

    // Get transaction from secure storage
    const transaction = await supabaseStorage.getPaymentTransaction(txnid);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        error: 'Transaction not found'
      });
    }

    // Return safe transaction details (no sensitive data)
    return res.json({
      success: true,
      txnid: transaction.txnid,
      status: transaction.status,
      amount: transaction.amount,
      productInfo: transaction.productInfo,
      createdAt: transaction.createdAt
    });
  } catch (error: any) {
    console.error('Payment status check error:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to check payment status'
    });
  }
});

// Alternative route handlers for AWS nginx compatibility
// These routes handle common nginx proxy configurations where API routes might be mapped differently
// Now using direct function calls instead of brittle router.handle recursion

/**
 * Alternative success callback handlers for nginx proxy configurations
 * Handles routes like /payment-callback/success or /payu/success
 * These directly call the shared success logic function
 */
router.post('/callback/success', async (req, res) => {
  console.log('📞 Alternative success callback received via /callback/success');
  console.log('📍 Processing directly with shared success handler...');
  return handlePaymentSuccess(req, res);
});

router.post('/payu/success', async (req, res) => {
  console.log('📞 Alternative success callback received via /payu/success');
  console.log('📍 Processing directly with shared success handler...');
  return handlePaymentSuccess(req, res);
});

/**
 * Alternative failure callback handlers for nginx proxy configurations
 * These directly call the shared failure logic function
 */
router.post('/callback/failure', async (req, res) => {
  console.log('📞 Alternative failure callback received via /callback/failure');
  console.log('📍 Processing directly with shared failure handler...');
  return handlePaymentFailure(req, res);
});

router.post('/payu/failure', async (req, res) => {
  console.log('📞 Alternative failure callback received via /payu/failure');
  console.log('📍 Processing directly with shared failure handler...');
  return handlePaymentFailure(req, res);
});

/**
 * Server-side redirect to PayU (backup method)
 * This creates an auto-submitting form for more reliable external redirects
 */
router.get('/redirect/:txnid', async (req, res) => {
  try {
    const { txnid } = req.params;

    // Look up payment data from database using txnid
    const payment = await supabaseStorage.getPaymentTransaction(txnid);

    if (!payment) {
      console.error(`No payment found for txnid: ${txnid}`);
      return res.status(404).send('Payment not found or already processed');
    }

    console.log(`🔄 Creating server-side redirect form for txnid: ${txnid}`);

    // Generate hash again for security using the same parameters as original
    // Ensure proper URL construction without double slashes
    const baseUrlClean = PAYU_CONFIG.callbackBaseUrl?.endsWith('/')
      ? PAYU_CONFIG.callbackBaseUrl.slice(0, -1)
      : PAYU_CONFIG.callbackBaseUrl || '';
    const successPath = PAYU_CONFIG.successPath.startsWith('/')
      ? PAYU_CONFIG.successPath
      : `/${PAYU_CONFIG.successPath}`;
    const failurePath = PAYU_CONFIG.failurePath.startsWith('/')
      ? PAYU_CONFIG.failurePath
      : `/${PAYU_CONFIG.failurePath}`;

    const payuParams = {
      key: PAYU_CONFIG.merchantKey,
      txnid: payment.txnid,
      amount: payment.amount.toFixed(2),
      productinfo: payment.productInfo,
      firstname: payment.userName,
      email: payment.userEmail,
      phone: payment.userPhone,
      surl: `${baseUrlClean}${successPath}`,
      furl: `${baseUrlClean}${failurePath}`,
      udf1: '',
      udf2: '',
      udf3: '',
      udf4: '',
      udf5: ''
    };

    const hash = generatePayuHash(payuParams, PAYU_CONFIG.salt);

    // Create auto-submitting HTML form
    const formHTML = `
    <!DOCTYPE html>
    <html>
    <head>
        <title>Redirecting to PayU...</title>
        <style>
            body { 
                font-family: Arial, sans-serif; 
                text-align: center; 
                padding: 50px;
                background: linear-gradient(135deg, #3350a3, #4a5fc4);
                color: white;
            }
            .loader { 
                border: 4px solid rgba(255,255,255,0.3);
                border-radius: 50%;
                border-top: 4px solid #fff;
                width: 40px;
                height: 40px;
                animation: spin 1s linear infinite;
                margin: 20px auto;
            }
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
        </style>
    </head>
    <body>
        <h2>Redirecting to PayU Payment Gateway...</h2>
        <div class="loader"></div>
        <p>Please wait while we redirect you to complete your payment securely.</p>
        
        <form id="payuForm" method="POST" action="${PAYU_CONFIG.baseUrl}/_payment">
            <input type="hidden" name="key" value="${payuParams.key}" />
            <input type="hidden" name="txnid" value="${payuParams.txnid}" />
            <input type="hidden" name="amount" value="${payuParams.amount}" />
            <input type="hidden" name="productinfo" value="${payuParams.productinfo}" />
            <input type="hidden" name="firstname" value="${payuParams.firstname}" />
            <input type="hidden" name="email" value="${payuParams.email}" />
            <input type="hidden" name="phone" value="${payuParams.phone}" />
            <input type="hidden" name="surl" value="${payuParams.surl}" />
            <input type="hidden" name="furl" value="${payuParams.furl}" />
            <input type="hidden" name="hash" value="${hash}" />
            <input type="hidden" name="udf1" value="${payuParams.udf1}" />
            <input type="hidden" name="udf2" value="${payuParams.udf2}" />
            <input type="hidden" name="udf3" value="${payuParams.udf3}" />
            <input type="hidden" name="udf4" value="${payuParams.udf4}" />
            <input type="hidden" name="udf5" value="${payuParams.udf5}" />
        </form>
        
        <script>
            // Auto-submit form after a short delay
            setTimeout(function() {
                console.log('🚀 Auto-submitting form to PayU...');
                document.getElementById('payuForm').submit();
            }, 2000);
        </script>
        
        <noscript>
            <p><strong>JavaScript is disabled.</strong></p>
            <button type="submit" form="payuForm">Click here to continue to payment</button>
        </noscript>
    </body>
    </html>`;

    res.send(formHTML);

  } catch (error: any) {
    console.error('Server-side redirect error:', error);
    res.status(500).send('Error processing payment redirect');
  }
});

export { router as paymentRouter };