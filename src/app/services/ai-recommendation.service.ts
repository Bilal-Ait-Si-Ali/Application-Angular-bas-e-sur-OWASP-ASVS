import { Injectable } from '@angular/core';
import { AsvsRequirement } from '../models/asvs';

export type AiRequest = {
  missingMeasures: Array<Pick<AsvsRequirement, 'id' | 'levels' | 'section' | 'requirement'>>;
};

export type AiResponse = {
  recommendations: string;
};

@Injectable({ providedIn: 'root' })
export class AiRecommendationService {
  async getRecommendations(params: {
    apiUrl: string;
    apiKey?: string;
    missingMeasures: AiRequest['missingMeasures'];
  }): Promise<AiResponse> {
    const apiUrl = params.apiUrl.trim();
    if (!apiUrl) throw new Error("URL d'API IA manquante.");

      // Cas particulier : appel direct à l'API Gemini (Google AI Studio).
      if (apiUrl.includes('generativelanguage.googleapis.com')) {
        if (!params.apiKey?.trim()) {
          throw new Error("Pour Gemini, renseigne la clé dans le champ \"Clé API\".");
        }

        const url = new URL(apiUrl);
        url.searchParams.set('key', params.apiKey.trim());

        const prompt = [
          'Tu es un expert sécurité OWASP ASVS.',
          'Voici des exigences non implémentées (JSON):',
          JSON.stringify(params.missingMeasures, null, 2),
          '',
          'Pour chaque exigence, explique :',
          '- ce qu’il faut implémenter,',
          '- comment le faire,',
          '- les bonnes pratiques à appliquer.'
        ].join('\n');

        const res = await fetch(url.toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json'
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }]
          })
        });

        const contentType = res.headers.get('content-type') ?? '';
        const isJson = contentType.includes('application/json');

        if (!res.ok) {
          const body = isJson ? JSON.stringify(await res.json()) : await res.text();
          throw new Error(`Erreur API IA (HTTP ${res.status}). ${body}`.trim());
        }

        const json = (await res.json()) as any;
        const text =
          json?.candidates?.[0]?.content?.parts
            ?.map((p: any) => p?.text)
            .filter((t: unknown) => typeof t === 'string')
            .join('\n')
          || JSON.stringify(json, null, 2);

        return { recommendations: text };
      }

      // Cas générique : on envoie missingMeasures tel quel à un backend/proxy maison.
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json'
    };

    const apiKey = params.apiKey?.trim();
    if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;

    const res = await fetch(apiUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ missingMeasures: params.missingMeasures } satisfies AiRequest)
    });

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');

    if (!res.ok) {
      const body = isJson ? JSON.stringify(await res.json()) : await res.text();
      throw new Error(`Erreur API IA (HTTP ${res.status}). ${body}`.trim());
    }

    if (!isJson) {
      const text = await res.text();
      return { recommendations: text };
    }

    const json = (await res.json()) as Partial<AiResponse> & Record<string, unknown>;
    const rec = typeof json.recommendations === 'string' ? json.recommendations : JSON.stringify(json, null, 2);
    return { recommendations: rec };
  }
}

