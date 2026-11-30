# Auditoria complementar — Qual Exame? Qual Projeção? — POP localizado e confronto dos itens 011–019

Data: 30/11/2026 (Fortaleza)  
Branch: `preview/recuperacao-isolada-20261117`  
Base de código/banco consultada: commit de referência mais recente identificado na busca do repositório: `e452fe914ced6a2f015d436da96923781c46b14c` (a busca retornou-o como commit mais recente; não houve alteração no código ou banco).  
Arquivo do banco: `dados/novos-desafios/qual-exame-qual-projecao.json` — blob SHA `e84a7448623818a3f1610f056d43cdbd4e8a7cf0`.

## Fonte primária localizada

O documento antes considerado não localizado foi encontrado na Biblioteca EL-X VET:

- **POPMANUALDERADIOLOGIAVETERINARIARAIOXVET.pdf**
- 85 páginas PDF; 43.445.821 bytes.
- Autor indicado na capa e no material: **Daniel dos Santos Baptista**.
- Referência Library: `turn36file7`; arquivo `libfile_42af24be3eb48191877f22a1c1ca4f06`.
- A página 11 do PDF contém o índice; as páginas 19–20, 23–25, 39–46 e 47–53 foram consultadas nesta passagem complementar, além das páginas 1–18.

A obra se apresenta como guia prático/POP da rotina do próprio Raio-X Vet. Seu prefácio (p. 6) menciona padrão de duas projeções ortogonais e possíveis projeções adicionais. O texto também registra recomendações próprias do autor e experiência de serviço; portanto, não deve ser tratado automaticamente como consenso universal nem substituir a literatura técnica independente.

## Confronto documental dos itens anteriormente pendentes

| ID | Página PDF consultada | Evidência observada | Resultado documental |
|---|---:|---|---|
| QP-RX-PRO-011 | 25 | Abdômen simples: LLD, LLE e VD; indicações e avaliação por região. | Suporte direto ao conjunto do protocolo. Revisão editorial e clínica ainda necessária. |
| QP-RX-PRO-012 | 23 | Abdômen padrão: três projeções, LLD, LLE e VD ou DV, com diferenças de avaliação entre decúbitos. | Suporte direto ao conjunto de três projeções e ao par de laterais. |
| QP-RX-PRO-013 | 20 | Tórax: LLD, LLE e VD; complementos oblíquos conforme a dúvida. | Suporte direto ao protocolo descrito no enunciado. |
| QP-RX-PRO-014 | 19 | Para campos pulmonares, o texto recomenda LLD, LLE e VD ou DV; explicita mínimo de três projeções na recomendação do autor. | Suporte direto à resposta, mas a redação deve atribuir a recomendação ao POP, não apresentá-la como regra universal sem contextualização. |
| QP-RX-PRO-015 | 7 (outra fonte) | A página do material de posicionamento previamente consultado ilustra DV torácica. | Mantém suporte documental prévio; este POP adicional não foi necessário para o gabarito. |
| QP-RX-PRO-016 | 41 | Ombro padrão: mediolateral neutra e caudocranial, decúbito dorsal. | Suporte direto ao par de incidências. |
| QP-RX-PRO-017 | 42 | Repete o mesmo par do ombro padrão: mediolateral neutra e caudocranial. | Suporte direto ao conteúdo, mas forte sobreposição pedagógica com PRO-016; revisar para evitar duas questões equivalentes. |
| QP-RX-PRO-018 | 39 | O POP orienta direcionar o feixe para a região de interesse para evitar distorções/artefatos e afirma que cada região tem posicionamento próprio. | Suporte apenas geral. Não especifica centralização do ombro nem sustenta com precisão a pergunta clínica como está; manter pendente. |
| QP-RX-PRO-019 | 43 | Úmero/fratura: mediolateral neutra e craniocaudal; em fraturas, o texto descreve a possibilidade de caudocranial para evitar extensão do foco. | Suporte direto ao par básico, com nuance clínica importante para fratura. |

## Outras evidências úteis da mesma fonte

- p. 3: exemplo de avaliação pulmonar e alerta contra estudo limitado a uma única projeção; menciona três projeções para campos pulmonares.
- p. 6–8: princípios gerais de projeções ortogonais, nomenclatura do trajeto do feixe e finalidade do POP.
- p. 13: crânio — DV e LL perpendicular como estudo básico, com oblíquas e outras complementares.
- p. 17–18: cervical — LLD/LLE; VD pode ser complementar em situações específicas, com limitações descritas.
- p. 20–21: tórax e estudo dinâmico de traqueia.
- p. 23–25: abdômen simples e diferenças entre LLD, LLE e VD/DV.
- p. 39–46: membro torácico; ombro, úmero, cotovelo, rádio/ulna, carpo/falanges.
- p. 47–53: membro pélvico; coxal, fêmur, joelho, tíbia/fíbula, tarso/metatarsos/falanges.

## Correção do registro anterior sobre IDs

A inspeção integral do JSON mostra que os identificadores são strings completas e distintas: por exemplo, `QP-RX-FEI-048` e `QP-RX-CRA-048` não são IDs duplicados. O que se repete é apenas o sufixo numérico entre séries com prefixos diferentes. Há lacunas na sequência FEI (041 e 047), mas isso, isoladamente, não comprova perda de questões nem colisão de identificadores. A auditoria anterior deve ser interpretada como alerta de sequência/organização, não como confirmação de IDs duplicados.

## Estado e decisão de qualidade

- A localização do POP foi resolvida e os itens PRO-011 a PRO-019 foram confrontados com páginas reais.
- PRO-018 permanece sem suporte específico suficiente.
- PRO-016/017 têm sobreposição substancial e precisam de revisão editorial.
- PRO-014 exige atribuição explícita da recomendação ao POP/autor.
- Nenhum item foi homologado ou liberado.
- Nenhum banco, código de jogo, layout, produção ou publicação foi alterado.
- A segunda passagem científica global e a auditoria editorial consolidada continuam pendentes; o critério de entrega final não foi atingido.

## Rollback

Este registro é um arquivo novo e isolado. Não substitui o relatório da passagem 1 nem modifica o banco JSON. Rollback: remover apenas este arquivo em commit posterior, se necessário; manter os registros originais.
