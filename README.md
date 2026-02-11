# Bulk Email Sender

A simple, modern, locally-running web application for sending bulk emails from an Excel file using Node.js, Express, and Nodemailer.

## Features

✅ Clean, modern, mobile-responsive UI
✅ Send emails from Excel file (.xlsx or .xls)
✅ Real-time progress tracking
✅ Shows sent and failed email addresses
✅ Secure credential handling (passwords only in memory)
✅ Prevents spam blocking with 1-second delays between emails
✅ Graceful error handling
✅ Support for both Gmail and other SMTP services

## Project Structure

```
bulk-email-sender/
├── public/
│   ├── index.html       # Frontend UI
│   ├── style.css        # Styling
│   └── script.js        # Frontend logic
├── server.js            # Express server & API endpoint
├── package.json         # Project dependencies
└── README.md           # This file
```

## Tech Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript
- **Backend**: Node.js with Express.js
- **Email Service**: Nodemailer (SMTP)
- **File Parsing**: xlsx npm package
- **File Upload**: multer

## Prerequisites

- Node.js (v14 or higher) - [Download](https://nodejs.org/)
- npm (comes with Node.js)
- Gmail account (or any email service with SMTP)

## Installation

1. **Download or Clone the Project**
   ```bash
   cd path/to/bulk-email-sender
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

   This will install:
   - express
   - multer
   - nodemailer
   - xlsx

## Setup Instructions for Gmail

### Option 1: Using Gmail App Password (Recommended for 2FA users)

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable 2-Step Verification if not already enabled
3. Go to "App passwords" (at the bottom of the left menu)
4. Select "Mail" and "Windows Computer" (or your device)
5. Google will generate a 16-character password
6. Use this password in the application

### Option 2: Using Gmail Account Password (If 2FA is not enabled)

1. Go to [Google Account](https://myaccount.google.com/security)
2. Enable "Less secure app access" under "Security" section
3. Use your regular Gmail password in the application

### For Other Email Services

Change the service in `server.js` line 75:
```javascript
service: 'gmail',  // Change to 'outlook', 'yahoo', etc.
```

Common services: `gmail`, `outlook`, `yahoo`, `aol`, `sendgrid`, `mailgun`

## Excel File Format

Your Excel file must contain one column named **"email"** with email addresses:

| email              |
|------------------|
| user1@example.com  |
| user2@example.com  |
| user3@example.com  |

**Note:**
- Column name is case-insensitive ("Email", "EMAIL", "email" all work)
- The file can have other columns, but the "email" column is required
- Invalid email addresses are automatically filtered out

## Running the Application

1. **Start the Server**
   ```bash
   npm start
   ```

   Or if you have nodemon installed:
   ```bash
   npm run dev
   ```

   You'll see:
   ```
   Server running at http://localhost:3000
   Press Ctrl+C to stop the server
   ```

2. **Open in Browser**
   - Go to `http://localhost:3000`
   - You should see the Bulk Email Sender interface

## How to Use

1. **Enter Sender Email**: Your Gmail address (or email with SMTP)
2. **Enter Password**: Your Gmail password or app password
3. **Enter Subject**: Email subject line
4. **Enter Body**: Email content (line breaks are preserved as HTML)
5. **Upload Excel File**: Select your .xlsx or .xls file with emails
6. **Click "Send Emails"**: The application will:
   - Validate all inputs
   - Read the Excel file
   - Extract email addresses
   - Send emails one by one with 1-second delays
   - Display progress and results in real-time

## Features in Detail

### Progress Tracking
- Shows total emails to send
- Updates sent count as emails are delivered
- Shows failed count with error reasons
- Real-time updates during sending

### Error Handling
- Invalid email addresses are filtered out
- Shows specific error messages for failed emails
- Validates email format before sending
- Handles file parsing errors gracefully
- Clear feedback on what went wrong

### Security
- Passwords are NOT stored or logged
- Credentials only exist in memory during the session
- Each session is independent
- No data persistence

### Performance
- Emails are sent one by one (not simultaneously)
- 1-second delay between emails to avoid spam blocking
- Handles files with hundreds or thousands of emails

## Troubleshooting

### Issue: "Gmail password authentication failed"
**Solution:**
- Use Gmail App Password instead (see Setup section above)
- Make sure "Less secure app access" is enabled if not using 2FA
- Check that you entered the correct email and password

### Issue: "No valid emails found in Excel file"
**Solution:**
- Make sure your Excel file has a column named "email"
- Check that email addresses are in the correct format (example@domain.com)
- Verify there are no extra spaces or special characters

### Issue: Emails are not being sent
**Solution:**
- Check your internet connection
- Wait a moment and try again (SMTP connection might be temporary)
- Check the browser console (F12 → Console tab) for detailed error messages
- Verify your password is correct

### Issue: Server won't start
**Solution:**
```bash
# Make sure port 3000 is not in use
# If it is, kill the process or use a different port

# On macOS/Linux:
lsof -i :3000
kill -9 <PID>

# On Windows:
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Issue: Excel file not being recognized
**Solution:**
- Make sure file is .xlsx or .xls format
- Try opening and saving the file in Excel first
- Check that column header is exactly "email" (case-insensitive)

## Advanced Configuration

### Change Port Number
Edit `server.js` and change this line:
```javascript
const PORT = 3000;
```

To any other port (e.g., 8000, 5000, etc.)

### Change Email Delay
Edit `server.js` and change this line:
```javascript
await new Promise(resolve => setTimeout(resolve, 1000));  // 1000ms = 1 second
```

To a different delay (e.g., 500ms, 2000ms, etc.)

### Use a Different Email Service
In `server.js`, change:
```javascript
service: 'gmail',
```

To any other service like `'outlook'`, `'yahoo'`, `'aol'`, etc.

## Example Usage

**Excel File (recipients.xlsx):**
```
email
john@company.com
jane@company.com
bob@example.com
alice@example.com
```

**Form Input:**
- Sender Email: `marketing@yourcompany.com`
- Password: `xxxx xxxx xxxx xxxx` (your app password)
- Subject: `Special Offer - 20% Off`
- Body: `Dear Customer,\n\nWe have a special offer just for you!\n\nBest regards,\nYour Company`

**Result:**
- Emails sent to: john@company.com, jane@company.com, bob@example.com, alice@example.com
- Progress shown in real-time
- List of successfully sent and failed emails

## Security Best Practices

1. **Do not commit passwords** to version control
2. **Use App Passwords** instead of account passwords when possible
3. **Do not leave the server running** with sensitive credentials
4. **Be cautious with Excel files** containing email lists
5. **Keep Node.js and dependencies updated**

## Limitations

- Emails are sent one-by-one (not ideal for thousands of emails)
- No email scheduling or queue persistence
- No database or email history logging
- Simple SMTP authentication only (no OAuth2)
- Limited to basic text/HTML emails (no attachments)

## License

ISC License

## Support

For issues or questions, check the Troubleshooting section above or review the browser console (F12) for detailed error messages.

---

**Last Updated:** February 2026
