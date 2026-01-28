
# Plano: Corrigir Erro de Tela em Branco ao Pesquisar em Lançamentos

## Problema Identificado

A função `formatCurrency` está sendo usada na linha 384 dentro do filtro de pesquisa, mas só é definida na linha 496. Isso causa um erro de referência que faz a tela ficar em branco.

```text
Linha 384: formatCurrency(lancamento.valor)  ← USO (antes da definição)
Linha 496: const formatCurrency = ...         ← DEFINIÇÃO
```

## Solução

Mover a definição de `formatCurrency` para ANTES de ser usada no filtro.

### Arquivo: `src/pages/Lancamentos.tsx`

**Alteração**: Mover a função `formatCurrency` das linhas 496-501 para logo após as declarações de estado e antes do filtro (por volta da linha 122).

### Código a mover:

```typescript
const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value);
};
```

## Resumo das Mudanças

| Ação | Linha Atual | Nova Posição |
|------|-------------|--------------|
| Remover definição | 496-501 | - |
| Adicionar definição | - | ~122 (antes do useEffect) |

## Resultado Esperado

- A pesquisa funcionará normalmente sem causar erro
- A tela não ficará mais em branco ao digitar valores no filtro
- A barra de resumo continuará funcionando corretamente
