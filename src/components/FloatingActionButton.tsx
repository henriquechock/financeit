import { useState } from 'react';
import { Plus, X, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FloatingActionButtonProps {
  onNewReceita: () => void;
  onNewDespesa: () => void;
}

export function FloatingActionButton({ onNewReceita, onNewDespesa }: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col-reverse items-end gap-3">
      {/* Sub-actions */}
      <div className={cn(
        "flex flex-col-reverse gap-2 transition-all duration-200",
        isOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      )}>
        <Button
          size="lg"
          onClick={() => { onNewReceita(); setIsOpen(false); }}
          className="h-12 gap-2 bg-income hover:bg-income/90 text-white shadow-lg rounded-full px-4"
        >
          <ArrowUpRight className="h-5 w-5" />
          <span className="hidden sm:inline">Receita</span>
        </Button>
        <Button
          size="lg"
          onClick={() => { onNewDespesa(); setIsOpen(false); }}
          className="h-12 gap-2 bg-expense hover:bg-expense/90 text-white shadow-lg rounded-full px-4"
        >
          <ArrowDownRight className="h-5 w-5" />
          <span className="hidden sm:inline">Despesa</span>
        </Button>
      </div>

      {/* Main FAB */}
      <Button
        size="lg"
        onClick={() => setIsOpen(!isOpen)}
        className={cn(
          "h-14 w-14 rounded-full shadow-xl transition-all duration-200",
          isOpen 
            ? "bg-muted-foreground hover:bg-muted-foreground/90 rotate-45" 
            : "bg-primary hover:bg-primary/90"
        )}
      >
        {isOpen ? <X className="h-6 w-6" /> : <Plus className="h-6 w-6" />}
      </Button>
    </div>
  );
}
