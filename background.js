
chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    console.log('Cover Letter Generator extension installed!');
    
    // Set default val
    chrome.storage.sync.set({
      tone: 'professional',
      personalInfo: '',
      apiKey: ''
    });
  }
});

// Listen for messages from content scripts or popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'generateCoverLetter') {
    handleCoverLetterGeneration(request.data)
      .then(response => sendResponse({ success: true, data: response }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    
    return true; 
  }
  
  if (request.action === 'saveApiKey') {
    chrome.storage.sync.set({ apiKey: request.apiKey })
      .then(() => sendResponse({ success: true }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    
    return true;
  }
});

async function handleCoverLetterGeneration(data) {
  const { apiKey, jobDescription, personalInfo, tone, customPrompt } = data;
  
  if (!apiKey) {
    throw new Error('API key is required');
  }
  
  if (!jobDescription) {
    throw new Error('Job description is required');
  }
  
  if (!personalInfo) {
    throw new Error('Personal information is required');
  }
  
  const prompt = buildPrompt(tone, personalInfo, customPrompt, jobDescription);
  
  try {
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
        },
        safetySettings: [
          {
            category: "HARM_CATEGORY_HARASSMENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_HATE_SPEECH", 
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          },
          {
            category: "HARM_CATEGORY_DANGEROUS_CONTENT",
            threshold: "BLOCK_MEDIUM_AND_ABOVE"
          }
        ]
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(`API Error ${response.status}: ${errorData.error?.message || 'Unknown error'}`);
    }
    
    const result = await response.json();
    
    if (!result.candidates || !result.candidates[0] || !result.candidates[0].content) {
      throw new Error('No content generated. The AI might have been blocked by safety filters or there was an API issue.');
    }
    
    return result.candidates[0].content.parts[0].text;
    
  } catch (error) {
    console.error('Cover letter generation error:', error);
    throw new Error(`Failed to generate cover letter: ${error.message}`);
  }
}

function buildPrompt(tone, personalInfo, customPrompt, jobDescription) {
  const toneDescriptions = {
    professional: 'formal, business-appropriate, and respectful',
    enthusiastic: 'energetic, passionate, and excited about the opportunity',
    confident: 'assertive, self-assured, and highlighting achievements',
    friendly: 'warm, approachable, and personable while remaining professional',
    formal: 'traditional, conservative, and strictly business-oriented',
    creative: 'innovative, unique, and showcasing creative thinking'
  };
  
  return `You are an expert cover letter writer. Create a compelling, personalized cover letter with the following specifications:

TONE: ${tone} (${toneDescriptions[tone] || 'professional'})

APPLICANT INFORMATION:
${personalInfo}

JOB DESCRIPTION/REQUIREMENTS:
${jobDescription}

ADDITIONAL INSTRUCTIONS:
${customPrompt || 'None provided'}

REQUIREMENTS FOR THE COVER LETTER:
1. Start with an appropriate greeting (use "Dear Hiring Manager" if company name isn't clear)
2. Write a compelling opening paragraph that grabs attention
3. In the body paragraphs, specifically address:
   - How your experience matches the job requirements
   - Specific skills mentioned in the job posting
   - Why you're interested in this particular role/company
   - Quantifiable achievements when possible
4. End with a strong closing paragraph and call to action
5. Use the specified ${tone} tone throughout
6. Keep it to 3-4 paragraphs, approximately 250-400 words
7. Make it specific to this job - avoid generic language
8. Include relevant keywords from the job description naturally
9. Show enthusiasm for the role and company
10. Close with "Sincerely," or "Best regards," followed by a placeholder for the name

Generate the complete cover letter now:`;
}

// Handle browser action click (when user clicks the extension icon)
chrome.action.onClicked.addListener((tab) => {
  console.log('Extension icon clicked on tab:', tab.url);
});

chrome.contextMenus.create({
  id: "generateCoverLetter",
  title: "Generate Cover Letter",
  contexts: ["selection", "page"]
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === "generateCoverLetter") {
    chrome.action.openPopup();
  }
});