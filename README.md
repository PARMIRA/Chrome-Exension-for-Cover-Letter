# AI Cover Letter Generator Chrome Extension

A Chrome extension that scrapes job descriptions and generates personalized cover letters using **Google's Gemini Flash AI API**.

---

## Features

- **Smart Job Scraping:** Automatically extracts job descriptions from LinkedIn, Indeed, Glassdoor, and more.  
- **AI-Powered Generation:** Creates tailored cover letters with Gemini Flash API.  
- **Customizable Tone:** Choose from Professional, Enthusiastic, Confident, Friendly, Formal, or Creative.  
- **Easy Copy:** One-click to copy your generated cover letter.  
- **Job-Specific:** Letters are tailored to each job posting.  

---

## Setup

1. **Get a Gemini API Key**  
   - Go to [Google AI Studio](https://ai.google/studio) → Sign in → Create API Key → Copy it.  

2. **Install the Extension**  
   - Download all extension files (`manifest.json`, `popup.html`, `popup.js`, `content.js`, `background.js`).  
   - Open Chrome → `chrome://extensions/` → Enable **Developer mode** → Click **Load unpacked** → Select the folder.  

3. **Configure the Extension**  
   - Click the extension icon (🤖) → Enter your API key and personal info → Choose your preferred tone.  

---

## How to Use

1. Open a job posting page on LinkedIn, Indeed, Glassdoor, or similar.  
2. Click the extension → `📄 Scrape Job Description`.  
3. Review and edit scraped content if needed.  
4. Click `✨ Generate Cover Letter`.  
5. Copy the result with `📋 Copy to Clipboard`.  

---

## Supported Job Sites

- LinkedIn Jobs  
- Indeed  
- Glassdoor  
- Monster  
- Company career pages  

---

## Customization

**Tone Options:** Professional | Enthusiastic | Confident | Friendly | Formal | Creative  

**Personal Info Suggestions:** Name, experience, key skills, achievements, education, industry expertise, certifications  

---

## Troubleshooting

- **Cannot scrape job description:** Ensure you are on a job posting page, refresh, or wait for dynamic content to load.  
- **API errors:** Check your Gemini API key, quota, and internet connection.  
- **Generic letters:** Add more details about yourself or job context.  
- **Extension not showing:** Make sure Developer mode is on and all files are in the same folder.  

---

## API Limits

- Free tier: 15 requests/minute, 1,500/day.  
- If limits are hit, wait a few minutes to continue.  

---

## Privacy & Security

- API key and personal info are stored locally in Chrome.  
- Job descriptions are processed temporarily; no data is stored.  

---

## File Structure

