# Auditoria estrutural dos bancos de novos desafios — 2026-11-30

## Escopo e método
Leitura somente da branch `preview/recuperacao-isolada-20261117` no repositório `evertoneuder-bot/Desafio-DPI`. Os quatro JSON foram baixados pela API de conteúdo do GitHub e analisados em memória. Nenhum banco, questão, gabarito ou arquivo de imagem foi alterado. Esta auditoria mede estrutura e metadados; **não substitui** leitura das páginas-fonte nem revisão científica/editorial.

## Resultados reproduzíveis
| Banco | Registros | IDs únicos | Estrutura básica (4 alternativas, IDs/gabarito e textos) | Situação declarada |
|---|---:|---:|---:|---|
| DPI Integrado | 40 | 40 | 40 | em_preparacao |
| Qual Exame? Qual Projeção? | 50 | 50 | 50 | em_preparacao |
| Desafio do Olhar | 50 | 50 | 50 | roteiros_baseados_em_pdfs_aguardam_imagens_autorizadas |
| Telerradiologia Clínica | 10 | 10 | 0 | rascunho_nao_integrado |

### Revisão
- DPI Integrado: 10 itens marcados `pendente_revisao_cientifica_1` e 30 `rascunho_pendente_dupla_auditoria`.
- Qual Exame? Qual Projeção?: 13 `pendente_revisao_editorial`, 8 `confrontado_aguarda_auditoria_2`, 12 `requer_aprofundamento_clinico` e 17 `requer_reescrita`.
- Desafio do Olhar: 50 `bloqueado_sem_imagem_autorizada`; todos sem imagens anexadas.
- Telerradiologia Clínica: 10 `pendente_dupla_auditoria`.
- Nos quatro bancos, nenhum dos 150 itens possui os campos de aprovação `scientific_review_1`, `scientific_review_2` e `editorial_review` preenchidos. Portanto, nenhum foi contado como homologado pelo critério estrito do carregador `modulos.js`.

### Referências e imagens
- DPI Integrado: 40/40 referências com `verified=true` e localizador preenchido (metadado; não revalidado nesta auditoria).
- Qual Exame? Qual Projeção?: 59 referências com `verified=true` e localizador preenchido (metadado; não revalidado nesta auditoria).
- Desafio do Olhar: 50 referências com `verified=true` e localizador preenchido, mas 0 imagens; os 50 itens permanecem bloqueados para uso visual.
- Telerradiologia Clínica: 0/15 referências com `verified=true` e localizador preenchido.

### Indicador editorial para revisão humana
O gabarito tem texto maior que a média das quatro alternativas em 30/40 itens do DPI Integrado, 15/50 de Qual Exame? Qual Projeção?, 35/50 do Desafio do Olhar e 1/10 de Telerradiologia Clínica. É apenas um **sinalizador de triagem**, não prova de gabarito dedutível: o comprimento isolado não avalia qualidade semântica. Priorizar esses itens na revisão de equilíbrio dos distratores.

## Compatibilidade do carregador
O arquivo `expansao-dpi/modulos.js`:
1. Falha de modo seguro se qualquer banco não carregar, impedindo a verificação global de duplicações.
2. Exige quatro alternativas únicas, justificativas por alternativa, referência verificada com título/localizador, dupla revisão científica e aprovação editorial para liberar itens no modo validado.
3. Para o módulo visual, exige exatamente uma imagem com origem, licença/permissão, anonimização e diagnóstico de referência; a ausência dessas evidências mantém os itens indisponíveis.
4. Oferece modo preliminar separado, sem pontuação/ranking oficial, que não deve ser confundido com homologação.

## Limites
- Não foram executadas duas passagens científicas/editoriais contra páginas de PDFs nesta rodada.
- Não foi feita validação visual de imagens em navegador ou em dispositivos móveis.
- Não foi alterado código, bancos, layout, deploy, produção ou ranking.
- A presença de metadados de referência não comprova que cada página citada foi consultada nesta execução.

## Proveniência técnica
- `dados/novos-desafios/dpi-integrado.json` — blob `e4f5a557e4c6476cceabbbae3a70dd6e0794ef5b`
- `dados/novos-desafios/qual-exame-qual-projecao.json` — blob `e84a7448623818a3f1610f056d43cdbd4e8a7cf0`
- `dados/novos-desafios/desafio-do-olhar.json` — blob `e504c1fdb0739e84a95e97938ce49db2ee3c30b7`
- `dados/novos-desafios/telerradiologia-clinica.json` — blob `18311fc7b1992306c37cb5f71d9a7de572c8ae46`
- `expansao-dpi/modulos.js` — blob `8f61f81bc0f6dcd022d0087f160c7c3e3972d0af`
- Referência do código: commit `2818915a135f1badca9e2eb4046ff99c9a70a782` (`Integra 70 questões aprovadas do Desafio DPI`).

## Próximo critério de aceite
Não mudar nenhum item para aprovado sem registrar as duas revisões e evidência de fonte/página efetivamente consultada. Não liberar Desafio do Olhar sem imagem autorizada e anonimizada. Integrar Telerradiologia somente após completar estrutura, referências e revisão. Executar testes automatizados e fluxo em navegador após correção, sem publicar em produção.
