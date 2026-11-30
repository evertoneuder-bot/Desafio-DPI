# Triagem editorial objetiva — comprimento das alternativas no banco QP

Data: 30/11/2026 — 12:06 (Fortaleza)  
Branch: `preview/recuperacao-isolada-20261117`  
Banco inspecionado: `dados/novos-desafios/qual-exame-qual-projecao.json`  
Blob SHA consultado: `e84a7448623818a3f1610f056d43cdbd4e8a7cf0`  
Escopo: leitura automatizada dos 50 itens; nenhuma alteração no banco.

## Método

Para cada item, foram contados os caracteres do texto de cada alternativa e comparado o comprimento da alternativa correta com o máximo e a mediana dos quatro comprimentos. É uma triagem de risco de pista visual, não uma avaliação semântica: alternativas curtas podem ser corretas legitimamente e a igualdade de comprimentos não prova qualidade.

## Resultado

- Itens inspecionados: **50**.
- Alternativa correta empatada no maior comprimento: **14/50 (28%)**.
- Alternativa correta pelo menos 1,35 vez a mediana dos comprimentos: **6/50 (12%)**.
- Itens já marcados como aprovados no banco: **0/50**.

### Prioridade alta para revisão manual

| ID | Comprimento correto | Mediana | Razão | Observação |
|---|---:|---:|---:|---|
| QP-RX-PRO-030 | 43 | 18,5 | 2,32 | Maior risco estatístico de pista pelo comprimento |
| QP-RX-PRO-021 | 42 | 18,5 | 2,27 | Maior risco estatístico de pista pelo comprimento |
| QP-RX-PRO-018 | 50 | 26 | 1,92 | Já pendente de suporte específico; maior alternativa |
| QP-RX-CER-010 | 31 | 21 | 1,48 | Correta é a mais longa |
| QP-RX-PRO-027 | 27 | 18,5 | 1,46 | Correta é a mais longa |
| QP-RX-JOE-008 | 30 | 21,5 | 1,40 | Correta é a mais longa |

Outros itens com a correta empatada como maior: QP-RX-NOM-001, COT-004, OMB-005, PEL-007, TAR-009, PRO-023, PRO-026 e PRO-029.

## Decisão

1. Não alterar automaticamente alternativas: o balanceamento deve preservar precisão anatômica, clínica e técnica.
2. Revisar primeiro os seis itens da tabela, verificando se o comprimento revela a resposta e se os distratores são plausíveis e homogêneos.
3. Manter os 50 itens não homologados. Esta métrica não substitui as duas passagens científicas, revisão de gabarito, referências e avaliação editorial.
4. A triagem não constitui aprovação nem integração jogável.

## Reprodutibilidade

A métrica foi calculada diretamente do JSON consultado, usando `text.length` por alternativa; a mediana é a média dos dois valores centrais após ordenação. O registro não modifica o banco original.

## Rollback

Arquivo documental novo e isolado. O JSON e o código do jogo permanecem intactos.