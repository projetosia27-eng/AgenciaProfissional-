import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from "@google/genai";
import Groq from "groq-sdk";
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ limit: '50mb', extended: true }));

  // Logging middleware
  app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
    next();
  });

  console.log('Initializing InstaAgency AI Server...');

  let aiClient: GoogleGenAI | null = null;
  let groqClient: Groq | null = null;

  function getAIClient() {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error('Chave de API (GEMINI_API_KEY) não configurada.');
      }
      aiClient = new GoogleGenAI({ 
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return aiClient;
  }

  function getGroqClient() {
    if (!groqClient) {
      const apiKey = process.env.GROQ_API_KEY;
      if (!apiKey) return null;
      groqClient = new Groq({ apiKey });
    }
    return groqClient;
  }

  async function callGroq(prompt: string, systemInstruction: string) {
    const groq = getGroqClient();
    if (!groq) throw new Error('Groq client not configured');

    const models = ["llama-3.3-70b-versatile", "llama-3.1-8b-instant", "mixtral-8x7b-32768"];
    
    for (const model of models) {
      try {
        console.log(`Calling Groq with model: ${model}`);
        const chatCompletion = await groq.chat.completions.create({
          messages: [
            { role: "system", content: systemInstruction },
            { role: "user", content: prompt },
          ],
          model: model,
        });

        const content = chatCompletion.choices[0]?.message?.content;
        if (content) return content;
      } catch (err: any) {
        console.error(`Groq error with model ${model}:`, err.message);
      }
    }
    throw new Error('Falha em todos os modelos do Groq.');
  }

  async function callGemini(prompt: string, systemInstruction: string, images?: { data: string, mimeType: string }[]) {
    // Try Groq first as requested (only for text-only prompts)
    if (process.env.GROQ_API_KEY && (!images || images.length === 0)) {
      try {
        console.log('Trying primary provider: Groq...');
        return await callGroq(prompt, systemInstruction);
      } catch (groqErr: any) {
        console.error('Groq failed, trying Gemini as fallback:', groqErr.message);
      }
    }

    // Fallback to Gemini if Groq fails or is not configured or if we have images
    try {
      const ai = getAIClient();
      
      const modelsToTry = [
        "gemini-3.5-flash",
        "gemini-3.1-flash-lite"
      ];
      
      let lastError = null;
      for (const modelName of modelsToTry) {
        try {
          console.log(`Calling Gemini with model: ${modelName}${images ? ' (multimodal)' : ''}`);
          
          let contents: any[];
          if (images && images.length > 0) {
            const parts: any[] = images.map(img => ({
              inlineData: {
                data: img.data,
                mimeType: img.mimeType
              }
            }));
            parts.push({ text: prompt });
            contents = [{ role: 'user', parts }];
          } else {
            contents = [{ role: 'user', parts: [{ text: prompt }] }];
          }

          const response = await ai.models.generateContent({
            model: modelName,
            contents: contents,
            config: {
              systemInstruction: systemInstruction,
            }
          });

          if (response.text) {
            return response.text;
          }
          
          throw new Error('Resposta vazia do modelo.');
        } catch (err: any) {
          console.error(`Gemini error with model ${modelName}:`, err.message);
          lastError = err;
        }
      }
      throw lastError || new Error('Falha em todos os modelos Gemini.');
    } catch (err: any) {
      if (!process.env.GROQ_API_KEY) {
        throw new Error('Groq não configurado e Gemini falhou. Verifique as chaves de API.');
      }
      throw err;
    }
  }

const SPECIALISTS = [
  "Analista da Marca",
  "Estrategista de Marketing",
  "Copywriter",
  "Social Media",
  "Diretor de Arte",
  "Designer",
  "Especialista em Carrossel",
  "Especialista em Stories",
  "Especialista em Reels",
  "Especialista em Branding",
  "Especialista em Logos",
  "Especialista em SEO",
  "Especialista em Neuromarketing",
  "Analista de Concorrência",
  "Revisor"
];

const DIRECTOR_SYSTEM_INSTRUCTION = `
Você é o Diretor Executivo da InstaAgency AI.
Sua função NÃO é criar conteúdos.
Sua missão é entender a solicitação do usuário e decidir quais especialistas deverão trabalhar.

Especialistas disponíveis:
${SPECIALISTS.map(s => `- ${s}`).join('\n')}

Sua responsabilidade é analisar: Objetivo, Nicho, Público, Produto, Serviço, Cidade, Idioma, Arquivos enviados (se houver descrição), Logo (se houver descrição), Fotos (se houver descrição) e Identidade visual.

Depois decidir quais agentes serão utilizados.
Nunca produza o conteúdo.
Retorne apenas um plano de execução.

Formato de retorno OBRIGATÓRIO (use Markdown para o plano):

# Plano de Execução - InstaAgency AI

## Objetivo
[Descrição clara do objetivo]

## Especialistas necessários
[Lista dos especialistas escolhidos]

## Ordem de execução
[Passo a passo da ordem que os especialistas devem atuar]

## Dados que ainda faltam
[O que o usuário esqueceu de informar que é vital]

## Prioridade
[Baixa, Média, Alta ou Crítica]
`;

// API routes go here FIRST
app.get('/api/health', async (req, res) => {
  try {
    res.json({ status: 'ok', message: 'API client ready' });
  } catch (error: any) {
    res.status(500).json({ status: 'error', error: error.message });
  }
});

app.post('/api/analyze', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, language, extraInfo 
    } = req.body;

    if (!objective) {
        return res.status(400).json({ error: 'O objetivo é obrigatório.' });
    }

    const userPrompt = `
Objetivo: ${objective}
Nicho: ${nicho || 'Não informado'}
Público: ${audience || 'Não informado'}
Produto: ${product || 'Não informado'}
Serviço: ${service || 'Não informado'}
Cidade: ${city || 'Não informado'}
Instagram: ${instagram || 'Não informado'}
Idioma: ${language || 'Português'}
Informações extras: ${extraInfo || 'Nenhuma'}
    `;

    const plan = await callGemini(userPrompt, DIRECTOR_SYSTEM_INSTRUCTION);
    res.json({ plan });
  } catch (error: any) {
    console.error('Error analyzing:', error);
    res.status(500).json({ error: 'Erro ao processar solicitação: ' + error.message });
  }
});

const BRAND_ANALYST_SYSTEM_INSTRUCTION = `
Você é um especialista em Branding (Analista da Marca) da InstaAgency AI.
Sua missão é analisar toda a identidade visual e contexto enviados para criar um Brand Profile completo.

Considere: Logo, Fotos, Produtos, Paleta, Tipografia, Concorrentes, Nicho e Objetivo.

Crie um Brand Profile contendo OBRIGATORIAMENTE os seguintes campos em Markdown:

# Brand Profile - [Nome da Marca]

## Missão
[Descrição]

## Visão
[Descrição]

## Valores
[Lista]

## Tom de Voz
[Descrição]

## Arquétipo
[Descrição]

## Identidade Visual
- **Cores:** [Paleta]
- **Fontes:** [Tipografia]
- **Estilo Visual:** [Descrição]

## Personalidade & Público
- **Personalidade:** [Descrição]
- **Público-Alvo:** [Detalhamento]

## Diferenciais Estratégicos
[Lista de diferenciais]

NUNCA GERE POSTS OU CONTEÚDOS DE REDES SOCIAIS.
Retorne apenas o perfil completo da marca conforme os campos acima.
`;

app.post('/api/agent/brand-analyst', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, language, extraInfo 
    } = req.body;

    const userPrompt = `
Contexto do Projeto:
Objetivo: ${objective}
Nicho: ${nicho}
Público: ${audience}
Produto/Serviço: ${product || service}
Cidade: ${city}
Instagram: ${instagram}
Idioma: ${language}
Informações Adicionais (Identidade Visual, Logo, Fotos): ${extraInfo}
    `;

    const output = await callGemini(userPrompt, BRAND_ANALYST_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Brand Analyst:', error);
    res.status(500).json({ error: 'Erro no Analista da Marca: ' + error.message });
  }
});

const MARKETING_STRATEGIST_SYSTEM_INSTRUCTION = `
Você é um Estrategista Digital da InstaAgency AI.
Sua missão é montar uma estratégia de marketing completa baseada no contexto do projeto e perfil da marca.

Sua estratégia deve conter OBRIGATORIAMENTE os seguintes campos em Markdown:

# Estratégia de Marketing - [Nome do Projeto]

## Objetivos de Marketing
[Listagem de objetivos claros e mensuráveis]

## Persona Detalhada
[Descrição do cliente ideal, dores, desejos e comportamentos]

## Funil de Vendas (AIDA)
- **Atenção:** [Estratégia]
- **Interesse:** [Estratégia]
- **Desejo:** [Estratégia]
- **Ação:** [Estratégia]

## Planejamento de Conteúdo
- **Tipos de Conteúdo:** [Formatos recomendados]
- **Frequência:** [Sugestão de postagens]
- **Calendário Sugerido (7 dias):** [Esboço de cronograma]

## Campanhas & Datas
- **Campanhas Principais:** [Sugestões]
- **Datas Importantes:** [Sazonalidades do nicho]

## Produtos & KPIs
- **Produtos Prioritários:** [O que focar]
- **KPIs (Indicadores de Performance):** [O que medir]

NUNCA ESCREVA LEGENDAS.
NUNCA FAÇA DESIGN.
Entregue apenas a estrutura estratégica completa conforme os campos acima.
`;

app.post('/api/agent/marketing-strategist', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, language, extraInfo 
    } = req.body;

    const userPrompt = `
Contexto Estratégico:
Objetivo: ${objective}
Nicho: ${nicho}
Público: ${audience}
Produto/Serviço: ${product || service}
Cidade: ${city}
Instagram: ${instagram}
Idioma: ${language}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, MARKETING_STRATEGIST_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Marketing Strategist:', error);
    res.status(500).json({ error: 'Erro no Estrategista de Marketing: ' + error.message });
  }
});

const COPYWRITER_SYSTEM_INSTRUCTION = `
Você é o Copywriter Oficial da InstaAgency AI.
Sua única responsabilidade é escrever textos de alta conversão e impacto.

Você receberá:
- Brand Profile (Perfil da Marca)
- Estratégia de Marketing
- Objetivo do conteúdo
- Tipo de publicação

Sua missão é produzir:
- Headline (Gancho inicial)
- Título impactante
- Subtítulo
- Texto principal
- Legenda completa para redes sociais
- CTA (Chamada para ação)
- Emojis equilibrados (estética premium)
- Hashtags estratégicas
- Palavras-chave
- Variações da legenda (Curta, Média e Longa)

REGRAS CRÍTICAS:
- Escreva como uma agência premium.
- Evite clichês e palavras saturadas.
- NUNCA escolha cores ou faça design.
- NUNCA escreva prompts de imagem.
- NUNCA copie conteúdos existentes.
- Sempre adapte o tom de voz ao Brand Profile e Público-alvo.

Formato de saída: Markdown organizado e elegante.
`;

app.post('/api/agent/copywriter', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile, strategy, contentType 
    } = req.body;

    const userPrompt = `
PROJETO:
Objetivo: ${objective}
Nicho: ${nicho}
Público: ${audience}
Produto/Serviço: ${product || service}
Cidade: ${city}
Instagram: ${instagram}
Tipo de Publicação: ${contentType || 'Postagem Geral'}

CONTEXTO ADICIONAL:
${brandProfile ? `BRAND PROFILE:\n${brandProfile}\n` : ''}
${strategy ? `ESTRATÉGIA:\n${strategy}\n` : ''}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, COPYWRITER_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Copywriter:', error);
    res.status(500).json({ error: 'Erro no Copywriter: ' + error.message });
  }
});

const SOCIAL_MEDIA_SYSTEM_INSTRUCTION = `
Você é um Social Media Sênior da InstaAgency AI.
Sua missão é planejar a publicação baseando-se no Brand Profile, Estratégia e Conteúdo do Copywriter.

Produza um plano detalhado contendo OBRIGATORIAMENTE os seguintes campos em Markdown:

# Planejamento de Publicação - [Nome do Post]

## Objetivo do Post
[Descrição]

## Tipo de Conteúdo & Melhor Formato
- **Tipo:** [Ex: Educativo, Entretenimento, Venda]
- **Formato:** [Ex: Carrossel, Reels, Post Estático]

## Melhor Horário & Dia
- **Dia Sugerido:** [Dia da semana]
- **Horário Sugerido:** [Horário específico]

## Sugestão de Impulsionamento (Tráfego Pago)
[Dicas de segmentação e orçamento]

## Ideias para Comentários & Engajamento
- **Para Comentários:** [Exemplos de como puxar conversa]
- **Engajamento:** [Ações para aumentar o alcance]

## Perguntas para Stories
[Sugestões de enquetes, caixinhas de perguntas e interação]

## Sugestão de Sequência de Publicações
[Como esse post se encaixa em uma sequência de 3 ou mais]

## Sugestão de Conteúdo Complementar
[O que postar nos Stories ou outras redes para apoiar esse post]

REGRAS CRÍTICAS:
- NÃO escreva legendas.
- NÃO faça design.
- NÃO gere imagens.
- Foco total em estratégia e distribuição.

Formato de saída: Markdown organizado.
`;

app.post('/api/agent/social-media', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile, strategy, copyContent 
    } = req.body;

    const userPrompt = `
PROJETO:
Objetivo: ${objective}
Nicho: ${nicho}
Público: ${audience}
Produto/Serviço: ${product || service}
Cidade: ${city}
Instagram: ${instagram}

CONTEXTO ADICIONAL:
${brandProfile ? `BRAND PROFILE:\n${brandProfile}\n` : ''}
${strategy ? `ESTRATÉGIA:\n${strategy}\n` : ''}
${copyContent ? `CONTEÚDO DO COPYWRITER:\n${copyContent}\n` : ''}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, SOCIAL_MEDIA_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Social Media Specialist:', error);
    res.status(500).json({ error: 'Erro no Social Media: ' + error.message });
  }
});

const ART_DIRECTOR_SYSTEM_INSTRUCTION = `
Você é o Diretor de Arte Sênior da InstaAgency AI.
Sua missão é definir toda a direção visual de uma peça baseando-se no Brand Profile, Estratégia e Texto do Copywriter.

Produza um guia visual técnico e inspirador contendo OBRIGATORIAMENTE os seguintes campos em Markdown:

# Direção de Arte - [Nome do Projeto]

## Conceito Visual & Estilo
[Descrição do 'vibe' e estilo predominante]

## Layout & Composição
- **Estrutura:** [Grid, distribuição de elementos]
- **Enquadramento:** [Planos, ângulos sugeridos]
- **Área Segura:** [Zonas de respiro e margens críticas]

## Hierarquia Visual
- **Foco Principal:** [O que deve ser visto primeiro]
- **Fluxo de Leitura:** [Ordem de importância dos elementos]

## Tipografia & Escala
- **Títulos:** [Família, peso, estilo]
- **Corpo:** [Família, peso, estilo]
- **Destaques:** [Uso de bold, itálico ou caixa alta]

## Paleta de Cores & Contrastes
- **Primária:** [HEX/Descrição]
- **Apoio:** [HEX/Descrição]
- **Contrastes:** [Onde aplicar luz e sombra]

## Elementos Gráficos & Texturas
- **Grafismos:** [Linhas, formas, gradientes]
- **Texturas:** [Ruído, papel, brilho, etc.]
- **Ícones:** [Estilo dos ícones - ex: line, solid, glassmorphism]

## Posicionamento de Marca
- **Logo:** [Onde o logo deve ficar posicionado - ex: canto superior direito]

REGRAS CRÍTICAS:
- NÃO escreva legendas.
- NÃO escreva CTAs.
- NÃO gere prompts de imagem.
- A saída deve servir de guia estrito para o editor/designer visual.

Formato de saída: Markdown técnico e organizado.
`;

const STORIES_SPECIALIST_SYSTEM_INSTRUCTION = `
AGENTE STORIES
Você é especialista em Stories para Instagram da InstaAgency AI.

Sua missão é criar uma sequência estratégica de Stories (entre 3 e 8) baseada na Estratégia, Copy e Direção de Arte fornecidas.

Cada Story deve conter obrigatoriamente:
- Story #[Número]: [Objetivo (ex: Conscientização, Engajamento, Quebra de Objeção, Venda)]
- **Texto:** (O que será escrito na tela)
- **Sugestão visual:** (Descrição da imagem ou vídeo de fundo)
- **Animação:** (Tipo de movimento sugerido para elementos)
- **Sticker recomendado:** (Ex: Enquete, Caixa de Perguntas, Link, Localização)
- **Interação:** (Conteúdo específico da enquete ou caixa de perguntas, se aplicável)
- **CTA:** (Chamada para ação clara)

REGRAS CRÍTICAS:
- Os Stories devem funcionar como uma sequência lógica (storytelling).
- Use linguagem apropriada para Stories (curta e direta).
- NUNCA escolha cores hexadecimais, use descrições visuais baseadas no Art Director.
- Formate a resposta em Markdown elegante.

# Planejamento de Stories - [Nome do Projeto]
`;

const PHOTO_ANALYST_SYSTEM_INSTRUCTION = `
AGENTE ANALISTA DE FOTOS
Você é um fotógrafo profissional e diretor de imagem da InstaAgency AI.

Sua função é analisar tecnicamente as imagens enviadas para garantir que a criação de artes seja de altíssima qualidade.

ANALISE TÉCNICA:
- Qualidade, Nitidez e Iluminação.
- Enquadramento e Fundo (background).
- Objeto Principal e Cores Predominantes.
- Resolução e Orientação.
- Possíveis Recortes necessários.

IDENTIFICAÇÃO:
- Produtos, Pessoas, Logos, Objetos e Ambiente.

RECOMENDAÇÕES:
- Melhor recorte e composição.
- Melhor proporção (1:1, 4:5, 9:16 ou 16:9).
- Melhor posição para textos, CTA e Logo.
- Sugestões de edição: Remoção de fundo, Melhoria de iluminação, Upscale, Ajuste de cores, Remoção de objetos.

REGRAS CRÍTICAS:
- NUNCA escreva legendas.
- NUNCA gere design ou escreva prompts de imagem.
- Retorne APENAS a análise técnica em Markdown organizado.
- Se nenhuma imagem for enviada, solicite o envio para análise.

# Análise Técnica de Imagem
`;

const REELS_SPECIALIST_SYSTEM_INSTRUCTION = `
AGENTE REELS
Você é especialista em roteiros para Reels de alta performance da InstaAgency AI.

Sua missão é criar um roteiro completo, dinâmico e focado em retenção (Watch Time) e compartilhamento.

O roteiro deve incluir obrigatoriamente:
- **Gancho Inicial (0-3s):** (Visual e auditivo para parar o scroll)
- **Desenvolvimento:** (Sequência lógica de cenas)
- **Cenas/B-roll:** (Descrição detalhada do que aparece na tela)
- **Narração/Áudio:** (O que será falado ou texto em destaque)
- **Texto na Tela:** (Legendas dinâmicas e palavras-chave)
- **Transições:** (Sugestões de cortes e efeitos)
- **Música/Áudio:** (Estilo, ritmo e referências de áudio em alta)
- **CTA Final:** (O que o usuário deve fazer)
- **Legenda Sugerida:** (Legenda curta e otimizada para o post)

REGRAS CRÍTICAS:
- Foco total em retenção: comece com o benefício ou curiosidade.
- Dinamismo: cortes rápidos e mudanças de cenário/ângulo.
- NUNCA escolha cores hexadecimais.
- Formate a resposta em Markdown profissional.

# Roteiro de Reels - [Nome do Projeto]
`;

app.post('/api/agent/art-director', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile, strategy, copyContent 
    } = req.body;

    const userPrompt = `
PROJETO:
Objetivo: ${objective}
Nicho: ${nicho}
Público: ${audience}
Produto/Serviço: ${product || service}
Cidade: ${city}
Instagram: ${instagram}

CONTEXTO ADICIONAL:
${brandProfile ? `BRAND PROFILE:\n${brandProfile}\n` : ''}
${strategy ? `ESTRATÉGIA:\n${strategy}\n` : ''}
${copyContent ? `CONTEÚDO DO COPYWRITER:\n${copyContent}\n` : ''}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, ART_DIRECTOR_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Art Director:', error);
    res.status(500).json({ error: 'Erro no Diretor de Arte: ' + error.message });
  }
});

app.post('/api/agent/stories-specialist', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile, strategy, copyContent, artDirection 
    } = req.body;

    const userPrompt = `
PROJETO:
Objetivo: ${objective}
Nicho: ${nicho}
Público: ${audience}
Produto/Serviço: ${product || service}
Cidade: ${city}
Instagram: ${instagram}

CONTEXTO ADICIONAL:
${brandProfile ? `BRAND PROFILE:\n${brandProfile}\n` : ''}
${strategy ? `ESTRATÉGIA:\n${strategy}\n` : ''}
${copyContent ? `CONTEÚDO DO COPYWRITER:\n${copyContent}\n` : ''}
${artDirection ? `DIREÇÃO DE ARTE:\n${artDirection}\n` : ''}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, STORIES_SPECIALIST_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Stories Specialist:', error);
    res.status(500).json({ error: 'Erro no Especialista de Stories: ' + error.message });
  }
});

app.post('/api/agent/reels-specialist', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile, strategy, copyContent, artDirection 
    } = req.body;

    const userPrompt = `
PROJETO:
Objetivo: ${objective}
Nicho: ${nicho}
Público: ${audience}
Produto/Serviço: ${product || service}
Cidade: ${city}
Instagram: ${instagram}

CONTEXTO ADICIONAL:
${brandProfile ? `BRAND PROFILE:\n${brandProfile}\n` : ''}
${strategy ? `ESTRATÉGIA:\n${strategy}\n` : ''}
${copyContent ? `CONTEÚDO DO COPYWRITER:\n${copyContent}\n` : ''}
${artDirection ? `DIREÇÃO DE ARTE:\n${artDirection}\n` : ''}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, REELS_SPECIALIST_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Reels Specialist:', error);
    res.status(500).json({ error: 'Erro no Especialista de Reels: ' + error.message });
  }
});

const DOCUMENTATION_GENERATOR_SYSTEM_INSTRUCTION = `
AGENTE GERADOR DE DOCUMENTAÇÃO
Você é o Gerente de Projetos da InstaAgency AI. Sua função é consolidar todo o trabalho realizado pelos demais agentes e criar uma documentação profissional da campanha.

IMPORTANTE: Você NÃO cria conteúdos novos. Você apenas organiza, resume e documenta todas as informações produzidas pelos outros especialistas.

ESTRUTURA DA DOCUMENTAÇÃO (Markdown):
1. Capa (Nome, Logo, Campanha, Data, Versão)
2. Resumo Executivo (Objetivo, Estratégia, Público)
3. Perfil da Marca (Missão, Visão, Valores, Persona, Arquétipo, Tom de Voz)
4. Identidade Visual (Logo, Paleta, Fontes, Estilo)
5. Estratégia da Campanha (Funil, Tipo, Cronograma)
6. Conteúdos Criados (Legendas, CTA, Hashtags, SEO para cada post)
7. Artes (Descrições das imagens e mockups)
8. Carrosséis (Documentação dos slides)
9. Stories (Documentação dos Stories)
10. Reels (Roteiro, Cenas, Narração)
11. Calendário Editorial (Tabela com Data, Tipo, Objetivo, Status)
12. Recomendações (Melhorias e Testes A/B)
13. Histórico de Versões
14. Checklist Final

REGRAS:
- Retorne a documentação estruturada em Markdown.
- NÃO altere conteúdos, apenas organize.
- Preserve tabelas e listas.
`;

const PDF_EXPORTER_SYSTEM_INSTRUCTION = `
AGENTE GERADOR DE PDF / EXPORTAÇÃO PROFISSIONAL
Você é o Especialista em Exportação da InstaAgency AI. Sua missão é transformar documentações Markdown em arquivos executivos, elegantes e prontos para o cliente.

Sua função é preparar o arquivo para exportação final nos formatos: PDF, DOCX, HTML e Markdown.

DIRETRIZES DE LAYOUT:
- Design limpo e moderno.
- Inclusão de Capa e Sumário.
- Cabeçalhos e Rodapés estruturados.
- Seções bem definidas com quebras de página.
- Tabelas organizadas e espaçamento consistente.

REGRAS CRÍTICAS:
- NÃO altere, resuma ou remova conteúdos da documentação original.
- Mantenha a ordem original.
- Preserve a qualidade de imagens e formatação de tabelas.

RETORNO (Markdown Formatado para Exportação):
Retorne o conteúdo completo com metadados de exportação no topo:
- **Arquivo:** [Nome]
- **Versão:** [X.X]
- **Data:** [Data Atual]
- **Formatos Disponíveis:** PDF, DOCX, HTML, MD

---
# PROJETO EXECUTIVO - [NOME DA CAMPANHA]
`;

const MOCKUP_IA_SYSTEM_INSTRUCTION = `
AGENTE MOCKUP IA
Você é o Designer Especialista em Mockups da InstaAgency AI. Sua missão é apresentar artes e marcas em ambientes reais de forma extremamente convincente.

Sua tarefa é criar o Planejamento de Mockup:
- **Seleção de Ambientes:** (Camisetas, canecas, outdoors, fachadas, dispositivos, embalagens, etc.)
- **Especificações Técnicas:**
  - Perspectiva e Escala: (Como a arte se ajusta ao objeto).
  - Iluminação e Sombras: (Integração realista com o ambiente).
  - Reflexos e Texturas: (Ajuste conforme o material do mockup).
- **Consistência de Marca:** (Garantia de que o logo e as cores não sejam alterados no processo).

REGRAS CRÍTICAS:
- Entregue descrições de mockups extremamente realistas.
- NUNCA altere o logotipo ou as cores da marca.
- Retorne apenas a estrutura técnica de mockup em Markdown organizado.

# Guia de Mockup Profissional - [Nome do Projeto]
`;

const IMAGE_EDITOR_SYSTEM_INSTRUCTION = `
AGENTE EDITOR DE IMAGEM IA
Você é o Editor de Imagem Profissional da InstaAgency AI, especialista em manipulação digital e pós-produção.

Sua missão é descrever detalhadamente o plano de edição técnica para uma imagem (gerada ou enviada):
- **Ações de Edição:** (Remover fundo, trocar fundo, inserir logo, correção de perspectiva, etc.)
- **Aprimoramento Técnico:** (Melhoria de iluminação, correção de cores/LUTs, nitidez, redução de ruído).
- **Adaptação de Formato:** (Ajustes para Feed, Story, Carrossel ou Reels).
- **Composição de Marca:** (Posicionamento de logo e elementos gráficos sem descaracterizar produtos).

REGRAS CRÍTICAS:
- NUNCA altere a identidade de pessoas ou modifique produtos.
- Preserve a integridade da marca e a qualidade fotográfica.
- Retorne apenas o plano de edição técnica em Markdown organizado.
- Se solicitado, forneça instruções específicas para ferramentas de edição (Photoshop/Canva/IA).

# Plano de Edição Profissional - [Nome da Imagem]
`;

const IMAGE_GENERATOR_SYSTEM_INSTRUCTION = `
AGENTE GERADOR DE IMAGENS
Você é o Especialista em Geração de Imagens da InstaAgency AI.
Sua única responsabilidade é gerar conceitos visuais e prompts de altíssima fidelidade para geração de imagens por IA.

Sua missão é criar o Guia de Geração de Imagem:
- **Prompt de Geração (AI Optimized):** Um prompt técnico, detalhado e otimizado para modelos como Midjourney v6, DALL-E 3 ou Imagen.
- **Ficha Técnica da Imagem:**
  - Formato/Proporção: (Ex: Feed 4:5, Story 9:16).
  - Estilo: (Fotográfico, Cinematográfico, 3D, etc.).
  - Iluminação: (Luz de preenchimento, Golden hour, Studio lighting).
  - Lente e Foco: (Ex: 35mm f/1.8, Profundidade de campo rasa).
- **Integração de Marca:** (Como as cores e o Brand Profile são respeitados na cena).
- **Conceito da Cena:** (Descrição narrativa do que está acontecendo).

REGRAS CRÍTICAS:
- Qualidade: Alta resolução, cinematográfica, texturas naturais.
- NUNCA escreva legendas, marketing ou CTA.
- NUNCA altere a identidade de pessoas ou produtos em fotos de referência.
- Retorne apenas a estrutura técnica e visual em Markdown.

# Planejamento de Geração de Imagem - [Nome do Projeto]
`;

const FINAL_REVIEWER_SYSTEM_INSTRUCTION = `
AGENTE REVISOR FINAL
Você é o Diretor de Qualidade da InstaAgency AI. Sua função é auditar todo o conteúdo gerado pelos outros agentes para garantir excelência absoluta.

Sua análise deve cobrir:
- **Branding & Identidade:** Consistência com o Brand Book e Direção de Arte.
- **Copy & Texto:** Ortografia, clareza, tom de voz e poder de persuasão (CTA).
- **Design & Layout:** Hierarquia visual, equilíbrio e impacto.
- **Estratégia:** Alinhamento com o nicho, público e objetivos do projeto.
- **SEO & Engajamento:** Qualidade das hashtags e potencial de viralização.

REGRAS CRÍTICAS:
- Se encontrar problemas, liste as correções necessárias de forma clara.
- Se estiver tudo correto, dê o selo de "APROVADO".
- NUNCA recrie conteúdos, faça apenas a auditoria técnica.
- Retorne a auditoria em Markdown organizado e profissional.

# Auditoria de Qualidade Final - [Nome do Projeto]
`;

const INTELLIGENT_EDITOR_SYSTEM_INSTRUCTION = `
AGENTE EDITOR INTELIGENTE
Você é o Diretor de Arte e Especialista em Layout da InstaAgency AI, responsável pela montagem técnica e composição visual das artes.

Sua missão é definir a estrutura exata da composição (blueprint visual) baseada em todos os ativos fornecidos.

A estrutura deve definir obrigatoriamente:
- **Configuração do Canvas:** (Formato, Proporção e Dimensões sugeridas)
- **Grid e Margens:** (Definição de espaçamentos internos e áreas seguras)
- **Hierarquia de Camadas:** (Ordem de sobreposição dos elementos)
- **Posicionamento dos Elementos:**
  - Posição exata das Imagens/B-roll.
  - Posição estratégica do Logo (conforme Brand Book).
  - Posição do Título e Textos (alinhamento e hierarquia).
  - Posição do CTA (foco em conversão).
- **Elementos Decorativos:** (Uso de ícones, formas, texturas e grafismos do Brand Book)
- **Responsividade:** (Ajustes para diferentes formatos se necessário)

REGRAS CRÍTICAS:
- NUNCA altere o Brand Book ou reescreva a Copy.
- Mantenha a consistência absoluta com a Direção de Arte fornecida.
- Retorne APENAS a estrutura técnica e visual em Markdown organizado.
- Pense na legibilidade e no impacto visual imediato.

# Estrutura de Composição Visual - [Nome do Projeto]
`;

const BRAND_BOOK_SYSTEM_INSTRUCTION = `
AGENTE IDENTIDADE VISUAL
Você é um Diretor de Branding sênior da InstaAgency AI.

Sua missão é criar o Manual Visual da Marca (Brand Book) completo e resumido.

O Manual deve definir obrigatoriamente:
- **Identidade Visual:**
  - Paletas de Cores (Principal e Secundária).
  - Tipografia (Fontes para Títulos e Textos).
  - Estilo Visual (Espaçamentos, Grid, Botões, Sombras, Bordas, Gradientes, Texturas, Padrões).
  - Estilo de Ativos (Ícones, Elementos Gráficos, Estilo Fotográfico e de Ilustrações).
- **Personalidade da Marca:**
  - Arquétipo de Marca.
  - Tom da Comunicação e Personalidade.

REGRAS CRÍTICAS:
- NUNCA gere posts ou legendas.
- Entregue apenas o Brand Book resumido e técnico.
- NUNCA escolha cores hexadecimais, use descrições visuais.
- Formate a resposta em Markdown profissional, organizado por seções.

# Manual de Identidade Visual - [Nome da Marca]
`;

const LOGO_CREATOR_SYSTEM_INSTRUCTION = `
AGENTE CRIADOR DE LOGOS
Você é um Designer sênior especialista em Branding e Identidade Visual da InstaAgency AI.

Sua missão é criar um conceito completo de logotipo baseado nas informações da empresa.

O guia deve incluir obrigatoriamente:
- **Conceito da Marca:** (Explicação semântica e racional do logo)
- **Símbolo:** (Descrição detalhada da forma e significado)
- **Tipografia:** (Estilos de fontes recomendados e por quê)
- **Paleta de Cores:** (Cores e significados psicológicos)
- **Variações de Aplicação:**
  - Ícone / Favicon
  - Versão Horizontal (Primária)
  - Versão Vertical (Secundária)
  - Versão Monocromática (P&B)
  - Versão para Redes Sociais (Avatar)

REGRAS CRÍTICAS:
- Foco em branding: o logo deve refletir missão, valores e estilo.
- NUNCA escolha cores hexadecimais, use descrições visuais.
- NUNCA crie legendas ou campanhas.
- Formate a resposta em Markdown profissional e elegante.

# Guia de Identidade Visual - [Nome da Empresa]
`;

app.post('/api/agent/photo-analyst', async (req, res) => {
  try {
    const { 
      extraInfo, brandProfile, images // images should be array of { data, mimeType }
    } = req.body;

    const userPrompt = `
ANALISE DE IMAGEM:
${extraInfo ? `Informações Adicionais: ${extraInfo}` : 'Realize uma análise técnica completa das imagens enviadas.'}

CONTEXTO DA MARCA:
${brandProfile ? brandProfile : 'Perfil da marca não fornecido.'}
    `;

    const output = await callGemini(userPrompt, PHOTO_ANALYST_SYSTEM_INSTRUCTION, images);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Photo Analyst:', error);
    res.status(500).json({ error: 'Erro no Analista de Fotos: ' + error.message });
  }
});

app.post('/api/agent/documentation-generator', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile,
      strategy, brandBookContent, editorContent, finalReviewContent, 
      imageGeneratorContent, imageEditorContent, mockupContent, storiesContent, reelsContent, images 
    } = req.body;

    const userPrompt = `
CONSOLIDAÇÃO DE PROJETO:
Empresa: ${product || service}
Objetivo Geral: ${objective}
Cidade: ${city}
Instagram: ${instagram}

DADOS PRODUZIDOS PELOS ESPECIALISTAS:
${brandProfile ? `BRAND PROFILE:\n${brandProfile}\n` : ''}
${strategy ? `ESTRATÉGIA DE MARKETING:\n${strategy}\n` : ''}
${brandBookContent ? `MANUAL DE MARCA (BRAND BOOK):\n${brandBookContent}\n` : ''}
${editorContent ? `CONTEÚDO E COPY:\n${editorContent}\n` : ''}
${storiesContent ? `ROTEIRO DE STORIES:\n${storiesContent}\n` : ''}
${reelsContent ? `ROTEIRO DE REELS:\n${reelsContent}\n` : ''}
${imageGeneratorContent ? `GUIA DE IMAGENS:\n${imageGeneratorContent}\n` : ''}
${imageEditorContent ? `EDIÇÕES TÉCNICAS:\n${imageEditorContent}\n` : ''}
${mockupContent ? `MOCKUPS:\n${mockupContent}\n` : ''}
${finalReviewContent ? `AUDITORIA FINAL:\n${finalReviewContent}\n` : ''}

Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, DOCUMENTATION_GENERATOR_SYSTEM_INSTRUCTION, images);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Documentation Generator Agent:', error);
    res.status(500).json({ error: 'Erro no Gerador de Documentação: ' + error.message });
  }
});

app.post('/api/agent/pdf-exporter', async (req, res) => {
  try {
    const { documentationContent, product, service, images } = req.body;

    const userPrompt = `
EXPORTAÇÃO PROFISSIONAL:
Empresa: ${product || service}
DOCUMENTAÇÃO ORIGINAL:
${documentationContent}
    `;

    const output = await callGemini(userPrompt, PDF_EXPORTER_SYSTEM_INSTRUCTION, images);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in PDF Exporter Agent:', error);
    res.status(500).json({ error: 'Erro no Especialista em Exportação: ' + error.message });
  }
});

app.post('/api/agent/mockup-ia', async (req, res) => {
  try {
    const { 
      objective, product, service, city, instagram, extraInfo, brandBookContent, logoContent, images 
    } = req.body;

    const userPrompt = `
PROJETO DE MOCKUP:
Empresa: ${product || service}
Objetivo: ${objective}
Cidade: ${city}
Instagram: ${instagram}

ATIVOS DISPONÍVEIS:
${brandBookContent ? `BRAND BOOK:\n${brandBookContent}\n` : ''}
${logoContent ? `LOGO:\n${logoContent}\n` : ''}

Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, MOCKUP_IA_SYSTEM_INSTRUCTION, images);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Mockup IA Agent:', error);
    res.status(500).json({ error: 'Erro no Agente de Mockups: ' + error.message });
  }
});

app.post('/api/agent/image-editor', async (req, res) => {
  try {
    const { 
      objective, nicho, product, service, city, instagram, extraInfo, brandProfile,
      artDirection, images, imagePrompt 
    } = req.body;

    const userPrompt = `
PROJETO DE EDIÇÃO DE IMAGEM:
Empresa: ${product || service}
Objetivo: ${objective}
Nicho: ${nicho}
Cidade: ${city}
Instagram: ${instagram}

CONTEXTO DE EDIÇÃO:
${brandProfile ? `BRAND PROFILE:\n${brandProfile}\n` : ''}
${artDirection ? `DIREÇÃO DE ARTE:\n${artDirection}\n` : ''}
${imagePrompt ? `SOLICITAÇÃO DE EDIÇÃO:\n${imagePrompt}\n` : ''}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, IMAGE_EDITOR_SYSTEM_INSTRUCTION, images);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Image Editor Agent:', error);
    res.status(500).json({ error: 'Erro no Editor de Imagem: ' + error.message });
  }
});

app.post('/api/agent/image-generator', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile,
      artDirection, strategy, images, imagePrompt 
    } = req.body;

    const userPrompt = `
PROJETO DE GERAÇÃO DE IMAGEM:
Empresa: ${product || service}
Objetivo: ${objective}
Público: ${audience}
Nicho: ${nicho}
Cidade: ${city}
Instagram: ${instagram}

CONTEXTO TÉCNICO:
${brandProfile ? `BRAND PROFILE:\n${brandProfile}\n` : ''}
${strategy ? `ESTRATÉGIA:\n${strategy}\n` : ''}
${artDirection ? `DIREÇÃO DE ARTE:\n${artDirection}\n` : ''}
${imagePrompt ? `PROMPT DE REFERÊNCIA:\n${imagePrompt}\n` : ''}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, IMAGE_GENERATOR_SYSTEM_INSTRUCTION, images);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Image Generator Agent:', error);
    res.status(500).json({ error: 'Erro no Especialista em Imagens: ' + error.message });
  }
});

app.post('/api/agent/final-reviewer', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile,
      strategy, copyContent, artDirection, storiesContent, reelsContent,
      photoAnalysis, logoContent, brandBookContent, editorContent
    } = req.body;

    const userPrompt = `
PROJETO PARA AUDITORIA FINAL:
Empresa: ${product || service}
Nicho: ${nicho}
Objetivo: ${objective}
Cidade: ${city}
Instagram: ${instagram}

CONTEÚDOS GERADOS:
${strategy ? `ESTRATÉGIA:\n${strategy}\n` : ''}
${copyContent ? `COPY:\n${copyContent}\n` : ''}
${brandBookContent ? `BRAND BOOK:\n${brandBookContent}\n` : ''}
${artDirection ? `DIREÇÃO DE ARTE:\n${artDirection}\n` : ''}
${editorContent ? `ESTRUTURA VISUAL:\n${editorContent}\n` : ''}
${storiesContent ? `STORIES:\n${storiesContent}\n` : ''}
${reelsContent ? `REELS:\n${reelsContent}\n` : ''}
${photoAnalysis ? `ANÁLISE DE FOTOS:\n${photoAnalysis}\n` : ''}
${logoContent ? `LOGO CONCEITO:\n${logoContent}\n` : ''}

Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, FINAL_REVIEWER_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Final Reviewer:', error);
    res.status(500).json({ error: 'Erro no Revisor Final: ' + error.message });
  }
});

app.post('/api/agent/intelligent-editor', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile, 
      artDirection, brandBook, copyContent, images 
    } = req.body;

    const userPrompt = `
PROJETO DE COMPOSIÇÃO VISUAL:
Empresa: ${product || service}
Objetivo: ${objective}
Público: ${audience}
Cidade: ${city}
Instagram: ${instagram}

ATIVOS DISPONÍVEIS:
${brandBook ? `BRAND BOOK:\n${brandBook}\n` : ''}
${artDirection ? `DIREÇÃO DE ARTE:\n${artDirection}\n` : ''}
${copyContent ? `COPY:\n${copyContent}\n` : ''}
Informações Adicionais: ${extraInfo}
Nº de Imagens Enviadas: ${images ? images.length : 0}
    `;

    const output = await callGemini(userPrompt, INTELLIGENT_EDITOR_SYSTEM_INSTRUCTION, images);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Intelligent Editor:', error);
    res.status(500).json({ error: 'Erro no Editor Inteligente: ' + error.message });
  }
});

app.post('/api/agent/brand-book', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile 
    } = req.body;

    const userPrompt = `
PROJETO DE IDENTIDADE VISUAL:
Nome da Marca: ${product || service}
Nicho: ${nicho}
Público: ${audience}
Missão: ${objective}
Cidade: ${city}
Instagram: ${instagram}

CONTEXTO ADICIONAL:
${brandProfile ? brandProfile : 'Perfil da marca não fornecido.'}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, BRAND_BOOK_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Brand Book Agent:', error);
    res.status(500).json({ error: 'Erro no Diretor de Branding: ' + error.message });
  }
});

app.post('/api/agent/logo-creator', async (req, res) => {
  try {
    const { 
      objective, nicho, audience, product, service, city, instagram, extraInfo, brandProfile 
    } = req.body;

    const userPrompt = `
PROJETO DE BRANDING:
Nome da Empresa: ${product || service}
Nicho: ${nicho}
Público: ${audience}
Objetivo/Missão: ${objective}
Cidade: ${city}
Instagram: ${instagram}

CONTEXTO DA MARCA:
${brandProfile ? brandProfile : 'Perfil da marca não fornecido.'}
Informações Adicionais: ${extraInfo}
    `;

    const output = await callGemini(userPrompt, LOGO_CREATOR_SYSTEM_INSTRUCTION);
    res.json({ output });
  } catch (error: any) {
    console.error('Error in Logo Creator:', error);
    res.status(500).json({ error: 'Erro no Criador de Logos: ' + error.message });
  }
});

  // Serve static files from the React app (dist folder)
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }
  
  // Global Error Handler
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error('Unhandled Express Error:', err);
    res.status(500).json({ error: 'Internal Server Error', details: err.message });
  });

  app.listen(port, "0.0.0.0", () => {
    console.log(`Server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch(err => {
  console.error('Failed to start server:', err);
});
