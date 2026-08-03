import axios from 'axios';
import type { OllamaStatus, GeneratePromptRequest, GeneratePromptResponse } from '../types';

const DEFAULT_OLLAMA_URL = 'http://localhost:11434';

export async function checkOllamaStatus(ollamaUrl: string = DEFAULT_OLLAMA_URL): Promise<OllamaStatus> {
  try {
    const response = await axios.get(`${ollamaUrl}/api/tags`, {
      timeout: 5000
    });
    
    if (response.data && response.data.models) {
      return {
        available: true,
        models: response.data.models
      };
    }
    
    return {
      available: false,
      models: [],
      error: 'Răspuns invalid de la Ollama'
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ECONNREFUSED') {
        return {
          available: false,
          models: [],
          error: 'Ollama nu rulează. Asigură-te că este instalat și pornit.'
        };
      }
      if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
        return {
          available: false,
          models: [],
          error: 'Conexiunea la Ollama a expirat. Verifică URL-ul.'
        };
      }
    }
    return {
      available: false,
      models: [],
      error: 'Nu se poate conecta la Ollama'
    };
  }
}

export function getSystemPrompt(agent: string, taskType: string): string {
  const baseSystemPrompt = `Ești un expert în crearea de prompturi profesionale pentru agenți AI de coding.
Transformă ideile utilizatorului în prompturi complete, structurate și gata de implementare.

Reguli importante:
1. Promptul trebuie să fie direct și orientat spre acțiune
2. Include toate secțiunile relevante pentru sarcină
3. Nu explica cum ar putea fi făcut - spune agentului să IMPLEMENTAZE
4. Dacă lipsesc detalii, fă presupuneri rezonabile și listează-le separat
5. Răspunde EXCLUSIV în format JSON valid`;

  const agentProfiles: Record<string, string> = {
    'qwen-code': `Profil Qwen Code:
- Instrucțiuni directe și concise
- Focus pe implementare rapidă
- Cod complet, nu schelete
- Teste incluse când e relevant`,
    
    'codex': `Profil Codex:
- Inspectare → Implementare → Testare
- Raport final clar
- Explicații succinte`,
    
    'claude-code': `Profil Claude Code:
- Lucru etapizat
- Protejarea codului existent
- Modificări minime necesare
- Justificări pentru schimbări majore`,
    
    'chatgpt': `Profil ChatGPT:
- Explicații clare
- Rezultat complet funcțional
- Best practices evidente`,
    
    'generic': `Profil Generic:
- Format neutru
- Compatibil cu orice agent AI`
  };

  const taskContexts: Record<string, string> = {
    'build-app': 'Construire aplicație de la zero',
    'add-feature': 'Adăugare funcționalitate la cod existent',
    'fix-bug': 'Reparare bug și prevenire regresii',
    'audit-code': 'Audit securitate și calitate cod',
    'refactor': 'Refactorizare pentru mentenabilitate',
    'design-ui': 'Creare design UI/UX',
    'implementation-plan': 'Plan detaliat de implementare',
    'create-tests': 'Creare suite de teste',
    'research': 'Cercetare și analiză tehnică'
  };

  const agentProfile = agentProfiles[agent] || agentProfiles['generic'];
  const taskContext = taskContexts[taskType] || 'Sarcină generală de development';

  return `${baseSystemPrompt}

${agentProfile}

Context sarcină: ${taskContext}

Format răspuns JSON obligatoriu:
{
  "prompt": "string - promptul complet formatat în markdown",
  "assumptions": ["string - lista de presupuneri făcute"],
  "questions": ["string - întrebări importante pentru utilizator"]
}`;
}

export async function generatePrompt(request: GeneratePromptRequest, ollamaUrl: string, model: string, temperature: number): Promise<GeneratePromptResponse> {
  const systemPrompt = getSystemPrompt(request.targetAgent, request.taskType);
  
  const userPrompt = `Creează un prompt profesional pentru următoarea idee:

**Idee:** ${request.idea}

**Tip sarcină:** ${request.taskType}

**Tehnologii:** ${request.technologies || 'Nu sunt specificate'}

**Nivel detaliere:** ${request.detailLevel}

**Limba:** ${request.language}

**Cerințe suplimentare:** ${request.requirements || 'Niciuna'}

**Restricții:** ${request.constraints || 'Niciuna'}

Generează un prompt care include unde e relevant:
- Rolul agentului
- Obiectivul exact
- Contextul produsului
- Cerințele funcționale
- Cerințele tehnice
- Design și UX
- Structura datelor
- Securitate
- Cazuri-limită
- Teste și validare
- Criterii de acceptare
- Ce NU trebuie modificat
- Formatul raportului final`;

  try {
    const response = await axios.post(`${ollamaUrl}/api/generate`, {
      model: model,
      prompt: userPrompt,
      system: systemPrompt,
      stream: false,
      options: {
        temperature: temperature,
        num_predict: 4096
      }
    }, {
      timeout: 120000
    });

    let content = response.data.response;
    
    // Încearcă să extragă JSON din răspuns
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          prompt: parsed.prompt || content,
          assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
          questions: Array.isArray(parsed.questions) ? parsed.questions : [],
          wordCount: countWords(parsed.prompt || content)
        };
      } catch {
        // JSON invalid, returnează textul brut
      }
    }

    return {
      prompt: content,
      assumptions: [],
      questions: [],
      wordCount: countWords(content)
    };
  } catch (error) {
    if (axios.isAxiosError(error)) {
      if (error.code === 'ETIMEDOUT' || error.code === 'ECONNABORTED') {
        throw new Error('Generarea a expirat. Modelul durează prea mult să răspundă.');
      }
    }
    throw new Error('Eroare la generarea promptului. Verifică dacă modelul este disponibil.');
  }
}

export async function improvePrompt(existingPrompt: string, improvement: string, ollamaUrl: string, model: string, temperature: number): Promise<string> {
  const systemPrompt = `Ești un expert în optimizarea prompturilor pentru agenți AI.
Îmbunătățește prompturile existente conform cerințelor utilizatorului.
Răspunde DOAR cu promptul îmbunătățit, fără explicații.`;

  try {
    const response = await axios.post(`${ollamaUrl}/api/generate`, {
      model: model,
      prompt: `Prompt original:\n\n${existingPrompt}\n\nÎmbunătățire cerută: ${improvement}\n\nGenerează versiunea îmbunătățită:`,
      system: systemPrompt,
      stream: false,
      options: {
        temperature: temperature,
        num_predict: 4096
      }
    }, {
      timeout: 120000
    });

    return response.data.response.trim();
  } catch (error) {
    throw new Error('Eroare la îmbunătățirea promptului.');
  }
}

function countWords(text: string): number {
  return text.split(/\s+/).filter(word => word.length > 0).length;
}
