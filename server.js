const express = require('express');
const multer = require('multer');
const nodemailer = require('nodemailer');
const XLSX = require('xlsx');
const xml2js = require('xml2js');
const path = require('path');
const fs = require('fs');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Rate limiting middleware - prevent abuse
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // Limit each IP to 5 requests per windowMs
  message: 'Too many email sending requests, please try again later'
});

app.post('/send-mails', limiter);

// Configure multer for file uploads with security
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB max file size
  },
  fileFilter: (req, file, cb) => {
    // Allow Excel and XML files
    const allowedMimes = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
      'application/xml',
      'text/xml'
    ];
    
    if (allowedMimes.includes(file.mimetype) || 
        file.originalname.endsWith('.xlsx') || 
        file.originalname.endsWith('.xls') ||
        file.originalname.endsWith('.xml')) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel (.xlsx, .xls) and XML files are allowed'), false);
    }
  }
});

// Validate email format
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Sanitize email header (prevent header injection)
function sanitizeEmailHeader(header) {
  if (!header) return '';
  return header.replace(/[\r\n]/g, '').slice(0, 255);
}

// Sanitize HTML to prevent dangerous scripts
function sanitizeEmailBody(html) {
  if (!html) return '';
  // Remove script tags and event handlers
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/on\w+\s*=\s*[^\s>]*/gi, '');
}

// Extract emails from Excel file
function extractEmailsFromExcel(fileBuffer) {
  try {
    const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
    const worksheet = workbook.Sheets[workbook.SheetNames[0]];
    
    if (!worksheet) {
      throw new Error('No worksheet found in Excel file');
    }

    const data = XLSX.utils.sheet_to_json(worksheet);
    
    // Look for 'email' column (case-insensitive)
    let emailColumn = null;
    if (data.length > 0) {
      const headers = Object.keys(data[0]);
      emailColumn = headers.find(header => header.toLowerCase() === 'email');
      
      if (!emailColumn) {
        throw new Error('No "email" column found in Excel file');
      }
    }

    const emails = data
      .map(row => row[emailColumn])
      .filter(email => email && typeof email === 'string')
      .map(email => email.trim())
      .filter(email => isValidEmail(email));

    return emails;
  } catch (error) {
    throw new Error(`Excel parsing error: ${error.message}`);
  }
}

// Extract emails from XML file
async function extractEmailsFromXML(fileBuffer) {
  try {
    const xmlString = fileBuffer.toString('utf-8');
    const parser = new xml2js.Parser();
    const jsonObj = await parser.parseStringPromise(xmlString);
    
    const emails = [];
    
    // Try common patterns for email elements
    const findEmails = (obj) => {
      if (!obj || typeof obj !== 'object') return;
      
      for (const key in obj) {
        const value = obj[key];
        
        // Check if key is email-related
        if (key.toLowerCase().includes('email')) {
          if (Array.isArray(value)) {
            value.forEach(v => {
              const email = String(v).trim();
              if (isValidEmail(email)) emails.push(email);
            });
          } else {
            const email = String(value).trim();
            if (isValidEmail(email)) emails.push(email);
          }
        }
        
        // Check if value is an email
        if (typeof value === 'string' && isValidEmail(value.trim())) {
          emails.push(value.trim());
        }
        
        // Recursively search in nested objects
        if (typeof value === 'object') {
          findEmails(value);
        }
      }
    };
    
    findEmails(jsonObj);
    
    if (emails.length === 0) {
      throw new Error('No valid email addresses found in XML file');
    }
    
    // Remove duplicates
    return [...new Set(emails)];
  } catch (error) {
    throw new Error(`XML parsing error: ${error.message}`);
  }
}

// Extract emails from file (Excel or XML)
async function extractEmails(fileBuffer, fileName) {
  if (fileName.endsWith('.xml')) {
    return await extractEmailsFromXML(fileBuffer);
  } else {
    return extractEmailsFromExcel(fileBuffer);
  }
}

// Send emails asynchronously (non-blocking)
async function sendEmailsAsync(senderEmail, password, subject, body, recipients) {
  const results = {
    sent: [],
    failed: []
  };

  // Create transporter
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: senderEmail,
      pass: password
    },
    connectionTimeout: 5000,
    socketTimeout: 5000
  });

  // Sanitize inputs
  const sanitizedSubject = sanitizeEmailHeader(subject);
  const sanitizedBody = sanitizeEmailBody(body);

  // Send emails one by one with delay
  for (let i = 0; i < recipients.length; i++) {
    const recipient = recipients[i];
    
    try {
      await transporter.sendMail({
        from: senderEmail,
        to: recipient,
        subject: sanitizedSubject,
        html: sanitizedBody,
        replyTo: senderEmail
      });

      results.sent.push(recipient);
      console.log(`[${i + 1}/${recipients.length}] Email sent to: ${recipient}`);
    } catch (error) {
      const errorMsg = error.message.includes('Invalid') ? 
        'Authentication failed - check email/password' : 
        'Failed to send email';
      
      results.failed.push({
        email: recipient,
        error: errorMsg
      });
      console.error(`[${i + 1}/${recipients.length}] Failed to send to ${recipient}: ${error.message}`);
    }

    // Add delay between emails (1 second) to avoid spam blocking
    if (i < recipients.length - 1) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log(`\n=== Email Sending Complete ===`);
  console.log(`Total: ${recipients.length}, Sent: ${results.sent.length}, Failed: ${results.failed.length}\n`);

  return results;
}

// POST endpoint for sending emails
app.post('/send-mails', upload.single('excelFile'), async (req, res) => {
  try {
    const { senderEmail, password, subject, body } = req.body;
    const excelFile = req.file;

    // Validation
    if (!senderEmail || !password || !subject || !body || !excelFile) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields'
      });
    }

    if (!isValidEmail(senderEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid sender email format'
      });
    }

    // Validate file size
    if (excelFile.size > 5 * 1024 * 1024) {
      return res.status(400).json({
        success: false,
        message: 'File size must be less than 5MB'
      });
    }

    // Extract emails from file (Excel or XML)
    let emails;
    try {
      emails = await extractEmails(excelFile.buffer, excelFile.originalname);
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: error.message || 'Invalid file format'
      });
    }

    if (emails.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No valid emails found in file'
      });
    }

    // Validate recipient count (prevent abuse)
    if (emails.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Maximum 1000 recipients per batch'
      });
    }

    // Return immediate response and send emails asynchronously
    res.json({
      success: true,
      message: 'Email sending started. You will see progress updates below.',
      total: emails.length,
      sent: 0,
      failed: 0,
      sentEmails: [],
      failedEmails: []
    });

    // Send emails in background (don't block response)
    sendEmailsAsync(senderEmail, password, subject, body, emails);
  

  } catch (error) {
    console.error('Error:', error);
    // Don't expose internal error details
    res.status(500).json({
      success: false,
      message: 'An error occurred while processing your request'
    });
  }
});

// Serve the main page
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// SEO Routes
// Serve robots.txt
app.get('/robots.txt', (req, res) => {
  res.type('text/plain');
  res.sendFile(path.join(__dirname, 'public', 'robots.txt'));
});

// Serve sitemap.xml
app.get('/sitemap.xml', (req, res) => {
  res.type('application/xml');
  res.sendFile(path.join(__dirname, 'public', 'sitemap.xml'));
});

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
});

// Start server
app.listen(PORT, () => {
  console.log(`\n========================================`);
  console.log(`   📧 Bulk Email Sender is Running`);
  console.log(`========================================`);
  console.log(`   Open: http://localhost:${PORT}`);
  console.log(`   Press Ctrl+C to stop\n`);
});
