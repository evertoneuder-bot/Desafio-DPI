# Aditivo de auditoria — POP localizado e confronto dos itens 011–019 (30/11/2026)

## Identificação da fonte recuperada
Foi localizado na Biblioteca EL-X VET o documento **POP de Radiologia Veterinária**, de Daniel dos Santos Baptista, Raio-X Vet, 85 páginas:
- Arquivo: `POPMANUALDERADIOLOGIAVETERINARIARAIOXVET(1).pdf`
- Referência de leitura: Files `turn26file1` (páginas PDF 1–53 consultadas em lotes; duplicata nominal `turn26file2` também retornou as mesmas páginas iniciais).
- Sumário: página PDF 11.
- A existência e identidade do POP estão confirmadas pelo título, autoria na página 1, declaração de finalidade como POP nas páginas 5–7 e sumário.

## Confronto dos itens QP-RX-PRO-011 a 019
| ID | Localizador do banco | Evidência encontrada no POP | Resultado documental e editorial |
|---|---:|---|---|
| PRO-011 | p. 25 | p. 23 descreve abdômen simples em LLD, LLE e VD/DV; p. 25 lista LLD, LLE e VD. | Gabarito tem suporte. Contexto fala apenas em LLD, mas pergunta cobra conjunto de três projeções: desalinhamento contexto–pergunta. |
| PRO-012 | p. 23 | p. 23 explica as funções distintas de LLD e LLE; p. 25 lista as três projeções. | Gabarito “lateral direita e lateral esquerda” tem suporte. Contexto menciona VD, mas pergunta pede o par de laterais: desalinhamento. |
| PRO-013 | p. 20 | p. 19 recomenda LLD, LLE e VD ou DV para campos pulmonares; p. 20 detalha LLD, LLE e VD. | Gabarito tem suporte. Contexto cita somente LLD, embora a pergunta descreva pesquisa pulmonar e peça protocolo completo: desalinhamento. |
| PRO-014 | p. 19 | p. 19 afirma que para avaliação dos campos pulmonares o ideal são LLD, LLE e VD ou DV, recomendando no mínimo três projeções LLD, LLE e VD. | Gabarito tem suporte direto. Contexto fala em VD, mas pergunta é sobre suspeita de doença pulmonar e conjunto de incidências: contextualização incompleta. |
| PRO-015 | p. 7 (outra fonte) | O POP, p. 19, menciona DV como alternativa ao VD; o outro manual de posicionamento, p. 7, ilustra DV torácica. | Direção DV é documentalmente sustentada. Item é apenas reconhecimento de sigla, com baixa exigência clínica; aprofundar ou substituir. |
| PRO-016 | p. 41 | p. 41 descreve ombro em ML neutra e CdCr; p. 42 repete o protocolo e a sinonímia escapuloumeral. | Gabarito tem suporte direto. Conferir se “ombro e braço” no contexto não amplia indevidamente a região estudada. |
| PRO-017 | p. 42 | p. 42 descreve ML neutra e CdCr para o ombro. | Gabarito tem suporte direto; item é muito próximo de PRO-016 e deve ser avaliado quanto à redundância. |
| PRO-018 | p. 39 | p. 39 orienta direcionar o feixe à região de interesse para evitar distorções/artefatos. | Princípio geral sustentado, mas há conflito material: contexto fala em cotovelo; pergunta e gabarito tratam do ombro/escapuloumeral. Não homologar; reescrever contexto ou pergunta e conferir a centralização específica. |
| PRO-019 | p. 43 | p. 43 descreve úmero em ML neutra e CrCd. | Gabarito tem suporte. Conflito material: contexto menciona cotovelo/antebraço, mas pergunta trata de fratura do úmero. Corrigir contexto antes de qualquer aprovação. |

## Correções de estado da busca
- A pendência anterior “POP não localizado” para PRO-011–019 está resolvida quanto à localização da fonte.
- Isso **não** significa aprovação dos nove itens: a revisão científica/editorial permanece pendente.
- O POP recomenda protocolos por região e múltiplas projeções, mas suas recomendações autorais não devem ser convertidas em regra universal para todos os pacientes sem considerar indicação, condição clínica, contenção, contraindicações e julgamento do médico-veterinário responsável.
- Página 19 do POP: protocolo torácico pulmonar LLD, LLE e VD (o texto também menciona DV como alternativa em trecho anterior).
- Página 23 e 25: abdômen simples LLD, LLE e VD.
- Página 41–42: ombro ML neutra e CdCr.
- Página 43: úmero ML neutra e CrCd.
- Página 39: princípio de centralizar/direcionar o feixe para a região de interesse.

## Riscos estruturais ainda abertos no banco
1. **Correção da triagem de IDs:** `QP-RX-FEI-048` e `QP-RX-CRA-048`, assim como `QP-RX-FEI-049` e `QP-RX-CRA-049`, não são IDs duplicados; os identificadores integrais diferem pelos prefixos FEI/CRA. O rastreio de `expansao-dpi/modulos.js` confirma contagem pelo ID integral normalizado. Não renomear esses registros.
2. FEI-031 a 040, FEI-042 a 046 e FEI-048/049 continuam com formulações repetitivas de direção do feixe, já marcadas para reescrita. A nova fonte não elimina a deficiência pedagógica.
3. PRO-016/017 são muito semelhantes; PRO-018/019 têm incompatibilidade de contexto.
4. Nenhum item foi promovido a homologado. Nenhum banco, código, layout ou ambiente publicado foi alterado.

## Próximo trabalho técnico
- A triagem de IDs integrais foi concluída por inspeção do carregador em `expansao-dpi/modulos.js`: `idCounts` normaliza o ID completo e `unique()` só admite registros cuja contagem global seja 1; não há justificativa para renomear os pares FEI/CRA.
- A segunda passagem documental dos itens PRO-020 a PRO-030 está registrada em arquivo próprio; não repetir essa conferência.
- Permanecem pendentes a revisão editorial dos FEI repetitivos, a resolução dos conflitos de contexto PRO-018/019 e a consolidação final do banco com as duas passagens exigidas.
- Esta conferência foi estática. Não houve execução da suíte, teste em navegador ou homologação de qualquer questão.
