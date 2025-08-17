document.addEventListener('DOMContentLoaded', function() {
  const apiKeyInput = document.getElementById('apiKey');
  const toneSelect = document.getElementById('tone');
  const personalInfoTextarea = document.getElementById('personalInfo');
  const customPromptTextarea = document.getElementById('customPrompt');
  const scrapeButton = document.getElementById('scrapeButton');
  const generateButton = document.getElementById('generateButton');
  const status = document.getElementById('status');
  const result = document.getElementById('result');
  const coverLetterText = document.getElementById('coverLetterText');
  const copyButton = document.getElementById('copyButton');
  const downloadTxtButton = document.getElementById('downloadTxtButton');
  const downloadPdfButton = document.getElementById('downloadPdfButton');
  const scrapedContent = document.getElementById('scrapedContent');
  const jobDescription = document.getElementById('jobDescription');
  
  let scrapedJobData = '';

  // Load saved data
  loadSavedData();

  // Event listeners
  scrapeButton.addEventListener('click', scrapeJobDescription);
  generateButton.addEventListener('click', generateCoverLetter);
  copyButton.addEventListener('click', copyToClipboard);
  downloadTxtButton.addEventListener('click', downloadAsTxt);
  downloadPdfButton.addEventListener('click', downloadAsPdf);
  apiKeyInput.addEventListener('input', saveData);
  personalInfoTextarea.addEventListener('input', saveData);
  
  async function loadSavedData() {
    try {
      const data = await chrome.storage.sync.get(['apiKey', 'personalInfo', 'tone']);
      if (data.apiKey) apiKeyInput.value = data.apiKey;
      if (data.personalInfo) personalInfoTextarea.value = data.personalInfo;
      if (data.tone) toneSelect.value = data.tone;
    } catch (error) {
      console.error('Error loading saved data:', error);
    }
  }
  
  async function saveData() {
    try {
      await chrome.storage.sync.set({
        apiKey: apiKeyInput.value,
        personalInfo: personalInfoTextarea.value,
        tone: toneSelect.value
      });
    } catch (error) {
      console.error('Error saving data:', error);
    }
  }
  
  async function scrapeJobDescription() {
    showStatus('loading', 'Scraping job description from current page...');
    
    try {
      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      // Inject content script and scrape
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        function: scrapePageContent
      });
      
      if (results && results[0] && results[0].result) {
        scrapedJobData = results[0].result;
        jobDescription.textContent = scrapedJobData.substring(0, 500) + '...';
        scrapedContent.style.display = 'block';
        generateButton.disabled = false;
        showStatus('success', 'Job description scraped successfully!');
      } else {
        showStatus('error', 'Could not scrape job description. Please try a different page.');
      }
    } catch (error) {
      console.error('Scraping error:', error);
      showStatus('error', 'Error scraping page: ' + error.message);
    }
  }
  
  async function generateCoverLetter() {
    const apiKey = apiKeyInput.value.trim();
    const tone = toneSelect.value;
    const personalInfo = personalInfoTextarea.value.trim();
    const customPrompt = customPromptTextarea.value.trim();
    
    if (!apiKey) {
      showStatus('error', 'Please enter your Gemini API key.');
      return;
    }
    
    if (!personalInfo) {
      showStatus('error', 'Please enter your personal information.');
      return;
    }
    
    if (!scrapedJobData) {
      showStatus('error', 'Please scrape a job description first.');
      return;
    }
    
    showStatus('loading', 'Generating cover letter with AI...');
    generateButton.disabled = true;
    
    try {
      const prompt = buildPrompt(tone, personalInfo, customPrompt, scrapedJobData);
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2048,
          }
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API Error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
      }
      
      const data = await response.json();
      
      if (data.candidates && data.candidates[0] && data.candidates[0].content) {
        const generatedText = data.candidates[0].content.parts[0].text;
        coverLetterText.textContent = generatedText;
        result.style.display = 'block';
        showStatus('success', 'Cover letter generated successfully!');
        saveData(); // Save the current settings
      } else {
        throw new Error('No content generated. Please try again.');
      }
      
    } catch (error) {
      console.error('Generation error:', error);
      showStatus('error', 'Error generating cover letter: ' + error.message);
    } finally {
      generateButton.disabled = false;
    }
  }
  
  function buildPrompt(tone, personalInfo, customPrompt, jobDescription) {
    return `Create a professional cover letter with a ${tone} tone based on the following information:

PERSONAL INFORMATION:
${personalInfo}

JOB DESCRIPTION:
${jobDescription}

ADDITIONAL INSTRUCTIONS:
${customPrompt || 'None'}

REQUIREMENTS:
- Write a complete, professional cover letter
- Match the specified tone: ${tone}
- Highlight relevant skills and experience from the personal information
- Address key requirements mentioned in the job description
- Keep it concise but compelling (1-2 pages max)
- Include appropriate greeting and closing
- Make it personalized and specific to this job opportunity
- Avoid generic templates or overly common phrases

Please generate the cover letter now:`;
  }
  
  function showStatus(type, message) {
    status.className = `status ${type}`;
    status.textContent = message;
    status.style.display = 'block';
    
    if (type === 'success' || type === 'error') {
      setTimeout(() => {
        status.style.display = 'none';
      }, 5000);
    }
  }
  
  async function copyToClipboard() {
    try {
      await navigator.clipboard.writeText(coverLetterText.textContent);
      copyButton.textContent = '✅ Copied!';
      setTimeout(() => {
        copyButton.textContent = '📋 Copy to Clipboard';
      }, 2000);
    } catch (error) {
      console.error('Copy error:', error);
      showStatus('error', 'Failed to copy to clipboard.');
    }
  }
  
  function downloadAsTxt() {
    try {
      const content = coverLetterText.textContent;
      const blob = new Blob([content], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `cover-letter-${new Date().toISOString().split('T')[0]}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      downloadTxtButton.textContent = '✅ Downloaded!';
      setTimeout(() => {
        downloadTxtButton.textContent = '📄 Download as TXT';
      }, 2000);
    } catch (error) {
      console.error('Download TXT error:', error);
      showStatus('error', 'Failed to download text file.');
    }
  }
  
  function downloadAsPdf() {
    try {
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      
      const content = coverLetterText.textContent;
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 25;
      const maxWidth = pageWidth - (margin * 2);
      
      // Parse the cover letter content
      const lines = content.split('\n');
      let currentY = margin + 10;
      const lineHeight = 6;
      
      
      lines.forEach((line, index) => {
        const trimmedLine = line.trim();
        
        
        if (!trimmedLine) {
          currentY += lineHeight * 0.5;
          return;
        }
        
        
        if (currentY + lineHeight > pageHeight - margin) {
          doc.addPage();
          currentY = margin + 10;
        }
        
       
        if (trimmedLine.startsWith('Dear ') || trimmedLine.includes('Hiring Manager')) {
          // Greeting
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(11);
          doc.text(trimmedLine, margin, currentY);
          currentY += lineHeight * 1.5;
        } else if (trimmedLine.startsWith('Sincerely') || trimmedLine.startsWith('Best regards') || trimmedLine.startsWith('Thank you')) {
          // Closing
          currentY += lineHeight * 0.5;
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(11);
          doc.text(trimmedLine, margin, currentY);
          currentY += lineHeight;
        } else {
          // Body text - wrap long lines
          doc.setFont('helvetica', 'normal');
          doc.setFontSize(11);
          
          const wrappedLines = doc.splitTextToSize(trimmedLine, maxWidth);
          wrappedLines.forEach((wrappedLine) => {
            if (currentY + lineHeight > pageHeight - margin) {
              doc.addPage();
              currentY = margin + 10;
            }
            doc.text(wrappedLine, margin, currentY);
            currentY += lineHeight;
          });
          
          // Add extra space after paragraphs
          currentY += lineHeight * 0.3;
        }
      });
      
      // Add date at the top
      const today = new Date().toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      });
      
      // Go to first page and add date
      doc.setPage(1);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);
      doc.text(today, pageWidth - margin - doc.getTextWidth(today), margin);
      
      // Save the PDF
      const filename = `cover-letter-${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(filename);
      
      downloadPdfButton.textContent = '✅ Downloaded!';
      setTimeout(() => {
        downloadPdfButton.textContent = '📋 Download as PDF';
      }, 2000);
    } catch (error) {
      console.error('Download PDF error:', error);
      showStatus('error', 'Failed to download PDF file. Make sure jsPDF loaded correctly.');
    }
  }
});

// Function to be injected into the page for scraping
function scrapePageContent() {
  
  const elementsToRemove = document.querySelectorAll('script, style, nav, header, footer, aside, .advertisement, .ads, .social-media');
  elementsToRemove.forEach(el => el.remove());
  
 
  const jobSelectors = [
    '[class*="job"]',
    '[class*="description"]',
    '[class*="requirement"]',
    '[class*="posting"]',
    '[id*="job"]',
    '[id*="description"]',
    'main',
    'article',
    '.content',
    '#content'
  ];
  
  let jobContent = '';
  
  
  for (const selector of jobSelectors) {
    const elements = document.querySelectorAll(selector);
    for (const element of elements) {
      const text = element.innerText || element.textContent || '';
      if (text.length > jobContent.length && text.length > 200) {
        jobContent = text;
      }
    }
  }
  
  // Fallback to body content if no specific job content found
  if (!jobContent || jobContent.length < 200) {
    jobContent = document.body.innerText || document.body.textContent || '';
  }
  
  
  return jobContent
    .replace(/\s+/g, ' ') 
    .replace(/\n{3,}/g, '\n\n') 
    .trim()
    .substring(0, 5000); 
}