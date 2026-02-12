// Initialize Quill Editor
let quill;

document.addEventListener('DOMContentLoaded', function() {
  // Initialize Quill editor
  quill = new Quill('#editor', {
    theme: 'snow',
    placeholder: 'Write your email body here...',
    modules: {
      toolbar: '#toolbar'
    }
  });

  // Setup password toggle
  setupPasswordToggle();

  // Setup file input listener
  setupFileInput();

  // Setup form submission
  document.getElementById('emailForm').addEventListener('submit', handleFormSubmit);

  // Remove error messages on input
  const inputs = document.querySelectorAll('input[type="email"], input[type="password"], input[type="text"]');
  inputs.forEach(input => {
    input.addEventListener('input', clearErrorMessage);
  });
});

// Password Toggle Functionality
function setupPasswordToggle() {
  const toggleBtn = document.getElementById('togglePassword');
  const passwordInput = document.getElementById('senderPassword');

  toggleBtn.addEventListener('click', (e) => {
    e.preventDefault();
    const icon = toggleBtn.querySelector('i');
    
    if (passwordInput.type === 'password') {
      passwordInput.type = 'text';
      icon.classList.remove('fa-eye-slash');
      icon.classList.add('fa-eye');
    } else {
      passwordInput.type = 'password';
      icon.classList.remove('fa-eye');
      icon.classList.add('fa-eye-slash');
    }
  });
}

// File Input Listener
function setupFileInput() {
  const fileInput = document.getElementById('file');
  const fileDisplay = document.querySelector('.file-display');
  const fileWrapper = document.getElementById('fileWrapper');

  // Click file-display to trigger file input
  fileDisplay.addEventListener('click', () => {
    fileInput.click();
  });

  // Update display when file is selected
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
      const fileName = fileDisplay.querySelector('.file-name');
      fileName.textContent = file.name;
    }
  });

  // Drag and drop support
  fileWrapper.addEventListener('dragover', (e) => {
    e.preventDefault();
    fileWrapper.style.opacity = '0.7';
  });

  fileWrapper.addEventListener('dragleave', () => {
    fileWrapper.style.opacity = '1';
  });

  fileWrapper.addEventListener('drop', (e) => {
    e.preventDefault();
    fileWrapper.style.opacity = '1';
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      fileInput.files = files;
      const file = files[0];
      const fileName = fileDisplay.querySelector('.file-name');
      fileName.textContent = file.name;
      // Trigger change event
      fileInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
  });
}

// Clear Error Message
function clearErrorMessage() {
  const messageContainer = document.getElementById('messageContainer');
  if (messageContainer.classList.contains('hidden') === false) {
    messageContainer.classList.add('hidden');
  }
}

// Handle Form Submission
async function handleFormSubmit(e) {
  e.preventDefault();

  // Get form values
  const senderEmail = document.getElementById('senderEmail').value;
  const senderPassword = document.getElementById('senderPassword').value;
  const subject = document.getElementById('subject').value;
  const fileInput = document.getElementById('file');
  const file = fileInput.files[0];

  // Get Quill editor content
  const quillContent = quill.root.innerHTML;
  const quillText = quill.getText().trim();

  // Validation
  if (!senderEmail || !senderPassword || !subject || !quillText || !file) {
    showMessage('Please fill in all fields and select an Excel file.', 'error');
    return;
  }

  const validExtensions = ['.xlsx', '.xls', '.xml'];
  const isValidFile = validExtensions.some(ext => file.name.endsWith(ext));
  
  if (!isValidFile) {
    showMessage('Please upload a valid Excel (.xlsx, .xls) or XML file', 'error');
    return;
  }

  // Show loading overlay
  document.getElementById('loadingOverlay').classList.remove('hidden');
  document.getElementById('submitBtn').disabled = true;
  clearResults();

  try {
    // Create FormData
    const formData = new FormData();
    formData.append('senderEmail', senderEmail);
    formData.append('password', senderPassword);
    formData.append('subject', subject);
    formData.append('body', quillContent);
    formData.append('excelFile', file);

    // Send request to server with 60 second timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 60000);

    try {
      const response = await fetch('/send-mails', {
        method: 'POST',
        body: formData,
        signal: controller.signal
      });
      clearTimeout(timeoutId);

      const result = await response.json();

      if (result.success) {
        showMessage(
          `✓ Request received! Emails are being sent in the background. Check console for progress.`,
          'success'
        );

        // Update progress display
        updateProgressDisplay(result.total, result.sent, result.failed);

        // Reset form
        document.getElementById('emailForm').reset();
        document.querySelector('.file-name').textContent = 'Choose Excel file (.xlsx, .xls)';
        quill.setContents([]);
      } else {
        showMessage(result.message, 'error');
      }
    } catch (fetchError) {
      clearTimeout(timeoutId);
      if (fetchError.name === 'AbortError') {
        showMessage(`Request timeout. Your emails are still being sent on the server. Check back in a moment.`, 'error');
      } else {
        throw fetchError;
      }
    }
  } catch (error) {
    showMessage(`Error: ${error.message}`, 'error');
    console.error('Error:', error);
  } finally {
    // Hide loading overlay and enable button
    document.getElementById('loadingOverlay').classList.add('hidden');
    document.getElementById('submitBtn').disabled = false;
  }
}

// Show Message
function showMessage(message, type) {
  const messageContainer = document.getElementById('messageContainer');
  const messageDiv = document.getElementById('message');

  messageDiv.textContent = message;
  messageDiv.className = `message ${type}`;
  messageContainer.classList.remove('hidden');

  // Auto-hide success messages after 5 seconds
  if (type === 'success') {
    setTimeout(() => {
      messageContainer.classList.add('hidden');
    }, 5000);
  }
}

// Update Progress Display
function updateProgressDisplay(total, sent, failed) {
  document.getElementById('totalCount').textContent = total;
  document.getElementById('sentCount').textContent = sent;
  document.getElementById('failedCount').textContent = failed;
  document.getElementById('progressContainer').classList.remove('hidden');
}

// Display Detailed Results
function displayDetailedResults(sentEmails, failedEmails) {
  const resultsContent = document.getElementById('resultsContent');
  resultsContent.innerHTML = '';

  // Display sent emails
  if (sentEmails.length > 0) {
    const sentTitle = document.createElement('div');
    sentTitle.style.fontWeight = 'bold';
    sentTitle.style.marginTop = '1rem';
    sentTitle.style.marginBottom = '0.5rem';
    sentTitle.style.color = 'var(--success)';
    sentTitle.textContent = `✓ Successfully Sent (${sentEmails.length})`;
    resultsContent.appendChild(sentTitle);

    sentEmails.forEach(email => {
      const item = document.createElement('div');
      item.className = 'result-item success';
      item.textContent = email;
      resultsContent.appendChild(item);
    });
  }

  // Display failed emails
  if (failedEmails.length > 0) {
    const failedTitle = document.createElement('div');
    failedTitle.style.fontWeight = 'bold';
    failedTitle.style.marginTop = '1.5rem';
    failedTitle.style.marginBottom = '0.5rem';
    failedTitle.style.color = 'var(--error)';
    failedTitle.textContent = `✕ Failed to Send (${failedEmails.length})`;
    resultsContent.appendChild(failedTitle);

    failedEmails.forEach(item => {
      const elem = document.createElement('div');
      elem.className = 'result-item error';
      elem.textContent = `${item.email} - ${item.error}`;
      resultsContent.appendChild(elem);
    });
  }

  // Show detailed results
  document.getElementById('detailedResults').classList.remove('hidden');
}

// Clear Results
function clearResults() {
  document.getElementById('messageContainer').classList.add('hidden');
  document.getElementById('progressContainer').classList.add('hidden');
  document.getElementById('detailedResults').classList.add('hidden');
}
