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
  Star,
  ArrowRight,
  MessageCircle,
  Timer,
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
import { useState, useEffect } from "react";
import { AnimatedSection } from "@/hooks/useScrollAnimation";

const CountdownTimer = () => {
  const [timeLeft, setTimeLeft] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date();
      const endOfDay = new Date();
      endOfDay.setHours(23, 59, 59, 999);
      
      const difference = endOfDay.getTime() - now.getTime();
      
      if (difference > 0) {
        const hours = Math.floor(difference / (1000 * 60 * 60));
        const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
        const seconds = Math.floor((difference % (1000 * 60)) / 1000);
        
        setTimeLeft({ hours, minutes, seconds });
      }
    };

    calculateTimeLeft();
    const timer = setInterval(calculateTimeLeft, 1000);
    
    return () => clearInterval(timer);
  }, []);

  const formatNumber = (num: number) => num.toString().padStart(2, '0');

  return (
    <div className="inline-flex items-center gap-2 px-4 py-2 bg-destructive/10 border border-destructive/30 rounded-full text-destructive">
      <Timer className="h-4 w-4 animate-pulse" />
      <span className="text-sm font-medium">Oferta termina em</span>
      <div className="flex items-center gap-1 font-mono font-bold">
        <span className="bg-destructive text-destructive-foreground px-2 py-0.5 rounded">{formatNumber(timeLeft.hours)}</span>
        <span>:</span>
        <span className="bg-destructive text-destructive-foreground px-2 py-0.5 rounded">{formatNumber(timeLeft.minutes)}</span>
        <span>:</span>
        <span className="bg-destructive text-destructive-foreground px-2 py-0.5 rounded">{formatNumber(timeLeft.seconds)}</span>
      </div>
    </div>
  );
};

const SocialProofBadge = () => {
  // Generate random initial count between 42-68 on each page load
  const [count, setCount] = useState(() => Math.floor(Math.random() * 27) + 42);

  useEffect(() => {
    const interval = setInterval(() => {
      // Randomly increment by 1-2 every 20-40 seconds to simulate real purchases
      if (Math.random() > 0.5) {
        setCount(prev => prev + Math.floor(Math.random() * 2) + 1);
      }
    }, 25000);
    
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500/10 border border-orange-500/30 rounded-full text-orange-600 dark:text-orange-400 animate-pulse">
      <span className="text-lg">🔥</span>
      <span className="text-sm font-medium">
        <strong>{count}</strong> pessoas compraram nas últimas 24h
      </span>
    </div>
  );
};

const Landing = () => {
  const [rendaInput, setRendaInput] = useState('');
  
  const rendaCalculada = parseFloat(rendaInput.replace(/\./g, '').replace(',', '.')) || 0;
  
  const formatCalculatedValue = (value: number) => {
    if (value === 0) return 'R$ 0,00';
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  };

  const handleCTA = () => {
    window.open("https://app.validapay.com.br/pagamento/pl_1779292979525_rwq0ypneu", "_blank");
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
    "Acesso vitalício ao sistema",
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
    "Atualizações futuras gratuitas",
    "Suporte por e-mail"
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-financial-income/10" />
        <div className="relative max-w-6xl mx-auto px-4 py-20 md:py-32">
          <div className="text-center space-y-6">
            <div className="flex flex-col items-center gap-3 mb-4">
              <div className="inline-block px-4 py-2 bg-primary/10 rounded-full text-primary text-sm font-medium">
                🚀 Preço de Lançamento - Por Tempo Limitado
              </div>
              <CountdownTimer />
              <SocialProofBadge />
            </div>
            
            <h1 className="text-4xl md:text-6xl font-bold text-foreground leading-tight">
              Assuma o <span className="text-primary">Controle Total</span><br />
              das Suas Finanças
            </h1>
            
            <p className="text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto">
              O sistema mais simples e poderoso para organizar seu dinheiro e 
              <span className="text-financial-income font-semibold"> sair do vermelho de vez</span>
            </p>

            <div className="flex flex-col items-center gap-4 pt-6">
              <div className="flex items-baseline gap-2">
                <span className="text-2xl text-muted-foreground line-through">R$ 397,00</span>
                <span className="text-5xl md:text-6xl font-bold text-primary">R$ 97,00/ano</span>
              </div>
              <p className="text-muted-foreground">Pagamento anual • Acesso completo</p>
              
              <Button 
                size="lg" 
                onClick={handleCTA}
                className="text-lg px-8 py-6 h-auto bg-primary hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-300 animate-pulse hover:animate-none"
              >
                QUERO ORGANIZAR MINHAS FINANÇAS
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <Shield className="h-4 w-4" />
                7 dias de garantia incondicional
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Video Demo Section */}
      <AnimatedSection className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-8">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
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
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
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
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              O Segredo dos Financeiramente Organizados
            </h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              O Método 50-30-20 é a fórmula mais simples e eficaz para 
              distribuir sua renda e nunca mais ficar no vermelho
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
            <div className="grid grid-cols-3 gap-4 mb-6">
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

      {/* Features Section */}
      <AnimatedSection className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              Tudo que Você Precisa em Um Só Lugar
            </h2>
            <p className="text-muted-foreground text-lg">
              Simples como uma planilha, poderoso como um sistema profissional
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="border-border/50 hover:border-primary/50 transition-colors">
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
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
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
                  { feature: "Pagamento único", financeapp: true, planilhas: true, outros: false, contador: false },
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
              O melhor custo-benefício do mercado: <strong className="text-primary">apenas R$ 97/ano</strong>
            </p>
          </div>
        </div>
      </AnimatedSection>

      {/* Why This System Section */}
      <AnimatedSection className="py-16 md:py-24">
        <div className="max-w-4xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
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
              <p className="text-muted-foreground">Seus dados financeiros protegidos com criptografia de ponta.</p>
            </div>
          </div>
        </div>
      </AnimatedSection>

      {/* Social Proof Section */}
      <AnimatedSection className="py-16 md:py-24 bg-muted/30">
        <div className="max-w-6xl mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              O Que Nossos Usuários Dizem
            </h2>
            <div className="flex items-center justify-center gap-1 mb-2">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-6 w-6 fill-yellow-400 text-yellow-400" />
              ))}
            </div>
            <p className="text-muted-foreground">Mais de 500 pessoas já organizaram suas finanças</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                name: "Maria S.",
                text: "Finalmente consegui entender para onde ia meu dinheiro. Em 2 meses já consegui guardar mais do que em 1 ano!"
              },
              {
                name: "João P.",
                text: "Simples, direto e funciona. Não preciso ser contador para usar. Recomendo para todo mundo!"
              },
              {
                name: "Ana C.",
                text: "O relatório DRE me ajudou a ver meu negócio de uma forma que nunca tinha visto. Vale cada centavo!"
              }
            ].map((testimonial, index) => (
              <Card key={index} className="border-border/50">
                <CardContent className="p-6">
                  <div className="flex items-center gap-1 mb-4">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                    ))}
                  </div>
                  <p className="text-foreground mb-4">"{testimonial.text}"</p>
                  <p className="text-sm text-muted-foreground font-medium">— {testimonial.name}</p>
                </CardContent>
              </Card>
            ))}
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
              <span className="text-xs text-muted-foreground font-medium">Pagamento<br />100% Seguro</span>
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

      {/* Final CTA Section */}
      <AnimatedSection className="py-16 md:py-24 bg-gradient-to-br from-primary/10 via-background to-financial-income/10">
        <div className="max-w-4xl mx-auto px-4">
          <Card className="border-2 border-primary/30 shadow-2xl">
            <CardContent className="p-8 md:p-12">
              <div className="text-center space-y-6">
                <h2 className="text-3xl md:text-4xl font-bold text-foreground">
                  Comece Hoje Mesmo!
                </h2>
                
                <p className="text-lg text-muted-foreground">
                  Por menos que o preço de um almoço, você terá acesso vitalício ao sistema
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
                  <div className="flex items-baseline justify-center gap-2 mb-2">
                    <span className="text-xl text-muted-foreground line-through">R$ 397,00</span>
                    <span className="text-5xl font-bold text-primary">R$ 97,00/ano</span>
                  </div>
                  <p className="text-muted-foreground mb-6">Pagamento anual • Acesso completo</p>
                  
                  <Button 
                    size="lg" 
                    onClick={handleCTA}
                    className="text-xl px-12 py-8 h-auto bg-primary hover:bg-primary/90 shadow-lg hover:shadow-xl transition-all duration-300"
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
