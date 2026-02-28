import { NextRequest, NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

function getEra(year: number): string {
  if (year < 1914) return 'Pre-War Era';
  if (year < 1919) return 'World War I';
  if (year < 1939) return 'Interwar Period';
  if (year < 1946) return 'World War II';
  if (year < 1960) return 'Post-War Era';
  if (year < 1975) return 'Vietnam War Era';
  if (year < 1991) return 'Cold War Era';
  if (year < 2001) return 'Post-Cold War Era';
  if (year < 2020) return 'Digital Age';
  return 'Modern Era';
}

function getFallbackNarrative(location: string, year: number, era: string): string {
  
  return `Imagine walking through ${location} in the year ${year}—the ${era}. The streets, the architecture, and the rhythm of daily life would have been distinctly different from today. This moment in history helped shape the place we know now. .`;
}

async function getZai(): Promise<Awaited<ReturnType<typeof ZAI.create>> | null> {
  try {
    return await ZAI.create();
  } catch {
    return null;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { location, year, action } = body;

    if (!location || !year) {
      return NextResponse.json(
        { error: 'Location and year are required' },
        { status: 400 }
      );
    }

    const yearNum = Number(year);
    const era = getEra(yearNum);
    const zai = await getZai();

    if (!zai) {
      console.warn('TimeWalk: ZAI SDK not configured (missing API key?). Using fallback.');
      const narrative = getFallbackNarrative(String(location), yearNum, era);
      if (action === 'narrative') return NextResponse.json({ narrative });
      if (action === 'scene') return NextResponse.json({ scene: '' });
      if (action === 'full') return NextResponse.json({ narrative, scene: '' });
    }

    if (action === 'narrative') {
      const narrative = await generateNarrative(zai!, location, yearNum);
      return NextResponse.json({ narrative });
    }

    if (action === 'scene') {
      const scene = await generateScene(zai!, location, yearNum);
      return NextResponse.json({ scene });
    }

    if (action === 'full') {
      try {
        const [narrative, scene] = await Promise.all([
          generateNarrative(zai!, location, yearNum),
          generateScene(zai!, location, yearNum),
        ]);
        return NextResponse.json({ narrative, scene });
      } catch (aiError) {
        console.warn('TimeWalk: AI generation failed, returning fallback.', aiError);
        const narrative = getFallbackNarrative(String(location), yearNum, era);
        return NextResponse.json({ narrative, scene: '' });
      }
    }

    return NextResponse.json(
      { error: 'Invalid action. Use "narrative", "scene", or "full"' },
      { status: 400 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Internal server error';
    console.error('TimeWalk API Error:', error);
    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}

async function generateNarrative(zai: Awaited<ReturnType<typeof ZAI.create>>, location: string, year: number): Promise<string> {
  const era = getEra(year);
  
  const prompt = `You are a masterful historical storyteller. Create an immersive, emotionally engaging narrative about "${location}" in the year ${year} (${era}).

Write a vivid 200-300 word narrative that transports the reader to this place and time. Include:

1. **The Scene**: Describe what this location looked like - architecture, streets, people, atmosphere
2. **Daily Life**: What were people doing? What sounds, smells, sights filled the air?
3. **Historical Context**: What major events or trends were shaping this place?
4. **Human Stories**: Include a small human detail - a moment, a person, an emotion

Make it feel ALIVE and PERSONAL, not academic. Use sensory details. Help the reader FEEL like they're walking through this moment in history.

Location: ${location}
Year: ${year}
Historical Era: ${era}

Write the narrative:`;

  const completion = await zai.chat.completions.create({
    messages: [
      {
        role: 'system',
        content: 'You are a brilliant historical narrator who brings the past to life with vivid, emotional storytelling.'
      },
      {
        role: 'user',
        content: prompt
      }
    ],
    temperature: 0.8,
    max_tokens: 500,
  });

  return completion.choices[0]?.message?.content || 'Unable to generate narrative';
}

async function generateScene(zai: Awaited<ReturnType<typeof ZAI.create>>, location: string, year: number): Promise<string> {
  const era = getEra(year);
  
  const imagePrompt = `A historically accurate, atmospheric scene of ${location} in ${year} during the ${era}. 

Show the authentic architecture, clothing, transportation, and daily life of this era. Include:
- Period-accurate buildings and streets
- People in authentic clothing of the ${year}s
- Transportation methods of the time
- Atmospheric lighting and mood
- Historical details and accuracy

Style: Cinematic, painterly, like a historical documentary or museum-quality illustration. Rich colors, detailed, immersive. Wide angle view showing the character of the place.`;

  const response = await zai.images.generations.create({
    prompt: imagePrompt,
    size: '1344x768',
  });

  return response.data[0]?.base64 || '';
}
