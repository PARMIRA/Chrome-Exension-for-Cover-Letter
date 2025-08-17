// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'scrapeJobDescription') {
    try {
      const jobDescription = scrapeJobDescription();
      sendResponse({ success: true, data: jobDescription });
    } catch (error) {
      sendResponse({ success: false, error: error.message });
    }
  }
});

function scrapeJobDescription() {
  // Remove scripts, styles, and other non-content elements for cleaner scraping
  const elementsToRemove = document.querySelectorAll('script, style, nav, header, footer, aside');
  
  // Try to identify job posting content using common selectors
  const jobSelectors = [
    '.jobs-description-content',
    '.jobs-box__html-content',
    
    '#jobDescriptionText',
    '.jobsearch-jobDescriptionText',
    
    '#JobDescContainer',
    '.jobDescriptionContent',
    
    '.job-description',
    
    '[class*="job-description"]',
    '[class*="job-detail"]',
    '[class*="job-content"]',
    '[class*="description"]',
    '[id*="job-description"]',
    '[id*="description"]',
    'main',
    'article',
    '.content'
  ];
  
  let bestContent = '';
  let bestScore = 0;
  
  // Score each potential content area
  for (const selector of jobSelectors) {
    const elements = document.querySelectorAll(selector);
    
    for (const element of elements) {
      const text = element.innerText || element.textContent || '';
      const cleanText = text.trim();
      
      if (cleanText.length < 100) continue; 
      
      let score = Math.min(cleanText.length / 100, 50); 
      
      const jobKeywords = [
        'responsibilities', 'requirements', 'qualifications', 'experience',
        'skills', 'education', 'benefits', 'salary', 'position', 'role',
        'duties', 'candidate', 'apply', 'job', 'career', 'company'
      ];
      
      const lowerText = cleanText.toLowerCase();
      jobKeywords.forEach(keyword => {
        if (lowerText.includes(keyword)) {
          score += 5;
        }
      });
      
      if (score > bestScore) {
        bestScore = score;
        bestContent = cleanText;
      }
    }
  }
  
  // Fallback to body content if no good match found
  if (!bestContent || bestContent.length < 200) {
    bestContent = document.body.innerText || document.body.textContent || '';
  }
  
  // Clean up the content
  const cleanedContent = bestContent
    .replace(/\s+/g, ' ') 
    .replace(/\n{3,}/g, '\n\n') 
    .trim();
  
  // Limit content length to avoid API limits
  return cleanedContent.length > 4000 
    ? cleanedContent.substring(0, 4000) + '...[truncated]'
    : cleanedContent;
}

function addExtensionIndicator() {
  if (document.getElementById('cover-letter-extension-indicator')) {
    return;
  }
  
  const indicator = document.createElement('div');
  indicator.id = 'cover-letter-extension-indicator';
  indicator.style.cssText = `
    position: fixed;
    top: 10px;
    right: 10px;
    background: #4285f4;
    color: white;
    padding: 5px 10px;
    border-radius: 20px;
    font-size: 12px;
    z-index: 10000;
    opacity: 0.8;
    font-family: Arial, sans-serif;
    display: none;
  `;
  indicator.textContent = '🤖 Cover Letter Generator Ready';
  
  document.body.appendChild(indicator);
  
  // Show indicator briefly when page loads
  setTimeout(() => {
    indicator.style.display = 'block';
    setTimeout(() => {
      indicator.style.display = 'none';
    }, 3000);
  }, 1000);
}

// Add indicator when page is fully loaded
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', addExtensionIndicator);
} else {
  addExtensionIndicator();
}