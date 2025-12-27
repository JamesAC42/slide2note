require('dotenv').config();
const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const path = require('path');

const app = express();
const port = process.env.PORT || 3067;

// Initialize Gemini API
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'YOUR_API_KEY');

app.use(express.static('public'));
app.use(express.json({ limit: '20mb' }));

app.post('/api/generate-notes', async (req, res) => {
  try {
    const { image } = req.body;
    if (!image) {
      return res.status(400).json({ error: 'No image data provided' });
    }

    const model = genAI.getGenerativeModel({ model: 'gemini-3-flash-preview' });

    const prompt = `
      You are an expert at summarizing presentation slides and diagrams into high-quality study notes.
      Analyze the provided image and generate brief, information-dense notes.
      
      CORE INSTRUCTION:
      - Focus ONLY on the factual information, data, concepts, and relationships presented in the content.
      - DO NOT describe visual elements (e.g., "there is a blue box", "an arrow points to", "the image shows"). 
      - Instead of describing a diagram's layout, translate the relationships it represents into logical notes (e.g., "Process A leads to Process B").
      - Include every piece of relevant information found in the text or data of the slide.
      
      FORMATTING:
      - Format as a bulleted markdown string.
      - Use nested bullets for hierarchy and sub-points.
      - Be concise: use phrases rather than full sentences where possible.
      - ONLY output bulleted notes in markdown format. Do not include any introductory or concluding text.
    `;

    // The image data comes in as a base64 string: "data:image/png;base64,..."
    const parts = image.match(/^data:(image\/[a-z]+);base64,(.+)$/);
    if (!parts) {
      return res.status(400).json({ error: 'Invalid image format' });
    }
    const mimeType = parts[1];
    const base64Data = parts[2];

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: base64Data,
          mimeType: mimeType
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();

    res.json({ notes: text });
  } catch (error) {
    console.error('Error generating notes:', error);
    res.status(500).json({ error: 'Failed to generate notes' });
  }
});

app.listen(port, () => {
  console.log(`slide2note server running at http://localhost:${port}`);
});

