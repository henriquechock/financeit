import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle, ExternalLink } from 'lucide-react';

export default function Obrigado() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 flex items-center justify-center p-4">
      <Card className="max-w-lg w-full text-center border-none shadow-2xl">
        <CardContent className="pt-12 pb-10 px-8 space-y-6">
          <div className="flex justify-center">
            <div className="h-20 w-20 rounded-full bg-income/10 flex items-center justify-center">
              <CheckCircle className="h-12 w-12 text-income" />
            </div>
          </div>
          
          <div className="space-y-3">
            <h1 className="font-display text-3xl font-bold text-foreground">
              Obrigado pela sua compra!
            </h1>
            <p className="text-muted-foreground text-lg">
              Sua compra foi realizada com sucesso. Agora você tem acesso vitalício ao FinanceIT.
            </p>
          </div>

          <div className="pt-4 space-y-4">
            <p className="text-sm text-muted-foreground">
              Clique no botão abaixo para criar sua conta e começar a usar o sistema.
            </p>
            <Button 
              size="lg" 
              className="w-full text-lg py-6"
              asChild
            >
              <a href="https://financeit.lovable.app/auth" target="_blank" rel="noopener noreferrer">
                Cadastre aqui para usar
                <ExternalLink className="ml-2 h-5 w-5" />
              </a>
            </Button>
          </div>

          <p className="text-xs text-muted-foreground pt-4">
            Se tiver qualquer dúvida, entre em contato com nosso suporte.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
