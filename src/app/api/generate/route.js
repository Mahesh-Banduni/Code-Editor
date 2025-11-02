import { generateAndSaveCode } from '@/lib/gemini';

export async function POST(request) {
  try {
    const { prompt } = await request.json();

    if (!prompt?.trim()) {
      return Response.json(
        { success: false, error: 'Prompt is required' },
        { status: 400 }
      );
    }

    // The lib handles folder creation, code generation, and file saving
    const projectPath = await generateAndSaveCode(prompt);

    return Response.json({
      success: true,
      message: `Project generated successfully at ${projectPath}`,
      projectPath,
    });
  } catch (error) {
    console.error('Generation Error:', error);
    return Response.json(
      {
        success: false,
        error: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      },
      { status: 500 }
    );
  }
}
