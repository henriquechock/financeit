# Atualizar preço para R$ 97,00 por ano

## Situação atual

Ao verificar o código em `src/pages/Landing.tsx`, o valor **29,90 não existe mais** — ele já foi substituído anteriormente. Atualmente as duas seções de preço (topo e seção final) mostram:

- `R$ 397,00` (riscado)
- `R$ 97,00` (em destaque)
- Texto: "Pagamento anual • Acesso completo"

A imagem enviada mostra o estado antigo (provavelmente cache do navegador ou versão publicada antes da última atualização).

## O que será feito

Para deixar explícito que se trata de cobrança anual, ajustar o preço destacado nas duas seções:

- Linha 233 e 777: trocar `R$ 97,00` por `R$ 97,00/ano`

Assim o usuário vê claramente "R$ 97,00/ano" ao lado do valor riscado de R$ 397,00.

## Arquivos alterados

- `src/pages/Landing.tsx` (2 linhas)

## Observação

Depois de aplicar, recomendo dar um **hard refresh** (Ctrl+Shift+R) no preview para limpar o cache e ver o valor atualizado.
