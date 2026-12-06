import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { 
  BarChart3, 
  Wallet, 
  FolderOpen, 
  FileText, 
  Smartphone, 
  Zap,
  Check,
  Shield,
  Clock,
  TrendingUp,
  ArrowRight,
  MessageCircle,
  Lock,
  ShieldCheck,
  CreditCard,
  BadgeCheck,
  PieChart,
  Brain,
  Search,
  CheckSquare,
  Settings,
  Target,
  Repeat,
  Home,
  ShoppingBag,
  PiggyBank
} from "lucide-react";
import { useState } from "react";
import { AnimatedSection } from "@/hooks/useScrollAnimation";

const Landing = () => {
  const [rendaInput, setRendaInput] = useState('');
  
  const rendaCalculada = parseFloat(rendaInput.replace(/\./g, '').replace(',', '.')) || 0;
  
  const formatCalculatedValue = (value: number) => {
    if (value === 0) return 'R$ 0,00';
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const handleCTA = () => {
    window.open("https://app.validapay.com.br/pagamento/pl_1779292979525_rwq0ypneu", "_blank", "noopener,noreferrer");
  };

  const features = [
    {
      icon: BarChart3,
      title: "Dashboard Visual",
      description: "Gráficos claros e intuitivos para visualizar suas finanças"
    },
    {
      icon: PieChart,
      title: "Método 50-30-20",
      description: "Sistema comprovado: 50% Necessidades, 30% Desejos, 20% Poupança"
    },
    {
      icon: Brain,
      title: "Categorização com IA",
      description: "Inteligência artificial classifica suas categorias automaticamente"
    },
    {
      icon: CreditCard,
      title: "Gestão de Cartões",
      description: "Controle limites, faturas e gastos de cada cartão de crédito"
    },
    {
      icon: Search,
      title: "Filtros Avançados",
      description: "Pesquise por valor, descrição, categoria ou tipo de despesa"
    },
    {
      icon: CheckSquare,
      title: "Edição em Massa",
      description: "Selecione múltiplos lançamentos e edite de uma só vez"
    },
    {
      icon: Wallet,
      title: "Métodos de Pagamento",
      description: "Vincule transações a PIX, Débito ou Crédito automaticamente"
    },
    {
      icon: Target,
      title: "Orçamento Inteligente",
      description: "Compare Ideal vs Orçado vs Realizado com gráficos evolutivos"
    },
    {
      icon: Settings,
      title: "Renda Configurável",
      description: "Use receitas reais ou defina renda fixa para projeções precisas"
    },
    {
      icon: FileText,
      title: "Relatórios DRE",
      description: "Relatórios profissionais como de uma empresa"
    },
    {
      icon: Repeat,
      title: "Despesas Recorrentes",
      description: "Cadastre despesas fixas e replique para meses futuros"
    },
    {
      icon: Smartphone,
      title: "Funciona no Celular",
      description: "Acesse de qualquer lugar, a qualquer momento"
    }
  ];

  const painPoints = [
    { emoji: "😩", text: "Cansado de chegar no fim do mês sem saber para onde foi seu dinheiro?" },
    { emoji: "📊", text: "Suas planilhas são confusas e você desiste de usar?" },
    { emoji: "😤", text: "Já tentou outros apps, mas eram complicados demais?" },
    { emoji: "💸", text: "Sente que está sempre no vermelho, mesmo ganhando bem?" }
  ];

  const included = [
    "Acesso ao sistema por 12 meses",
    "Dashboard com gráficos em tempo real",
    "Método 50-30-20 com IA integrada",
    "Gestão completa de cartões de crédito",
    "Filtros avançados e edição em massa",
    "Controle de métodos de pagamento (PIX, Débito, Crédito)",
    "Orçamento inteligente com comparativos",
    "Categorias com classificação automática",
    "Despesas recorrentes e fixas",
    "Relatórios DRE profissionais",
    "Renda configurável (fixa ou variável)",
    "Acesso via celular (PWA)",
    "Atualizações durante o período de acesso",
    "Suporte por e-mail"
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-slate-200 bg-white text-slate-900">
        <nav className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4" aria-label="Navegação principal">
          <a href="/" className="flex items-center gap-2 font-bold tracking-tight text-lg">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white"><Wallet className="h-5 w-5" /></span>
            FinanceApp
          </a>
          <div className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#recursos" className="hover:text-blue-600">Recursos</a>
            <a href="#demonstracao" className="hover:text-blue-600">Como funciona</a>
            <a href="#planos" className="hover:text-blue-600">Preço</a>
          </div>
          <a href="/auth" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50">Entrar</a>
        </nav>
      </header>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#f6f8fc] text-slate-900">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-100/60 via-transparent to-emerald-100/40" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:py-24 lg:grid-cols-[1fr_1fr]">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700"><span className="h-2 w-2 rounded-full bg-blue-600" /> Seu dinheiro, sob controle</span>
            <h1 className="mt-6 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Organize seu dinheiro. <span className="text-blue-600">Viva com mais tranquilidade.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">Controle despesas, cartões e orçamento em um só lugar. Entenda para onde seu dinheiro vai e planeje o próximo mês com clareza.</p>
            <div className="mt-7 flex flex-wrap items-end gap-3">
              <span className="text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">R$ 97<span className="text-xl font-medium text-slate-500">/ano</span></span>
              <span className="pb-1 text-sm text-slate-500">Equivale a R$ 8,08/mês</span>
            </div>
            <p className="mt-2 text-sm text-slate-500">Pagamento anual • Acesso completo</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button onClick={handleCTA} className="h-auto min-h-12 rounded-xl bg-blue-600 px-5 py-3 text-base font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700">Começar agora <ArrowRight className="ml-2 h-5 w-5" /></Button>
              <a href="#demonstracao" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold hover:border-blue-400">Ver demonstração</a>
            </div>
            <p className="mt-5 flex flex-wrap items-center gap-2 text-sm text-slate-600"><ShieldCheck className="h-4 w-4 text-emerald-600" /> 7 dias de garantia <span className="text-slate-300">•</span> Acesso pelo celular</p>
          </div>
          <div className="min-w-0 rounded-[28px] bg-slate-900 p-3 shadow-2xl shadow-slate-900/20 sm:p-5">
            <div className="rounded-2xl bg-white p-4 sm:p-6">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div><p className="text-xs font-medium text-slate-500">FinanceApp</p><p className="text-lg font-bold">Visão geral</p></div>
                <span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-medium text-slate-500">Dados ilustrativos</span>
              </div>
              <div className="mt-5 rounded-2xl bg-blue-600 p-5 text-white">
                <p className="text-sm text-blue-100">Saldo disponível</p><p className="mt-1 text-3xl font-bold tracking-tight">R$ 2.450,00</p>
                <div className="mt-4 flex items-center gap-2 text-xs text-blue-100"><TrendingUp className="h-4 w-4" /> Resumo do mês</div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 p-3"><p className="text-xs text-slate-500">Receitas</p><p className="mt-1 text-base font-bold text-emerald-700 sm:text-lg">R$ 5.000</p></div>
                <div className="rounded-xl border border-slate-200 p-3"><p className="text-xs text-slate-500">Despesas</p><p className="mt-1 text-base font-bold text-slate-800 sm:text-lg">R$ 2.550</p></div>
              </div>
              <div className="mt-5 rounded-xl border border-slate-200 p-4">
                <p className="text-sm font-semibold">Planejamento mensal</p>
                <div className="mt-3 flex h-3 overflow-hidden rounded-full"><div className="w-1/2 bg-blue-600" /><div className="w-[30%] bg-violet-400" /><div className="w-1/5 bg-emerald-400" /></div>
                <div className="mt-3 grid grid-cols-3 gap-1 text-[10px] text-slate-600 sm:text-xs"><span>50% Essenciais</span><span>30% Desejos</span><span>20% Poupança</span></div>
              </div>
            </div>
            <p className="mt-3 text-center text-xs text-slate-400">Ilustração dos recursos de controle financeiro</p>
          </div>
        </div>
      </section>

      <div id="demonstracao" className="scroll-mt-6" />
      {/* Video Demo Section */}
      <AnimatedSection className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
              Veja o Sistema em Ação
            </h2>
            <p className="text-muted-foreground text-lg">
              Em menos de 2 minutos você vai entender como é fácil organizar suas finanças
            </p>
          </div>
          
          <div className="relative aspect-video bg-card rounded-2xl border-2 border-border overflow-hidden shadow-2xl">
            <video 
              className="w-full h-full object-cover"
              controls
              preload="metadata"
            >
              <source src="/videos/demo.mp4" type="video/mp4" />
              Seu navegador não suporta vídeos HTML5.
            </video>
          </div>
        </div>
      </AnimatedSection>

      {/* Pain Points Section */}
      <AnimatedSection className="py-16 md:py-24">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
              Você se Identifica?
            </h2>
          </div>
          
          <div className="grid md:grid-cols-2 gap-4">
            {painPoints.map((point, index) => (
              <div 
                key={index}
                className="flex items-center gap-4 p-5 bg-card border border-border rounded-xl hover:border-financial-expense/40 hover:shadow-md transition-all"
              >
                <div className="w-12 h-12 rounded-xl bg-financial-expense/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-2xl">{point.emoji}</span>
                </div>
                <p className="text-foreground font-medium">{point.text}</p>
              </div>
            ))}
          </div>
          
          <div className="mt-12 text-center">
            <p className="text-2xl font-semibold text-foreground">
              Se você respondeu <span className="text-primary">"sim"</span> para qualquer uma dessas perguntas...
            </p>
            <p className="text-xl text-muted-foreground mt-2">
              Então o FinanceApp foi feito para você!
            </p>
          </div>
        </div>
      </AnimatedSection>

      {/* Método 50-30-20 Section */}
      <AnimatedSection className="py-16 md:py-24 bg-gradient-to-b from-background to-muted/30">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <div className="inline-block px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium mb-4">
              ✨ Método Comprovado Mundialmente
            </div>
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
              O Segredo dos Financeiramente Organizados
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              O Método 50-30-20 é a fórmula mais simples e eficaz para 
              distribuir sua renda e acompanhar seus gastos
            </p>
          </div>
          
          {/* Cards dos 3 grupos */}
          <div className="grid md:grid-cols-3 gap-6 mb-10">
            {/* Card Necessidades */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-blue-500 to-blue-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-300" />
              <Card className="relative h-full border-0 bg-card shadow-lg">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-blue-500/10 flex items-center justify-center mx-auto mb-4">
                    <Home className="h-8 w-8 text-blue-500" />
                  </div>
                  <div className="text-4xl font-bold text-blue-500 mb-2">50%</div>
                  <h3 className="text-xl font-semibold text-foreground mb-3">Necessidades</h3>
                  <p className="text-muted-foreground text-sm">
                    Moradia, água, luz, mercado, transporte, saúde
                  </p>
                </CardContent>
              </Card>
            </div>
            
            {/* Card Desejos */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-purple-500 to-purple-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-300" />
              <Card className="relative h-full border-0 bg-card shadow-lg">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-purple-500/10 flex items-center justify-center mx-auto mb-4">
                    <ShoppingBag className="h-8 w-8 text-purple-500" />
                  </div>
                  <div className="text-4xl font-bold text-purple-500 mb-2">30%</div>
                  <h3 className="text-xl font-semibold text-foreground mb-3">Desejos</h3>
                  <p className="text-muted-foreground text-sm">
                    Lazer, streaming, restaurantes, viagens, hobbies
                  </p>
                </CardContent>
              </Card>
            </div>
            
            {/* Card Poupança */}
            <div className="relative group">
              <div className="absolute -inset-1 bg-gradient-to-r from-green-500 to-green-600 rounded-2xl blur opacity-25 group-hover:opacity-40 transition duration-300" />
              <Card className="relative h-full border-0 bg-card shadow-lg">
                <CardContent className="p-6 text-center">
                  <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
                    <PiggyBank className="h-8 w-8 text-green-500" />
                  </div>
                  <div className="text-4xl font-bold text-green-500 mb-2">20%</div>
                  <h3 className="text-xl font-semibold text-foreground mb-3">Poupança</h3>
                  <p className="text-muted-foreground text-sm">
                    Investimentos, reserva de emergência, objetivos
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
          
          {/* Calculadora Interativa */}
          <div className="bg-card rounded-2xl p-6 border border-border shadow-lg">
            <div className="text-center mb-6">
              <h3 className="text-lg font-semibold text-foreground mb-2">
                🧮 Calcule sua divisão ideal
              </h3>
              <p className="text-muted-foreground text-sm">
                Digite sua renda mensal e veja quanto destinar para cada categoria
              </p>
            </div>
            
            {/* Input de Renda */}
            <div className="flex justify-center mb-6">
              <div className="relative w-full max-w-xs">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">R$</span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="5.000,00"
                  value={rendaInput}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    const numValue = parseInt(value) / 100;
                    if (!isNaN(numValue) && numValue <= 999999.99) {
                      setRendaInput(numValue.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
                    } else if (value === '') {
                      setRendaInput('');
                    }
                  }}
                  className="w-full pl-12 pr-4 py-3 text-lg font-semibold text-center bg-muted border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                />
              </div>
            </div>
            
            {/* Resultados da divisão */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <div className="bg-blue-500/10 rounded-xl p-4 text-center border border-blue-500/20">
                <div className="flex items-center justify-center gap-1 text-blue-500 mb-1">
                  <Home className="h-4 w-4" />
                  <span className="text-xs font-medium">50%</span>
                </div>
                <div className="text-lg md:text-xl font-bold text-blue-500">
                  {formatCalculatedValue(rendaCalculada * 0.5)}
                </div>
                <div className="text-xs text-muted-foreground">Necessidades</div>
              </div>
              
              <div className="bg-purple-500/10 rounded-xl p-4 text-center border border-purple-500/20">
                <div className="flex items-center justify-center gap-1 text-purple-500 mb-1">
                  <ShoppingBag className="h-4 w-4" />
                  <span className="text-xs font-medium">30%</span>
                </div>
                <div className="text-lg md:text-xl font-bold text-purple-500">
                  {formatCalculatedValue(rendaCalculada * 0.3)}
                </div>
                <div className="text-xs text-muted-foreground">Desejos</div>
              </div>
              
              <div className="bg-green-500/10 rounded-xl p-4 text-center border border-green-500/20">
                <div className="flex items-center justify-center gap-1 text-green-500 mb-1">
                  <PiggyBank className="h-4 w-4" />
                  <span className="text-xs font-medium">20%</span>
                </div>
                <div className="text-lg md:text-xl font-bold text-green-500">
                  {formatCalculatedValue(rendaCalculada * 0.2)}
                </div>
                <div className="text-xs text-muted-foreground">Poupança</div>
              </div>
            </div>
            
            {/* Barra visual */}
            <div className="h-8 rounded-full overflow-hidden flex mb-6 shadow-inner">
              <div className="bg-gradient-to-r from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-bold" style={{width: '50%'}}>
                50%
              </div>
              <div className="bg-gradient-to-r from-purple-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold" style={{width: '30%'}}>
                30%
              </div>
              <div className="bg-gradient-to-r from-green-500 to-green-600 flex items-center justify-center text-white text-xs font-bold" style={{width: '20%'}}>
                20%
              </div>
            </div>
            
            {/* Diferencial IA */}
            <div className="flex items-center justify-center gap-3 text-center">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <Brain className="h-5 w-5 text-primary" />
              </div>
              <p className="text-foreground text-sm">
                <span className="font-semibold">IA integrada:</span>{' '}
                <span className="text-muted-foreground">
                  Classificamos suas categorias automaticamente
                </span>
              </p>
            </div>
          </div>
        </div>
      </AnimatedSection>

      <div id="recursos" className="scroll-mt-6" />
      {/* Features Section */}
      <AnimatedSection className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
              Tudo que Você Precisa em Um Só Lugar
            </h2>
            <p className="text-muted-foreground text-lg">
              Simples como uma planilha, poderoso como um sistema profissional
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="rounded-2xl border-border/60 shadow-sm hover:-translate-y-1 hover:border-primary/40 hover:shadow-md transition-all">
                <CardContent className="p-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">{feature.title}</h3>
                  <p className="text-muted-foreground">{feature.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AnimatedSection>

      {/* Competitor Comparison Section */}
      <AnimatedSection className="py-16 md:py-24">
        <div className="max-w-5xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
              Por Que Escolher o FinanceApp?
            </h2>
            <p className="text-muted-foreground text-lg">
              Veja como nos comparamos com outras soluções do mercado
            </p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="p-4 text-left text-foreground font-semibold border-b border-border">Recurso</th>
                  <th className="p-4 text-center border-b border-border">
                    <div className="flex flex-col items-center gap-1">
                      <span className="text-primary font-bold text-lg">FinanceApp</span>
                      <span className="text-xs text-muted-foreground">R$ 97/ano</span>
                    </div>
                  </th>
                  <th className="p-4 text-center text-foreground border-b border-border">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-semibold">Planilhas</span>
                      <span className="text-xs text-muted-foreground">Grátis</span>
                    </div>
                  </th>
                  <th className="p-4 text-center text-foreground border-b border-border">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-semibold">Outros Apps</span>
                      <span className="text-xs text-muted-foreground">R$ 20-50/mês</span>
                    </div>
                  </th>
                  <th className="p-4 text-center text-foreground border-b border-border">
                    <div className="flex flex-col items-center gap-1">
                      <span className="font-semibold">Contador</span>
                      <span className="text-xs text-muted-foreground">R$ 200+/mês</span>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  { feature: "Fácil de usar", financeapp: true, planilhas: false, outros: false, contador: true },
                  { feature: "Método 50-30-20 com IA", financeapp: true, planilhas: false, outros: false, contador: false },
                  { feature: "Gestão de cartões de crédito", financeapp: true, planilhas: false, outros: true, contador: false },
                  { feature: "Filtros avançados e edição em massa", financeapp: true, planilhas: false, outros: false, contador: false },
                  { feature: "Controle de métodos de pagamento", financeapp: true, planilhas: false, outros: true, contador: false },
                  { feature: "Dashboard visual", financeapp: true, planilhas: false, outros: true, contador: false },
                  { feature: "Relatórios DRE", financeapp: true, planilhas: false, outros: false, contador: true },
                  { feature: "Orçamento com comparativos", financeapp: true, planilhas: false, outros: false, contador: true },
                  { feature: "Acesso no celular", financeapp: true, planilhas: false, outros: true, contador: false },
                  { feature: "Pagamento anual", financeapp: true, planilhas: true, outros: false, contador: false },
                  { feature: "Sem mensalidades", financeapp: true, planilhas: true, outros: false, contador: false },
                  { feature: "Atualizações gratuitas", financeapp: true, planilhas: false, outros: false, contador: false },
                ].map((row, index) => (
                  <tr key={index} className={index % 2 === 0 ? "bg-muted/30" : ""}>
                    <td className="p-4 text-foreground font-medium">{row.feature}</td>
                    <td className="p-4 text-center">
                      {row.financeapp ? (
                        <Check className="h-6 w-6 text-financial-income mx-auto" />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {row.planilhas ? (
                        <Check className="h-5 w-5 text-muted-foreground mx-auto" />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {row.outros ? (
                        <Check className="h-5 w-5 text-muted-foreground mx-auto" />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {row.contador ? (
                        <Check className="h-5 w-5 text-muted-foreground mx-auto" />
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          <div className="mt-8 text-center">
            <p className="text-muted-foreground mb-4">
              Acesso completo por <strong className="text-primary">apenas R$ 97/ano</strong>
            </p>
          </div>
        </div>
      </AnimatedSection>

      {/* Why This System Section */}
      <AnimatedSection className="py-16 md:py-24">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-4">
              Por Que Este Sistema é Diferente?
            </h2>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-financial-income/20 flex items-center justify-center mx-auto">
                <Clock className="h-8 w-8 text-financial-income" />
              </div>
              <h3 className="text-xl font-semibold">Setup em 2 Minutos</h3>
              <p className="text-muted-foreground">Cadastre-se e comece a usar imediatamente. Sem configurações complicadas.</p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto">
                <TrendingUp className="h-8 w-8 text-primary" />
              </div>
              <h3 className="text-xl font-semibold">Visão Clara</h3>
              <p className="text-muted-foreground">Saiba exatamente para onde vai cada centavo do seu dinheiro.</p>
            </div>
            
            <div className="text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-financial-expense/20 flex items-center justify-center mx-auto">
                <Shield className="h-8 w-8 text-financial-expense" />
              </div>
              <h3 className="text-xl font-semibold">Dados Seguros</h3>
              <p className="text-muted-foreground">Acesse suas informações financeiras pela sua conta.</p>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Guarantee Section */}
      <AnimatedSection className="py-16 md:py-24">
        <div className="max-w-3xl mx-auto px-4">
          <Card className="border-2 border-financial-income/30 bg-financial-income/5">
            <CardContent className="p-8 md:p-12 text-center">
              <div className="w-20 h-20 rounded-full bg-financial-income/20 flex items-center justify-center mx-auto mb-6">
                <Shield className="h-10 w-10 text-financial-income" />
              </div>
              <h2 className="text-3xl font-bold text-foreground mb-4">
                Garantia Incondicional de 7 Dias
              </h2>
              <p className="text-lg text-muted-foreground mb-6">
                Se por qualquer motivo você não gostar do sistema, basta enviar um e-mail 
                dentro de 7 dias e devolvemos <strong>100% do seu dinheiro</strong>. 
                Sem perguntas, sem burocracia.
              </p>
              <p className="text-foreground font-medium">
                Você não tem nada a perder. O risco é todo nosso!
              </p>
            </CardContent>
          </Card>
          
          {/* Security Seals */}
          <div className="mt-12 flex flex-wrap justify-center gap-6 md:gap-10">
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                <Lock className="h-7 w-7 text-foreground" />
              </div>
              <span className="text-xs text-muted-foreground font-medium">Pagamento<br />Online</span>
            </div>
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                <ShieldCheck className="h-7 w-7 text-foreground" />
              </div>
              <span className="text-xs text-muted-foreground font-medium">Dados<br />Protegidos</span>
            </div>
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                <CreditCard className="h-7 w-7 text-foreground" />
              </div>
              <span className="text-xs text-muted-foreground font-medium">Cartão ou<br />PIX</span>
            </div>
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center">
                <BadgeCheck className="h-7 w-7 text-foreground" />
              </div>
              <span className="text-xs text-muted-foreground font-medium">Compra<br />Garantida</span>
            </div>
          </div>
        </div>
      </AnimatedSection>

      <div id="planos" className="scroll-mt-6" />
      {/* Final CTA Section */}
      <AnimatedSection className="py-16 md:py-24 bg-gradient-to-br from-primary/5 via-background to-financial-income/5">
        <div className="max-w-4xl mx-auto px-4">
          <Card className="border-2 border-primary/30 shadow-2xl">
            <CardContent className="p-8 md:p-12">
              <div className="text-center space-y-6">
                <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground">
                  Comece Hoje Mesmo!
                </h2>
                
                <p className="text-lg text-muted-foreground">
                  Tenha acesso completo ao sistema durante 12 meses
                </p>

                <div className="bg-muted/50 rounded-xl p-6 space-y-4">
                  <p className="font-semibold text-foreground">Tudo isso está incluso:</p>
                  <div className="grid md:grid-cols-2 gap-3 text-left">
                    {included.map((item, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <Check className="h-5 w-5 text-financial-income flex-shrink-0" />
                        <span className="text-foreground">{item}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4">
                  <div className="flex flex-wrap items-baseline justify-center gap-2 mb-2">
                    
                    <span className="text-4xl sm:text-5xl font-bold tracking-tight text-primary">R$ 97,00/ano</span>
                  </div>
                  <p className="text-muted-foreground mb-6">Pagamento anual • Acesso completo</p>
                  
                  <Button 
                    size="lg" 
                    onClick={handleCTA}
                    className="w-full sm:w-auto whitespace-normal text-base sm:text-xl px-5 sm:px-12 py-5 sm:py-8 h-auto bg-primary hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    QUERO COMEÇAR AGORA
                    <ArrowRight className="ml-2 h-6 w-6" />
                  </Button>
                  
                  <p className="text-sm text-muted-foreground mt-4 flex items-center justify-center gap-2">
                    <Shield className="h-4 w-4" />
                    7 dias de garantia • Pagamento seguro
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </AnimatedSection>

      {/* Footer */}
      <footer className="py-8 border-t border-border">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-muted-foreground text-sm">
              © {new Date().getFullYear()} FinanceApp. Todos os direitos reservados.
            </p>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Termos de Uso</a>
              <a href="#" className="hover:text-foreground transition-colors">Política de Privacidade</a>
              <a href="#" className="hover:text-foreground transition-colors">Contato</a>
            </div>
          </div>
        </div>
      </footer>

      {/* WhatsApp Floating Button */}
      <a
        href="https://wa.me/5532999026311?text=Vim%20da%20p%C3%A1gina%20FinanceApp%20e%20queria%20tirar%20uma%20d%C3%BAvida"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg transition-transform hover:scale-110 hover:shadow-xl"
        aria-label="Contato via WhatsApp"
      >
        <MessageCircle className="h-7 w-7" />
      </a>
    </div>
  );
};

export default Landing;
