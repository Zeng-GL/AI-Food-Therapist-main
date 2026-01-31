import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const imageFile = formData.get('image') as File;

    if (!imageFile) {
      return NextResponse.json(
        { error: 'No image provided', error_code: 'INVALID_IMAGE', message: 'Please provide an image file' },
        { status: 400 }
      );
    }

    // 這裡應該轉發到 Python Backend
    const pythonApiUrl = process.env.PYTHON_API_URL;
    
    if (!pythonApiUrl) {
      return NextResponse.json(
        { error: 'Backend not configured', error_code: 'API_ERROR', message: 'Backend API URL is not configured' },
        { status: 500 }
      );
    }

    // 轉發請求到 Python Backend
    const pythonFormData = new FormData();
    pythonFormData.append('image', imageFile);

    const response = await fetch(`${pythonApiUrl}/analyze`, {
      method: 'POST',
      body: pythonFormData,
      headers: {
        ...(process.env.PYTHON_API_KEY && {
          'Authorization': `Bearer ${process.env.PYTHON_API_KEY}`,
        }),
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({
        error: 'Backend error',
        error_code: 'API_ERROR',
        message: 'Failed to analyze image',
      }));
      
      return NextResponse.json(error, { status: response.status });
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Analyze API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', error_code: 'API_ERROR', message: 'An unexpected error occurred' },
      { status: 500 }
    );
  }
}

