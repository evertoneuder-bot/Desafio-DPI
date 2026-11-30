# Rastreio de colisões de IDs — Qual Exame? Qual Projeção? (30/11/2026)

## Estado de partida
- Repositório: `evertoneuder-bot/Desafio-DPI`
- Branch isolada: `preview/recuperacao-isolada-20261117`
- HEAD conferido antes da análise: `22d4a7e1e4cc22df51c997c16ce58dda4abe1b21`
- Banco QP: `dados/novos-desafios/qual-exame-qual-projecao.json`, blob SHA `e84a7448623818a3f1610f056d43cdbd4e8a7cf0`
- Carregador: `expansao-dpi/modulos.js`, blob SHA `8f61f81bc0f6dcd022d0087f160c7c3e3972d0af`
- Auditor: `scripts/auditar-novos-desafios.mjs`, blob SHA `6324ce82dc33e4b37eddb878ca6f5e4c69ccd07d`
- Testes: `tests/auditor-novos-desafios.test.mjs`, blob SHA `3d604c134ed93908ff6872e6e6ee7e11f15232ff`

## Resultado do rastreio estático
1. O carregador `expansao-dpi/modulos.js` carrega os quatro bancos e constrói `idCounts` global. A função `unique(c)` exige que a ocorrência do ID seja exatamente uma em todos os bancos, além de unicidade do enunciado. Portanto, IDs duplicados não são escolhidos silenciosamente como se fossem um único caso: todas as ocorrências colidentes são excluídas da lista elegível.
2. O auditor `scripts/auditar-novos-desafios.mjs` também computa ocorrências globais de IDs e questões antes de avaliar cada banco; duplicaçōes entre bancos invalidam todas as ocorrências.
3. A suíte `tests/auditor-novos-desafios.test.mjs` inclui verificação da cardinalidade das filas editoriais de IDs duplicados, questões repetidas e evidências ausentes.
4. O fluxo está isolado em `expansao-dpi`; não há integração ao ranking/pontuação oficial indicada pelo relatório anterior.

## Colisões já identificadas no QP
- `QP-RX-FEI-048` e `QP-RX-CRA-048`
- `QP-RX-FEI-049` e `QP-RX-CRA-049`

As colisões são distintas por prefixo completo, mas o contador usa o ID integral normalizado; portanto, esses pares **não colidem entre si**. A análise anterior que os classificou como duplicados por sufixo estava incorreta. Cada ID completo é único no banco conforme os nomes mostrados. A pendência de IDs só permanece se houver repetição integral em outro banco ou outro registro; não foi demonstrada por estes dois pares.

## Decisão segura
- Não renomear IDs: os pares acima não são duplicados integrais e não justificam alteração.
- Não alterar banco, código, layout ou produção nesta passagem.
- A checagem estática confirma a barreira fail-closed do carregador, mas não substitui execução real da suíte nem teste de navegador.
- Próxima ação: corrigir a documentação anterior que tratou sufixos 048/049 como colisões, após rastrear as referências completas; então executar a suíte em CI e revisar os itens editoriais pendentes separadamente.

## Limitações
Não foi executado Node/teste local neste ciclo; leitura dos fontes e rastreio estático apenas. Nenhum teste deve ser declarado aprovado com base nesta inspeção.
