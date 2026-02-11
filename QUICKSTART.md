# Quick Start Guide

## 🚀 Quick Setup (5 minutes)

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Prepare Your Gmail
- Go to: https://myaccount.google.com/security
- Scroll down and click "App passwords"
- Select "Mail" and "Windows Computer"
- Copy the 16-character password provided

### Step 3: Create Sample Excel File
Create a file named `emails.xlsx` with one column:
```
email
test@example.com
user@example.com
```

### Step 4: Start the Server
```bash
npm start
```

You'll see:
```
Server running at http://localhost:3000
```

### Step 5: Open in Browser
Visit: **http://localhost:3000**

## 📋 Fill the Form
1. **Sender Email**: your-email@gmail.com
2. **Password**: Your 16-char app password (NOT your regular password)
3. **Subject**: Your email subject
4. **Body**: Your email content
5. **Upload File**: Select your emails.xlsx file
6. **Click "Send Emails"**

## ✅ Done!
Watch the progress update in real-time. Emails are sent one-by-one to avoid spam filters.

---

## Alternative Email Services

If not using Gmail, change `server.js` line 75:

```javascript
// For Outlook
service: 'outlook'

// For Yahoo
service: 'yahoo'

// For AOL
service: 'aol'

// For custom SMTP
host: 'smtp.yourdomain.com'
port: 587
secure: false  // or true for 465
```

---

## 🛑 Stop the Server
Press `Ctrl+C` in your terminal.

---

Need help? See `README.md` for detailed instructions.
