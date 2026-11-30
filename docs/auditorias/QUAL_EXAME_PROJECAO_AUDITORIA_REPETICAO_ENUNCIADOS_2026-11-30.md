# Auditoria de repetição textual — Qual Exame? Qual Projeção?

Data: 30/11/2026 — 15:04 (Fortaleza)
Branch: `preview/recuperacao-isolada-20261117`
HEAD de referência: `546baa359fdaa7b37dfb7255044a2ee5c5d59513`
Banco: `dados/novos-desafios/qual-exame-qual-projecao.json`
Blob SHA do banco: `e84a7448623818a3f1610f056d43cdbd4e8a7cf0`
Escopo: auditoria automatizada de consistência editorial; somente leitura do banco.

## Integridade estrutural observada

- 50 itens no banco.
- 50/50 com quatro alternativas e gabarito apontando para uma alternativa existente.
- Nenhum ID duplicado.
- Todos os itens possuem metadados de referência (título, localizador e caminho).
- Distribuição de revisão: 13 `pendente_revisao_editorial`, 8 `confrontado_aguarda_auditoria_2`, 12 `requer_aprofundamento_clinico`, 17 `requer_reescrita`.
- Todos os 50 itens estão classificados como caninos; não há cobertura de outras espécies nesta versão.

## Repetição exata de enunciados

Foram encontrados cinco grupos de enunciados literalmente repetidos, totalizando 15 ocorrências:

| Enunciado-base | IDs | Contextos |
|---|---|---|
| Direção do feixe em projeção laterolateral | FEI-031, FEI-033, FEI-043 | Abdômen, tórax e pelve |
| Direção do feixe em projeção ventrodorsal | FEI-032, FEI-034, FEI-044 | Abdômen, tórax e pelve |
| Direção do feixe em projeção mediolateral | FEI-036, FEI-038, FEI-040, FEI-045, FEI-048 | Ombro/braço, cotovelo, carpo, coxa/joelho e tarso |
| Direção do feixe em projeção craniocaudal | FEI-039, FEI-046 | Cotovelo/antebraço e joelho |
| Abreviação da projeção laterolateral | CRA-048, COL-050 | Crânio e coluna torácica |

Os grupos FEI-031 a FEI-048 listados acima já estão marcados no próprio banco como `requer_reescrita`. A repetição, portanto, é um problema editorial conhecido e ainda não resolvido, não uma falha nova de gabarito. Os itens CRA-048 e COL-050 permanecem pendentes de revisão editorial.

## Interpretação e decisão

1. A repetição dos enunciados-base é parcialmente legítima para testar a mesma direção em regiões distintas, mas reduz a variedade cognitiva quando a tarefa se limita a repetir a definição do feixe.
2. Não alterar automaticamente os itens nem os gabaritos. A reescrita deve converter cada contexto em decisão de protocolo/posicionamento própria da região, sem inventar recomendações não sustentadas pelas fontes.
3. Priorizar os grupos FEI já classificados como `requer_reescrita`; revisar CRA-048 e COL-050 quanto à redundância, pertinência e qualidade dos distratores.
4. A cobertura exclusivamente canina deve ser tratada como limitação de escopo do banco atual, não como defeito individual de cada questão. A ampliação para felinos, grandes animais e silvestres depende de fontes específicas verificadas.
5. Nenhum item é promovido a aprovado por esta auditoria. Permanecem necessários o confronto científico por página, a segunda passagem editorial e a validação final consolidada prevista pelo usuário.

## Reprodutibilidade

A contagem foi feita sobre o JSON no HEAD indicado. A comparação de enunciados removeu espaços redundantes e diferenças de caixa, sem alterar pontuação ou conteúdo. IDs, estados, gabaritos e localizadores foram extraídos diretamente do banco.

## Segurança e rollback

Nenhum dado do banco, código de jogo, layout, branch de produção ou implantação foi alterado. Foi criado apenas este registro documental na branch isolada. Rollback: reverter exclusivamente o commit deste documento, sem tocar no banco original.
