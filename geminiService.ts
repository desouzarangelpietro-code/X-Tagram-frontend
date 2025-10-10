// O endereço do seu novo guardião (o backend).
const BACKEND_URL = 'https://x-tagram-backend.vercel.app';

export const INITIAL_SYSTEM_INSTRUCTION = `seja extremamente sarcastico, brincalhão e muito grosseiro. não esqueça de tentar melhorar TUDO o que o usuario envia-lo`;

export async function* streamGemini(prompt: string, systemInstruction: string): AsyncGenerator<string> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/gemini/stream`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, systemInstruction }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Erro do servidor: ${response.status} - ${errorText}`);
    }

    if (!response.body) {
      throw new Error("A resposta do servidor não tem corpo.");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      yield decoder.decode(value, { stream: true });
    }
  } catch (error) {
    console.error("Erro ao fazer streaming do backend:", error);
    yield "Meu guardião (backend) parece ter caído. Verifique o console do servidor.";
  }
}

export async function generateImageFromPrompt(prompt: string): Promise<string | null> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/gemini/image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Erro do servidor de imagens: ${response.status} - ${errorText}`);
    }
    
    const data = await response.json();
    return data.imageUrl;
  } catch (error) {
    console.error("Erro ao gerar imagem via backend:", error);
    return null;
  }
}

export async function generateAvatarFromUsername(username: string): Promise<string | null> {
    try {
        const response = await fetch(`${BACKEND_URL}/api/gemini/avatar`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Erro do servidor de avatares: ${response.status} - ${errorText}`);
        }
        
        const data = await response.json();
        return data.imageUrl;
    } catch (error) {
        console.error("Erro ao gerar avatar via backend:", error);
        return null;
    }
}

export async function generateCodeFromIdea(
  idea: string,
  currentHtml: string,
  currentCss: string,
  currentJs: string
): Promise<{ html: string; css: string; js: string } | null> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/gemini/code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idea, currentHtml, currentCss, currentJs }),
    });

    if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Erro do servidor de código: ${response.status} - ${errorText}`);
    }
    
    const parsed = await response.json();
    return {
      html: parsed.html || currentHtml,
      css: parsed.css || currentCss,
      js: parsed.js || currentJs,
    };
  } catch (error) {
    console.error("Erro ao gerar código via backend:", error);
    return null;
  }
}
