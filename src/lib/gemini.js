import { GoogleGenerativeAI } from '@google/generative-ai';
import fs from 'fs/promises';
import path from 'path';

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Sanitize file/folder names to prevent injection
function sanitizeName(name) {
  return name.replace(/[^a-zA-Z0-9\-_.\/]/g, '');
}

// Parse Gemini's response into { filename: content }
function parseGeneratedFiles(text) {
  const files = {};
  const blocks = text.split('```').filter(Boolean);

  for (const block of blocks) {
    const [firstLine, ...rest] = block.split('\n');
    const fileName = sanitizeName(firstLine.trim());
    const content = rest.join('\n');

    if (fileName && content) {
      files[fileName] = content;
    }
  }
  return files;
}

/**
 * Generate code & create folders/files using fs
 * @param {string} prompt - User's code prompt
 * @param {string} baseDir - Base directory to store generated files (default: ./files)
 * @returns {Promise<string>} - Path to the generated project folder
 */
export async function generateAndSaveCode(prompt, baseDir = path.join(process.cwd(), 'files')) {
  if (!prompt?.trim()) throw new Error('Prompt cannot be empty.');

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash-latest' });

const fullPrompt = `
You are a senior web developer. Create the application described below using **only HTML, CSS, and JavaScript**.

"${prompt}"

🎯 Requirements:
- The application must be fully functional and runnable in the browser.
- Ensure the layout is responsive — it must work well on both desktop and mobile.
- Use a modern, clean UI with intuitive UX and CSS transitions or animations for interactivity.
- Do NOT use any external libraries, frameworks, or CDNs — only pure/vanilla HTML, CSS, and JS.

📁 FORMAT INSTRUCTIONS:
- Return each file in its own fenced code block in the following format:
\`\`\`folder/filename.extension
// file contents here
\`\`\`

⚠️ Do NOT include any explanations or extra text. Only return code blocks.
`;

  const result = await model.generateContent(fullPrompt);
  const text = result.response.text();

  console.log('🛠️ Gemini raw output:\n', text);

  const generatedFiles = parseGeneratedFiles(text);

  const folderName = sanitizeName(prompt.split(' ').slice(0, 3).join('-').toLowerCase()) || 'project';
  const projectPath = path.join(baseDir, folderName);

  // Create project root folder
  await fs.mkdir(projectPath, { recursive: true });

  // Create each file and its directories
  for (const [relativePath, content] of Object.entries(generatedFiles)) {
    const filePath = path.join(projectPath, relativePath);
    const dirPath = path.dirname(filePath);

    console.log(`📁 Creating directory: ${dirPath}`);
    await fs.mkdir(dirPath, { recursive: true });

    console.log(`📝 Writing file: ${filePath}`);
    await fs.writeFile(filePath, content, 'utf8');
  }

  console.log(`✅ Project created at: ${projectPath}`);
  return projectPath;
}
