import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { createClient } from '../../../../lib/supabase/server';
import { isMockMode, isSupabaseConfigured } from '../../../../lib/env';

export async function POST(request: NextRequest) {
  try {
    if (!isMockMode()) {
      if (!isSupabaseConfigured()) {
        return NextResponse.json(
          { error: 'Konfigurasi autentikasi server belum siap.' },
          { status: 503 }
        );
      }

      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return NextResponse.json(
          { error: 'Sesi login tidak valid. Silakan login kembali.' },
          { status: 401 }
        );
      }
    }

    const body = await request.json();
    const name = typeof body?.name === 'string' ? body.name.trim() : '';
    const category = typeof body?.category === 'string' ? body.category.trim() : '';

    if (!name) {
      return NextResponse.json(
        { error: 'Nama produk wajib diisi terlebih dahulu.' },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'API Key Gemini belum dikonfigurasi di server.' },
        { status: 503 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `Buatlah deskripsi produk yang sangat persuasif, singkat, dan menarik untuk jualan di WhatsApp. Nama produk adalah: "${name}". Kategori: "${category || 'Umum'}". Fokus pada manfaat untuk pembeli. Gunakan bahasa Indonesia yang ramah dan natural untuk jualan online. Maksimal 3-4 kalimat.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    return NextResponse.json({ description: text.trim() });
  } catch (err: any) {
    console.error('AI Description Error:', err);
    return NextResponse.json(
      { error: err?.message || 'Gagal menghasilkan deskripsi dengan AI.' },
      { status: 500 }
    );
  }
}
