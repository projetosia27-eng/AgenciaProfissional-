/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  ClipboardList, 
  Send, 
  Loader2, 
  UserRound, 
  Target, 
  Briefcase, 
  Users, 
  MapPin, 
  Globe, 
  PlusCircle,
  ArrowLeft,
  Building2,
  ChevronRight,
  Image,
  Instagram,
  X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import ReactMarkdown from 'react-markdown';

export default function App() {
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<string | null>(null);
  const [brandProfile, setBrandProfile] = useState<string | null>(null);
  const [strategy, setStrategy] = useState<string | null>(null);
  const [copyContent, setCopyContent] = useState<string | null>(null);
  const [artDirection, setArtDirection] = useState<string | null>(null);
  const [storiesContent, setStoriesContent] = useState<string | null>(null);
  const [reelsContent, setReelsContent] = useState<string | null>(null);
  const [photoAnalysis, setPhotoAnalysis] = useState<string | null>(null);
  const [logoContent, setLogoContent] = useState<string | null>(null);
  const [brandBookContent, setBrandBookContent] = useState<string | null>(null);
  const [editorContent, setEditorContent] = useState<string | null>(null);
  const [finalReviewContent, setFinalReviewContent] = useState<string | null>(null);
  const [imageGeneratorContent, setImageGeneratorContent] = useState<string | null>(null);
  const [imageEditorContent, setImageEditorContent] = useState<string | null>(null);
  const [mockupContent, setMockupContent] = useState<string | null>(null);
  const [documentationContent, setDocumentationContent] = useState<string | null>(null);
  const [exportContent, setExportContent] = useState<string | null>(null);
  const [selectedImages, setSelectedImages] = useState<{ data: string, mimeType: string }[]>([]);
  const [agentOutput, setAgentOutput] = useState<string | null>(null);
  const [activeAgent, setActiveAgent] = useState<string | null>(null);
  const [agentLoading, setAgentLoading] = useState(false);
  const [formData, setFormData] = useState({
    objective: '',
    nicho: '',
    audience: '',
    product: '',
    service: '',
    city: '',
    instagram: '',
    language: 'Português',
    extraInfo: ''
  });

  const NICHE_SUGGESTIONS: Record<string, { objective: string; info: string; tags: string[]; products: string[] }> = {
    "Marketing Digital": {
      objective: "Lançamento de mentoria de tráfego pago",
      info: "Focar em autoridade e provas sociais. Identidade visual moderna e high-tech.",
      tags: ["Logo Minimalista", "Paleta Azul/Preto", "Fotos Profissionais", "Tipografia Bold", "Estilo High-Tech"],
      products: ["Mentoria Individual", "Curso em Vídeo", "Ebook de Estratégias", "Consultoria de Tráfego", "Gestão de Redes Sociais"]
    },
    "Saúde & Bem-estar": {
      objective: "Abertura de clínica de estética",
      info: "Visual clean, tons pastéis. Público feminino 25-45. Foco em confiança.",
      tags: ["Cores Pastéis", "Logo Orgânico", "Fotos Minimalistas", "Tipografia Serif", "Estilo Clean"],
      products: ["Limpeza de Pele", "Massagem Relaxante", "Tratamento Facial", "Plano Semestral", "Consulta Nutricional"]
    },
    "Tecnologia": {
      objective: "Venda de software de gestão (SaaS)",
      info: "Estilo futurista, dark mode. Focar em eficiência e automação.",
      tags: ["Dark Mode", "Logo Geométrico", "Screenshots de Interface", "Tipografia Mono", "Estilo Futurista"],
      products: ["Assinatura Mensal", "Licença Perpétua", "Implementação Presencial", "Suporte 24/7 Premium", "Customização de API"]
    },
    "Educação": {
      objective: "Curso preparatório para concursos",
      info: "Clareza e organização. Tipografia séria. Foco em aprovação.",
      tags: ["Cores Sóbrias", "Logo Acadêmico", "Gráficos de Estudo", "Tipografia Sans-Serif", "Estilo Organizado"],
      products: ["Acesso Vitalício", "Monitoria de Dúvidas", "Material em PDF", "Simulados Mensais", "Coach de Estudos"]
    },
    "Moda & Beleza": {
      objective: "Lançamento de coleção de roupas",
      info: "Estética editorial de luxo. Fotos de alta qualidade.",
      tags: ["Estilo Editorial", "Paleta Monocromática", "Fotos de Modelo", "Tipografia Elegante", "Branding de Luxo"],
      products: ["Coleção Outono/Inverno", "Acessórios Premium", "Venda Exclusiva VIP", "Consultoria de Estilo", "Maquiagem Profissional"]
    },
    "Imobiliário": {
      objective: "Venda de empreendimento residencial",
      info: "Destaque para sofisticação e localização. Visual sóbrio.",
      tags: ["Drones e Vídeos", "Paleta Ouro/Preto", "Logo Corporativo", "Tipografia Black", "Estilo Sofisticado"],
      products: ["Apartamento Decorado", "Lote em Condomínio", "Cobertura de Luxo", "Consultoria de Investimento", "Financiamento Facilitado"]
    },
    "Gastronomia": {
      objective: "Inauguração de restaurante artesanal",
      info: "Cores quentes. Fotos suculentas e tom descontraído.",
      tags: ["Cores Quentes", "Logo Vintage", "Close-ups de Pratos", "Tipografia Script", "Estilo Rústico"],
      products: ["Prato Executivo", "Menu Degustação", "Reserva de Eventos", "Workshop Culinário", "Delivery Premium"]
    },
    "Arquitetura & Design": {
      objective: "Escritório de design de interiores premium",
      info: "Foco em portfólio visual e sofisticação.",
      tags: ["Portfolio Focado", "Logo Minimalista", "Fotos de Ambiente", "Tipografia Light", "Estilo Escandinavo"],
      products: ["Projeto de Interiores", "Consultoria de Decoração", "Acompanhamento de Obra", "Design de Mobiliário", "Reforma Residencial"]
    },
    "Direito": {
      objective: "Consultoria jurídica empresarial",
      info: "Transmitir seriedade, confiança e tradição.",
      tags: ["Cores Azul Marinho", "Logo Tradicional", "Fotos de Escritório", "Tipografia Clássica", "Estilo Sóbrio"],
      products: ["Compliance Digital", "Defesa Trabalhista", "Contrato Social", "Propriedade Intelectual", "Consultoria Tributária"]
    },
    "Psicologia": {
      objective: "Clínica de psicologia humanista",
      info: "Acolhimento, empatia e suavidade visual.",
      tags: ["Cores Suaves", "Logo Abstrato", "Fotos Natureza", "Tipografia Amigável", "Estilo Acolhedor"],
      products: ["Psicoterapia Individual", "Terapia de Casal", "Orientação Vocacional", "Workshop de Saúde Mental", "Acompanhamento Infantil"]
    },
    "Nutrição": {
      objective: "Acompanhamento nutricional esportivo",
      info: "Energia, saúde e resultados visíveis.",
      tags: ["Verde/Branco", "Logo Geométrico", "Fotos de Alimentos", "Tipografia Dinâmica", "Estilo Saudável"],
      products: ["Dieta Personalizada", "Bioimpedância", "Suplementação Esportiva", "Desafio 30 Dias", "Cozinha Saudável em Casa"]
    },
    "Finanças": {
      objective: "Assessoria de investimentos pessoais",
      info: "Segurança, crescimento e autoridade.",
      tags: ["Verde/Ouro", "Gráficos de Crescimento", "Logo Moderno", "Tipografia Forte", "Estilo Seguro"],
      products: ["Gestão de Patrimônio", "Aposentadoria Planejada", "Fundo de Investimento", "Previdência Privada", "Mentoria Financeira"]
    },
    "Pet Shop": {
      objective: "Plano de saúde e bem-estar animal",
      info: "Alegria, cuidado e proximidade com o dono.",
      tags: ["Cores Vibrantes", "Logo com Mascote", "Fotos Pets Felizes", "Tipografia Arredondada", "Estilo Amigável"],
      products: ["Banho e Tosa", "Adestramento Positivo", "Hospedagem Pet", "Ração Super Premium", "Exame Veterinário Check-up"]
    },
    "Turismo": {
      objective: "Agência de viagens de aventura personalizada",
      info: "Liberdade, exploração e visuais impactantes.",
      tags: ["Cores Terra", "Logo com Bússola", "Fotos de Paisagem", "Tipografia Aventura", "Estilo Inspirador"],
      products: ["Expedição na Natureza", "Roteiro Gastronômico", "Viagem de Lua de Mel", "Seguro Viagem Internacional", "Guia Local Premium"]
    }
  };

  const addTagToInfo = (tag: string) => {
    setFormData(prev => ({
      ...prev,
      extraInfo: prev.extraInfo ? `${prev.extraInfo}, ${tag}` : tag
    }));
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const newImages: { data: string, mimeType: string }[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          const result = reader.result as string;
          resolve(result.split(',')[1]);
        };
        reader.readAsDataURL(file);
      });
      newImages.push({ data: base64, mimeType: file.type });
    }
    setSelectedImages(prev => [...prev, ...newImages]);
  };

  const applySuggestion = () => {
    const suggestion = NICHE_SUGGESTIONS[formData.nicho];
    if (suggestion) {
      setFormData(prev => ({
        ...prev,
        objective: suggestion.objective,
        extraInfo: suggestion.info
      }));
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => {
      const newData = { ...prev, [name]: value };
      if (name === 'nicho') {
        newData.product = ''; // Reset product when niche changes
      }
      return newData;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setPlan(null);

    try {
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const contentType = response.headers.get('content-type');
      if (!response.ok) {
        let errorMessage = 'Falha na resposta do servidor';
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } else {
          errorMessage = `Erro ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        setPlan(data.plan);
      } else {
        throw new Error('O servidor não retornou um JSON válido.');
      }
    } catch (error: any) {
      console.error('Error:', error);
      alert(error.message || 'Erro ao gerar plano. Verifique o console.');
    } finally {
      setLoading(false);
    }
  };

  const handleAgentRequest = async (agentId: string) => {
    setAgentLoading(true);
    setAgentOutput(null);
    setActiveAgent(agentId);

    try {
      let endpoint = '/api/analyze';
      if (agentId === 'brand-analyst') endpoint = '/api/agent/brand-analyst';
      if (agentId === 'marketing-strategist') endpoint = '/api/agent/marketing-strategist';
      if (agentId === 'copywriter') endpoint = '/api/agent/copywriter';
      if (agentId === 'social-media') endpoint = '/api/agent/social-media';
      if (agentId === 'art-director') endpoint = '/api/agent/art-director';
      if (agentId === 'stories-specialist') endpoint = '/api/agent/stories-specialist';
      if (agentId === 'reels-specialist') endpoint = '/api/agent/reels-specialist';
      if (agentId === 'photo-analyst') endpoint = '/api/agent/photo-analyst';
      if (agentId === 'logo-creator') endpoint = '/api/agent/logo-creator';
      if (agentId === 'brand-book') endpoint = '/api/agent/brand-book';
      if (agentId === 'intelligent-editor') endpoint = '/api/agent/intelligent-editor';
      if (agentId === 'final-reviewer') endpoint = '/api/agent/final-reviewer';
      if (agentId === 'image-generator') endpoint = '/api/agent/image-generator';
      if (agentId === 'image-editor') endpoint = '/api/agent/image-editor';
      if (agentId === 'mockup-ia') endpoint = '/api/agent/mockup-ia';
      if (agentId === 'documentation-generator') endpoint = '/api/agent/documentation-generator';
      if (agentId === 'pdf-exporter') endpoint = '/api/agent/pdf-exporter';

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          brandProfile,
          strategy,
          copyContent,
          artDirection,
          storiesContent,
          reelsContent,
          photoAnalysis,
          logoContent,
          brandBookContent,
          editorContent,
          images: selectedImages,
          contentType: 'Social Media Post'
        }),
      });

      const contentType = response.headers.get('content-type');
      if (!response.ok) {
        let errorMessage = 'Falha na resposta do especialista';
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json();
          errorMessage = errorData.error || errorMessage;
        } else {
          errorMessage = `Erro ${response.status}: ${response.statusText}`;
        }
        throw new Error(errorMessage);
      }

      if (contentType && contentType.includes('application/json')) {
        const data = await response.json();
        setAgentOutput(data.output);
        
        // Save specific outputs for later context
        if (agentId === 'brand-analyst') setBrandProfile(data.output);
        if (agentId === 'marketing-strategist') setStrategy(data.output);
        if (agentId === 'copywriter') setCopyContent(data.output);
        if (agentId === 'art-director') setArtDirection(data.output);
        if (agentId === 'stories-specialist') setStoriesContent(data.output);
        if (agentId === 'reels-specialist') setReelsContent(data.output);
        if (agentId === 'logo-creator') setLogoContent(data.output);
        if (agentId === 'brand-book') setBrandBookContent(data.output);
        if (agentId === 'intelligent-editor') setEditorContent(data.output);
        if (agentId === 'final-reviewer') setFinalReviewContent(data.output);
        if (agentId === 'image-generator') setImageGeneratorContent(data.output);
        if (agentId === 'image-editor') setImageEditorContent(data.output);
        if (agentId === 'mockup-ia') setMockupContent(data.output);
        if (agentId === 'documentation-generator') setDocumentationContent(data.output);
        if (agentId === 'pdf-exporter') setExportContent(data.output);
      } else {
        throw new Error('O especialista não retornou um JSON válido.');
      }
    } catch (error: any) {
      console.error('Error Specialist:', error);
      alert(error.message || 'Erro ao processar especialista.');
    } finally {
      setAgentLoading(false);
    }
  };

  const handleDownload = () => {
    if (!agentOutput) return;
    const blob = new Blob([agentOutput], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const fileName = activeAgent ? activeAgent.replace(/-/g, '_') : 'projeto';
    a.download = `InstaAgency_${fileName}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#FDFDFD] text-slate-900 font-sans selection:bg-indigo-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-slate-100 py-4 md:py-6 px-6 md:px-12 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="bg-slate-900 p-2 rounded-lg shadow-lg shadow-slate-200">
            <Building2 className="text-white w-5 h-5 md:w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg md:text-xl font-bold tracking-tighter text-slate-900 font-display uppercase">InstaAgency AI</h1>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse"></span>
              <p className="text-[10px] md:text-xs text-indigo-600 font-bold tracking-[0.2em] uppercase">Diretor Executivo</p>
            </div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-4">
          <div className="text-right">
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Status</p>
            <p className="text-xs font-bold text-slate-600">Operacional</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto py-8 md:py-16 px-4 md:px-8">
        <div className="grid lg:grid-cols-[1fr,1.2fr] gap-8 md:gap-16 items-start">
          
          {/* Left Column: Form */}
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-8 md:space-y-12"
          >
            <div className="space-y-4">
              <h2 className="text-4xl md:text-5xl font-bold text-slate-900 font-display tracking-tight leading-[1.1]">
                Escale os Projetos da sua <span className="text-indigo-600 underline decoration-indigo-100 underline-offset-8">Agência</span>.
              </h2>
              <p className="text-slate-500 text-lg md:text-xl max-w-md leading-relaxed">
                Conecte sua visão com nossos agentes executivos especializados para uma execução impecável.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="bg-white p-6 md:p-10 rounded-[2rem] shadow-[0_20px_50px_rgba(0,0,0,0.04)] border border-slate-100 space-y-8 relative overflow-hidden group">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-indigo-500/20 to-transparent"></div>
              
              <div className="space-y-8">
                <div className="space-y-3 bg-indigo-50/30 p-6 rounded-3xl border border-indigo-100/50">
                  <label className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em] flex items-center gap-2">
                    <Briefcase className="w-3 h-3" /> Nicho de Atuação *
                  </label>
                  <div className="relative group/select">
                    <select
                      required
                      name="nicho"
                      value={formData.nicho}
                      onChange={handleChange}
                      className="w-full px-5 py-4 bg-white border border-slate-200 rounded-2xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/30 outline-none transition-all appearance-none font-semibold cursor-pointer shadow-sm"
                    >
                      <option value="">Qual o seu mercado?</option>
                      <option>Marketing Digital</option>
                      <option>Saúde & Bem-estar</option>
                      <option>Tecnologia</option>
                      <option>Educação</option>
                      <option>Moda & Beleza</option>
                      <option>Imobiliário</option>
                      <option>Gastronomia</option>
                      <option>Arquitetura & Design</option>
                      <option>Direito</option>
                      <option>Psicologia</option>
                      <option>Nutrição</option>
                      <option>Finanças</option>
                      <option>Automotivo</option>
                      <option>Pet Shop</option>
                      <option>Turismo</option>
                      <option>E-commerce</option>
                      <option>SaaS</option>
                      <option>Influenciador Digital</option>
                      <option>Outros</option>
                    </select>
                    <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300 group-focus-within/select:text-indigo-500 transition-colors">
                      <ChevronRight className="w-4 h-4 rotate-90" />
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2"><Target className="w-3 h-3 text-indigo-500" /> Objetivo Principal *</span>
                      {NICHE_SUGGESTIONS[formData.nicho] && (
                        <button 
                          type="button"
                          onClick={applySuggestion}
                          className="text-indigo-600 hover:text-indigo-800 transition-colors lowercase font-bold tracking-tight bg-indigo-50 px-2 py-0.5 rounded"
                        >
                          Sugerir algo para {formData.nicho}
                        </button>
                      )}
                    </label>
                    <input
                      required
                      name="objective"
                      value={formData.objective}
                      onChange={handleChange}
                      placeholder="ex: Campanha de lançamento imobiliário"
                      className="w-full px-5 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/30 focus:bg-white outline-none transition-all placeholder:text-slate-300 font-medium"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2"><Users className="w-3 h-3 text-indigo-500" /> Público-Alvo</span>
                    </label>
                    <div className="relative group/select">
                      <select
                        name="audience"
                        value={formData.audience}
                        onChange={handleChange}
                        className="w-full px-5 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/30 focus:bg-white outline-none transition-all appearance-none font-medium cursor-pointer"
                      >
                        <option value="">Selecionar Público...</option>
                        <option>B2B (Empresas)</option>
                        <option>B2C (Consumidor Final)</option>
                        <option>Jovens (18-24 anos)</option>
                        <option>Adultos (25-45 anos)</option>
                        <option>Público Premium / Luxo</option>
                        <option>Público Geral / Massa</option>
                        <option>Outros</option>
                      </select>
                      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300 group-focus-within/select:text-indigo-500 transition-colors">
                        <ChevronRight className="w-4 h-4 rotate-90" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      <PlusCircle className="w-3 h-3 text-indigo-500" /> Produto/Serviço *
                    </label>
                    <div className="relative group/select">
                      <select
                        required
                        name="product"
                        value={formData.product}
                        onChange={handleChange}
                        className="w-full px-5 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/30 focus:bg-white outline-none transition-all appearance-none font-medium cursor-pointer"
                      >
                        <option value="">{formData.nicho ? `Ofertas para ${formData.nicho}` : 'Selecione um nicho primeiro'}</option>
                        {formData.nicho && NICHE_SUGGESTIONS[formData.nicho]?.products.map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                        <option value="Personalizado">Outro / Personalizado</option>
                      </select>
                      <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-300 group-focus-within/select:text-indigo-500 transition-colors">
                        <ChevronRight className="w-4 h-4 rotate-90" />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      <MapPin className="w-3 h-3 text-indigo-500" /> Cidade / Região
                    </label>
                    <input
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="Opcional"
                      className="w-full px-5 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/30 focus:bg-white outline-none transition-all placeholder:text-slate-300 font-medium"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      <Instagram className="w-3 h-3 text-indigo-500" /> Instagram (@usuario ou link)
                    </label>
                    <input
                      name="instagram"
                      value={formData.instagram}
                      onChange={handleChange}
                      placeholder="Opcional"
                      className="w-full px-5 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/30 focus:bg-white outline-none transition-all placeholder:text-slate-300 font-medium"
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                    <ClipboardList className="w-3 h-3 text-indigo-500" /> Contexto Estratégico
                  </label>
                  <textarea
                    name="extraInfo"
                    value={formData.extraInfo}
                    onChange={handleChange}
                    placeholder="Descreva logos, fotos, identidade visual ou restrições específicas..."
                    rows={4}
                    className="w-full px-5 py-4 bg-slate-50/50 border border-slate-100 rounded-2xl focus:ring-4 focus:ring-indigo-500/5 focus:border-indigo-500/30 focus:bg-white outline-none transition-all resize-none placeholder:text-slate-300 font-medium"
                  />

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                      <Image className="w-3 h-3 text-indigo-500" /> Imagens para Análise (Opcional)
                    </label>
                    <div className="flex flex-col gap-4 p-6 bg-slate-50/50 border border-dashed border-slate-200 rounded-2xl group hover:border-indigo-500/30 transition-all">
                      <input 
                        type="file" 
                        multiple 
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden" 
                        id="image-upload"
                      />
                      <label 
                        htmlFor="image-upload"
                        className="flex flex-col items-center justify-center gap-2 cursor-pointer py-4"
                      >
                        <div className="bg-white p-3 rounded-xl shadow-sm group-hover:scale-110 transition-transform">
                          <PlusCircle className="w-6 h-6 text-indigo-500" />
                        </div>
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Selecionar Fotos</span>
                      </label>
                      {selectedImages.length > 0 && (
                        <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                          {selectedImages.map((img, idx) => (
                            <div key={idx} className="aspect-square rounded-lg overflow-hidden border border-slate-200 relative group/img">
                              <img src={`data:${img.mimeType};base64,${img.data}`} className="w-full h-full object-cover" />
                              <button 
                                onClick={() => setSelectedImages(prev => prev.filter((_, i) => i !== idx))}
                                className="absolute top-1 right-1 bg-white/90 text-rose-500 p-1 rounded-full opacity-0 group-hover/img:opacity-100 transition-opacity"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {NICHE_SUGGESTIONS[formData.nicho] && (
                    <div className="space-y-3 pt-2">
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Sugestões de Identidade para {formData.nicho}:</p>
                      <div className="flex flex-wrap gap-2">
                        {NICHE_SUGGESTIONS[formData.nicho].tags.map(tag => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => addTagToInfo(tag)}
                            className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded-lg text-[9px] font-black text-indigo-600 uppercase tracking-tight transition-all active:scale-95"
                          >
                            + {tag}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="group w-full bg-slate-900 hover:bg-black disabled:bg-slate-400 text-white font-bold py-5 rounded-2xl shadow-xl shadow-slate-200 transition-all flex items-center justify-center gap-3 uppercase tracking-[0.2em] text-[10px] md:text-xs overflow-hidden relative"
              >
                <div className="absolute inset-0 w-1/2 h-full bg-white/5 skew-x-[-20deg] group-hover:translate-x-[200%] transition-transform duration-1000 -translate-x-full"></div>
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                    Analisando Requisitos...
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                    Acionar Diretor Executivo
                  </>
                )}
              </button>
            </form>

            <div className="bg-slate-50/50 p-8 rounded-[2rem] border border-slate-100/50">
              <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-6 flex items-center gap-2">
                <Users className="w-3 h-3" /> Pool de Especialistas
              </h3>
              <div className="flex flex-wrap gap-2">
                {[
                  { name: "Analista da Marca", id: "brand-analyst" },
                  { name: "Estrategista de Marketing", id: "marketing-strategist" },
                  { name: "Copywriter", id: "copywriter" },
                  { name: "Social Media", id: "social-media" }, 
                  { name: "Diretor de Arte", id: "art-director" },
                  { name: "Designer", id: null },
                  { name: "Especialista em Carrossel", id: null },
                  { name: "Especialista em Stories", id: "stories-specialist" }, 
                  { name: "Especialista em Reels", id: "reels-specialist" },
                  { name: "Diretor de Branding", id: "brand-book" },
                  { name: "Especialista em Logos", id: "logo-creator" }, 
                  { name: "Editor de Imagem IA", id: "image-editor" },
                  { name: "Gerente de Projetos", id: "documentation-generator" },
                  { name: "Diretor de Qualidade", id: "final-reviewer" },
                  { name: "Especialista em SEO", id: null },
                  { name: "Especialista em Neuromarketing", id: null },
                  { name: "Analista de Concorrência", id: null },
                  { name: "Revisor", id: null }
                ].map(s => (
                  <button 
                    key={s.name} 
                    onClick={() => s.id && handleAgentRequest(s.id)}
                    disabled={!s.id}
                    className={`px-4 py-2 border rounded-xl text-[10px] font-bold uppercase tracking-tight transition-all shadow-sm ${
                      s.id 
                        ? 'bg-white border-indigo-100 text-indigo-600 hover:bg-indigo-50 hover:shadow-md cursor-pointer' 
                        : 'bg-white border-slate-100 text-slate-400 cursor-not-allowed opacity-60'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          </motion.div>

          {/* Right Column: Results */}
          <div className="sticky top-24 lg:h-[calc(100vh-160px)]">
            <AnimatePresence mode="wait">
              {!plan && !loading && (
                <motion.div 
                  key="empty"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  className="h-full border border-slate-100 rounded-[2.5rem] bg-white flex flex-col items-center justify-center p-12 text-center space-y-6 shadow-sm relative overflow-hidden"
                >
                  <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#4f46e5 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
                  <div className="bg-slate-50 p-8 rounded-full relative">
                    <UserRound className="w-16 h-16 text-slate-200" />
                    <div className="absolute inset-0 border-2 border-dashed border-slate-200 rounded-full animate-[spin_20s_linear_infinite]"></div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xl font-bold text-slate-800 font-display">Aguardando Consulta</p>
                    <p className="text-sm text-slate-400 max-w-xs leading-relaxed mx-auto">
                      Envie o contexto estratégico à esquerda para receber um plano de execução detalhado do nosso diretor executivo.
                    </p>
                  </div>
                </motion.div>
              )}

              {loading && (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full bg-white border border-slate-100 rounded-[2.5rem] p-12 flex flex-col items-center justify-center text-center space-y-10 shadow-sm"
                >
                  <div className="relative">
                    <div className="w-32 h-32 border-[6px] border-slate-50 border-t-indigo-600 rounded-full animate-spin"></div>
                    <Building2 className="absolute inset-0 m-auto w-10 h-10 text-slate-900" />
                  </div>
                  <div className="space-y-4">
                    <p className="text-2xl font-bold text-slate-900 font-display tracking-tight uppercase tracking-widest">Diretor Processando</p>
                    <div className="flex flex-col gap-3">
                      <div className="flex items-center justify-center gap-2 text-indigo-600 font-bold text-[10px] uppercase tracking-widest animate-pulse">
                        <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full"></span>
                        Reunindo Equipe de Especialistas
                      </div>
                      <div className="flex items-center justify-center gap-2 text-slate-400 font-bold text-[10px] uppercase tracking-widest animate-pulse delay-75">
                        <span className="w-1.5 h-1.5 bg-slate-200 rounded-full"></span>
                        Otimizando Ordem de Execução
                      </div>
                      <div className="flex items-center justify-center gap-2 text-slate-400 font-bold text-[10px] uppercase tracking-widest animate-pulse delay-150">
                        <span className="w-1.5 h-1.5 bg-slate-200 rounded-full"></span>
                        Definindo Prioridades do Projeto
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {plan && !agentOutput && !agentLoading && (
                <motion.div 
                  key="result"
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ type: "spring", damping: 25, stiffness: 200 }}
                  className="bg-white rounded-[2.5rem] shadow-[0_30px_70px_rgba(0,0,0,0.06)] border border-slate-100 overflow-hidden flex flex-col h-full ring-1 ring-slate-900/5"
                >
                  <div className="bg-slate-900 px-10 py-6 flex items-center justify-between text-white">
                    <div className="flex items-center gap-3">
                      <div className="bg-indigo-600 p-1.5 rounded-md">
                        <ClipboardList className="w-4 h-4" />
                      </div>
                      <span className="font-bold uppercase tracking-[0.2em] text-[10px]">Roadmap do Projeto</span>
                    </div>
                    <button 
                      onClick={() => { setPlan(null); setAgentOutput(null); }}
                      className="flex items-center gap-2 text-slate-400 hover:text-white transition-colors group"
                    >
                      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Voltar ao Briefing</span>
                    </button>
                  </div>
                  
                  <div className="p-8 md:p-12 overflow-y-auto flex-1 custom-scrollbar">
                    <div className="prose prose-slate max-w-none 
                      prose-headings:font-display prose-headings:tracking-tight prose-headings:text-slate-900
                      prose-h1:text-3xl prose-h1:mb-8
                      prose-h2:text-sm prose-h2:font-black prose-h2:uppercase prose-h2:tracking-[0.2em] prose-h2:text-indigo-600 prose-h2:mb-4 prose-h2:mt-10
                      prose-p:text-slate-600 prose-p:leading-relaxed
                      prose-li:text-slate-600 prose-strong:text-slate-900
                      prose-ul:list-none prose-ul:pl-0
                      prose-li:pl-6 prose-li:relative
                      prose-li:before:content-[''] prose-li:before:absolute prose-li:before:left-0 prose-li:before:top-3 prose-li:before:w-1.5 prose-li:before:h-1.5 prose-li:before:bg-indigo-200 prose-li:before:rounded-full
                    ">
                      <ReactMarkdown>{plan}</ReactMarkdown>
                    </div>

                    <div className="mt-12 pt-8 border-t border-slate-100 space-y-3">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Ações Recomendadas</p>
                      <button 
                        onClick={() => handleAgentRequest('brand-analyst')}
                        className="flex items-center justify-between w-full p-4 bg-indigo-50 border border-indigo-100 rounded-2xl hover:bg-indigo-100 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-indigo-900">Gerar Perfil de Marca</p>
                          <p className="text-[10px] text-indigo-600/70 uppercase font-bold tracking-wider">Analista da Marca</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-indigo-400 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('photo-analyst')}
                        className="flex items-center justify-between w-full p-4 bg-amber-50 border border-amber-100 rounded-2xl hover:bg-amber-100 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-amber-900">Analisar Fotos do Usuário</p>
                          <p className="text-[10px] text-amber-600/70 uppercase font-bold tracking-wider">Analista de Fotos</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-amber-400 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('marketing-strategist')}
                        className="flex items-center justify-between w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-indigo-50 hover:border-indigo-100 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-slate-900">Criar Estratégia de Marketing</p>
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider group-hover:text-indigo-600 transition-colors">Estrategista Digital</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-400 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('copywriter')}
                        className="flex items-center justify-between w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl hover:bg-indigo-50 hover:border-indigo-100 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-slate-900">Produzir Copy High-End</p>
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider group-hover:text-indigo-600 transition-colors">Copywriter Oficial</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-400 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('social-media')}
                        className="flex items-center justify-between w-full p-4 bg-indigo-600 border border-indigo-700 rounded-2xl hover:bg-indigo-700 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Planejar Publicação Estratégica</p>
                          <p className="text-[10px] text-indigo-200 uppercase font-bold tracking-wider">Social Media Sênior</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-indigo-300 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('art-director')}
                        className="flex items-center justify-between w-full p-4 bg-slate-900 border border-slate-800 rounded-2xl hover:bg-black transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Direção de Arte & Visual</p>
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Diretor de Arte Sênior</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('stories-specialist')}
                        className="flex items-center justify-between w-full p-4 bg-indigo-500 border border-indigo-400 rounded-2xl hover:bg-indigo-600 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Criar Sequência de Stories</p>
                          <p className="text-[10px] text-indigo-100 uppercase font-bold tracking-wider">Especialista em Stories</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-indigo-200 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('reels-specialist')}
                        className="flex items-center justify-between w-full p-4 bg-rose-500 border border-rose-400 rounded-2xl hover:bg-rose-600 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Criar Roteiro de Reels</p>
                          <p className="text-[10px] text-rose-100 uppercase font-bold tracking-wider">Especialista em Reels</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-rose-200 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('brand-book')}
                        className="flex items-center justify-between w-full p-4 bg-violet-500 border border-violet-400 rounded-2xl hover:bg-violet-600 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Criar Manual da Marca</p>
                          <p className="text-[10px] text-violet-100 uppercase font-bold tracking-wider">Diretor de Branding</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-violet-200 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('final-reviewer')}
                        className="flex items-center justify-between w-full p-4 bg-slate-900 border border-slate-800 rounded-2xl hover:bg-black transition-colors group shadow-lg"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Auditoria Final de Qualidade</p>
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Revisor Final</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('intelligent-editor')}
                        className="flex items-center justify-between w-full p-4 bg-cyan-500 border border-cyan-400 rounded-2xl hover:bg-cyan-600 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Composição Visual da Arte</p>
                          <p className="text-[10px] text-cyan-100 uppercase font-bold tracking-wider">Editor Inteligente</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-cyan-200 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('pdf-exporter')}
                        className="flex items-center justify-between w-full p-4 bg-rose-500 border border-rose-400 rounded-2xl hover:bg-rose-600 transition-colors group shadow-lg"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Exportar PDF Executivo</p>
                          <p className="text-[10px] text-rose-100 uppercase font-bold tracking-wider">Especialista em Exportação</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-rose-200 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('documentation-generator')}
                        className="flex items-center justify-between w-full p-4 bg-slate-800 border border-slate-700 rounded-2xl hover:bg-slate-900 transition-colors group shadow-lg"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Consolidar Documentação</p>
                          <p className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">Gerente de Projetos</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-500 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('mockup-ia')}
                        className="flex items-center justify-between w-full p-4 bg-indigo-500 border border-indigo-400 rounded-2xl hover:bg-indigo-600 transition-colors group shadow-md"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Criar Mockups Realistas</p>
                          <p className="text-[10px] text-indigo-100 uppercase font-bold tracking-wider">Designer de Mockups</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-indigo-200 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('image-editor')}
                        className="flex items-center justify-between w-full p-4 bg-orange-500 border border-orange-400 rounded-2xl hover:bg-orange-600 transition-colors group shadow-md"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Editar Imagem Profissionalmente</p>
                          <p className="text-[10px] text-orange-100 uppercase font-bold tracking-wider">Editor de Imagem IA</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-orange-200 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('image-generator')}
                        className="flex items-center justify-between w-full p-4 bg-amber-500 border border-amber-400 rounded-2xl hover:bg-amber-600 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Gerar Imagens Profissionais</p>
                          <p className="text-[10px] text-amber-100 uppercase font-bold tracking-wider">Especialista em Imagens</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-amber-200 group-hover:translate-x-1 transition-transform" />
                      </button>

                      <button 
                        onClick={() => handleAgentRequest('logo-creator')}
                        className="flex items-center justify-between w-full p-4 bg-emerald-500 border border-emerald-400 rounded-2xl hover:bg-emerald-600 transition-colors group"
                      >
                        <div className="text-left">
                          <p className="text-xs font-bold text-white">Criar Identidade Visual</p>
                          <p className="text-[10px] text-emerald-100 uppercase font-bold tracking-wider">Especialista em Logos</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-emerald-200 group-hover:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="p-8 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-white border border-slate-200 flex items-center justify-center text-[10px] font-black text-slate-400 shadow-sm">
                        IA
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Autorizado</span>
                        <span className="text-[9px] text-slate-400 font-bold uppercase tracking-[0.2em]">Executivo InstaAgency</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => window.print()}
                      className="px-5 py-2.5 bg-white border border-slate-200 rounded-xl text-[10px] font-black text-slate-500 hover:text-slate-900 hover:border-slate-300 uppercase tracking-widest shadow-sm transition-all"
                    >
                      Exportar PDF
                    </button>
                  </div>
                </motion.div>
              )}

              {(agentLoading || agentOutput) && (
                <motion.div 
                  key="agent-result"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="h-full bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 flex flex-col overflow-hidden"
                >
                  <div className="bg-indigo-600 px-10 py-6 flex items-center justify-between text-white">
                    <div className="flex items-center gap-3">
                      <UserRound className="w-4 h-4" />
                      <span className="font-bold uppercase tracking-[0.2em] text-[10px]">
                        {activeAgent === 'brand-analyst' ? 'Analista da Marca' : 
                         activeAgent === 'marketing-strategist' ? 'Estrategista de Marketing' : 
                         activeAgent === 'copywriter' ? 'Copywriter Oficial' : 
                         activeAgent === 'social-media' ? 'Social Media Sênior' : 
                         activeAgent === 'art-director' ? 'Diretor de Arte Sênior' : 
                         activeAgent === 'stories-specialist' ? 'Especialista em Stories' : 
                         activeAgent === 'reels-specialist' ? 'Especialista em Reels' : 
                         activeAgent === 'logo-creator' ? 'Especialista em Logos' : 
                         activeAgent === 'brand-book' ? 'Diretor de Branding' : 
                         activeAgent === 'intelligent-editor' ? 'Editor Inteligente' : 
                         activeAgent === 'image-generator' ? 'Especialista em Imagens' : 
                         activeAgent === 'image-editor' ? 'Editor de Imagem IA' : 
                         activeAgent === 'mockup-ia' ? 'Designer de Mockups' : 
                         activeAgent === 'documentation-generator' ? 'Gerente de Projetos' : 
                         activeAgent === 'pdf-exporter' ? 'Especialista em Exportação' : 
                         activeAgent === 'final-reviewer' ? 'Revisor Final' : 
                         activeAgent === 'photo-analyst' ? 'Analista de Fotos' : 'Especialista'}
                      </span>
                    </div>
                    <button 
                      onClick={() => { setAgentOutput(null); setActiveAgent(null); }}
                      className="flex items-center gap-2 text-indigo-100 hover:text-white transition-colors group"
                    >
                      <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                      <span className="text-[10px] font-black uppercase tracking-widest">Voltar ao Roadmap</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-10 md:p-14 custom-scrollbar">
                    {agentLoading ? (
                      <div className="h-full flex flex-col items-center justify-center space-y-6 text-center">
                        <div className="w-16 h-16 border-4 border-slate-50 border-t-indigo-600 rounded-full animate-spin"></div>
                        <div>
                          <p className="text-xl font-bold text-slate-900 font-display">
                            {activeAgent === 'brand-analyst' ? 'Analista da Marca' : 
                             activeAgent === 'marketing-strategist' ? 'Estrategista de Marketing' : 
                             activeAgent === 'copywriter' ? 'Copywriter Oficial' : 
                             activeAgent === 'social-media' ? 'Social Media Sênior' : 
                             activeAgent === 'art-director' ? 'Diretor de Arte Sênior' : 
                             activeAgent === 'stories-specialist' ? 'Especialista em Stories' : 
                             activeAgent === 'reels-specialist' ? 'Especialista em Reels' : 
                             activeAgent === 'brand-book' ? 'Diretor de Branding' : 
                             activeAgent === 'logo-creator' ? 'Especialista em Logos' : 
                             activeAgent === 'intelligent-editor' ? 'Editor Inteligente' : 
                             activeAgent === 'image-generator' ? 'Especialista em Imagens' : 
                             activeAgent === 'image-editor' ? 'Editor de Imagem IA' : 
                             activeAgent === 'mockup-ia' ? 'Designer de Mockups' : 
                             activeAgent === 'documentation-generator' ? 'Gerente de Projetos' : 
                             activeAgent === 'final-reviewer' ? 'Diretor de Qualidade' : 'Especialista'}
                          </p>
                          <p className="text-xs text-slate-400 uppercase font-black tracking-widest mt-2">
                            {activeAgent === 'brand-analyst' ? 'Processando Identidade...' : 
                             activeAgent === 'marketing-strategist' ? 'Desenhando Estratégia...' : 
                             activeAgent === 'copywriter' ? 'Escrevendo Copy Premium...' : 
                             activeAgent === 'social-media' ? 'Planejando Publicação...' : 
                             activeAgent === 'art-director' ? 'Criando Direção Visual...' : 
                             activeAgent === 'stories-specialist' ? 'Planejando Stories...' : 
                             activeAgent === 'reels-specialist' ? 'Produzindo Roteiro de Reels...' : 
                             activeAgent === 'brand-book' ? 'Definindo Manual Visual...' : 
                             activeAgent === 'logo-creator' ? 'Criando Identidade Visual...' : 
                             activeAgent === 'intelligent-editor' ? 'Montando Composição Visual...' : 
                             activeAgent === 'image-generator' ? 'Gerando Conceito de Imagem...' : 
                             activeAgent === 'image-editor' ? 'Refinando Imagem IA...' : 
                             activeAgent === 'mockup-ia' ? 'Projetando Mockups Reais...' : 
                             activeAgent === 'documentation-generator' ? 'Consolidando Documentação...' : 
                             activeAgent === 'final-reviewer' ? 'Auditando Todo o Projeto...' : 'Analisando Imagens...'}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="prose prose-slate max-w-none 
                        prose-headings:font-display prose-headings:tracking-tight prose-headings:text-slate-900
                        prose-h1:text-4xl prose-h1:mb-10 prose-h1:pb-6 prose-h1:border-b prose-h1:border-slate-100
                        prose-h2:text-xs prose-h2:font-black prose-h2:uppercase prose-h2:tracking-[0.3em] prose-h2:text-indigo-600 prose-h2:mt-12 prose-h2:mb-6
                        prose-p:text-slate-600 prose-p:text-lg prose-p:leading-relaxed
                        prose-li:text-slate-600 prose-li:text-lg
                        prose-strong:text-slate-900
                      ">
                        <ReactMarkdown>{agentOutput || ''}</ReactMarkdown>
                      </div>
                    )}
                  </div>

                  {agentOutput && (
                    <div className="p-8 bg-slate-50/50 border-t border-slate-100 flex items-center justify-end gap-4">
                      {activeAgent === 'brand-analyst' && (
                        <button 
                          onClick={() => handleAgentRequest('marketing-strategist')}
                          className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                        >
                          Ir para Estratégia
                        </button>
                      )}
                      {activeAgent === 'marketing-strategist' && (
                        <button 
                          onClick={() => handleAgentRequest('copywriter')}
                          className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                        >
                          Ir para Copywriting
                        </button>
                      )}
                      {activeAgent === 'copywriter' && (
                        <button 
                          onClick={() => handleAgentRequest('social-media')}
                          className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                        >
                          Ir para Planejamento
                        </button>
                      )}
                      {activeAgent === 'social-media' && (
                        <button 
                          onClick={() => handleAgentRequest('art-director')}
                          className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                        >
                          Ir para Direção de Arte
                        </button>
                      )}
                      {activeAgent === 'art-director' && (
                        <button 
                          onClick={() => handleAgentRequest('stories-specialist')}
                          className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                        >
                          Ir para Stories
                        </button>
                      )}
                      {activeAgent === 'stories-specialist' && (
                        <button 
                          onClick={() => handleAgentRequest('reels-specialist')}
                          className="px-6 py-3 bg-indigo-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                        >
                          Ir para Reels
                        </button>
                      )}
                      <button 
                        onClick={handleDownload}
                        className="px-8 py-3 bg-slate-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-slate-200 hover:bg-black transition-all"
                      >
                        {activeAgent === 'brand-analyst' ? 'Baixar Brand Profile' : 
                         activeAgent === 'marketing-strategist' ? 'Baixar Estratégia' : 
                         activeAgent === 'copywriter' ? 'Baixar Copy' : 
                         activeAgent === 'social-media' ? 'Baixar Planejamento' : 
                         activeAgent === 'art-director' ? 'Baixar Direção Visual' : 
                         activeAgent === 'stories-specialist' ? 'Baixar Stories' : 
                         activeAgent === 'reels-specialist' ? 'Baixar Roteiro Reels' : 
                         activeAgent === 'brand-book' ? 'Baixar Brand Book' : 
                         activeAgent === 'logo-creator' ? 'Baixar Logo & Branding' : 
                         activeAgent === 'intelligent-editor' ? 'Baixar Estrutura Visual' : 
                         activeAgent === 'image-generator' ? 'Baixar Guia de Imagem' : 
                         activeAgent === 'image-editor' ? 'Baixar Edição de Imagem' : 
                         activeAgent === 'mockup-ia' ? 'Baixar Guia de Mockup' : 
                         activeAgent === 'documentation-generator' ? 'Baixar Documentação Final' : 
                         activeAgent === 'pdf-exporter' ? 'Baixar Arquivos Profissionais' : 
                         activeAgent === 'final-reviewer' ? 'Baixar Auditoria Final' : 'Baixar Análise de Fotos'}
                      </button>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto py-16 px-6 border-t border-slate-100 mt-12 flex flex-col md:flex-row justify-between items-center gap-8">
        <div className="flex items-center gap-4">
           <Building2 className="w-5 h-5 text-slate-300" />
           <p className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">© 2024 InstaAgency AI Executive Group. Todos os direitos reservados.</p>
        </div>
        <div className="flex gap-10">
          <a href="#" className="text-slate-400 hover:text-slate-900 text-[10px] font-black uppercase tracking-[0.2em] transition-colors">Infraestrutura</a>
          <a href="#" className="text-slate-400 hover:text-slate-900 text-[10px] font-black uppercase tracking-[0.2em] transition-colors">Ética</a>
          <a href="#" className="text-slate-400 hover:text-slate-900 text-[10px] font-black uppercase tracking-[0.2em] transition-colors">Suporte</a>
        </div>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e2e8f0;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #cbd5e1;
        }
      `}} />
    </div>

  );
}
