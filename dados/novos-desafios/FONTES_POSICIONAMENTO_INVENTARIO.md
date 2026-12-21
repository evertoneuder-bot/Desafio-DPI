# Inventário preliminar de fontes — Qual Exame? Qual Projeção?

Estado: inventário de metadados e triagem; **não equivale a validação científica ou autorização de reprodução**.

## Hierarquia confirmada no Google Drive (consulta de 19/11/2026)

- 04_Biblioteca Veterinária
  - 01 - Radiologia Veterinária
    - 01 - Livros e Atlas
    - 02 - Posicionamento e Anatomia
    - 03 - Ortopedia e Trauma
    - 04 - Tórax e Cardiopulmonar
    - 05 - POPs, Protocolos e Treinamentos
  - 02 - Ultrassonografia — sem itens retornados na consulta direta; não concluir que esteja definitivamente vazia
  - 03 - FAST, POCUS e Emergência — arquivo FAST.docx identificado, sem análise científica
  - 04 - Modelos e Espelhos de Laudo
  - 05 - Saúde Pública e Preventiva

## Nomes de fontes anteriormente registrados (pendentes de reconfirmação do arquivo e páginas)

- `02 - Posicionamento e Anatomia/POSICIONAMENTO RADIOGRÁFICO E ANATOMIA RADIOGRÁFICA EM PEQUENOS ANIMAIS.pdf` (35 páginas detectadas em investigação anterior)
- `02 - Posicionamento e Anatomia/Posicionamentos radiográficos.pdf` (1 página detectada anteriormente)
- `01 - Livros e Atlas/diagnostico-de-radiologia-veterinario-donald-e-thrall-dvm-phd_compress.pdf`
- `01 - Livros e Atlas/Anatomia Radiografica de Caes e Gatos - Uniradio.pdf`
- `05 - POPs, Protocolos e Treinamentos/POPMANUALDERADIOLOGIAVETERINARIARAIOXVET.pdf`
- `03 - Ortopedia e Trauma/ORTOPEDIA E RADIOLOGIA.pdf`

**Limitação herdada:** a extração textual das primeiras páginas de dois PDFs de posicionamento não encontrou conteúdo legível. Inspecionar páginas efetivas por meio apropriado antes de associar qualquer enunciado ou gabarito à obra.

## Situação dos bancos

Há registros preliminares em `dados/novos-desafios/`; a existência de JSON e de metadados `verified` não demonstra conferência das páginas originais. Nenhuma questão deve ser contada como cientificamente homologada sem duas passagens documentadas e fonte original efetivamente examinada.

## Política

Registrar identificador de arquivo, versão, hash quando bytes disponíveis, autoria, edição, página consultada, conclusão científica e direitos de uso. Não copiar PDFs completos para o repositório nem publicar imagens sem autorização. Preservar branch original e layout final aprovado.

## Reconferência de arquivos por ID (19/11/2026)

Busca de metadados diretamente no Google Drive, sem leitura das páginas e sem cálculo de hash do conteúdo:

| Fonte | ID Google Drive | Tamanho informado | Situação |
|---|---|---:|---|
| POSICIONAMENTO RADIOGRÁFICO E ANATOMIA RADIOGRÁFICA EM PEQUENOS ANIMAIS.pdf | `1goNl34PwFLNoMjvQJiIei8TSAJP3eyRT` | 1.475.571 bytes | Arquivo confirmado; conteúdo/páginas não auditados |
| Posicionamentos radiográficos.pdf | `1xuU6vCLNfdJ6Ww3MU2Cf57tMPgzaBQeP` | 257.633 bytes | Arquivo confirmado; conteúdo/páginas não auditados |
| POPMANUALDERADIOLOGIAVETERINARIARAIOXVET.pdf | `acervo-03` | 43.445.821 bytes | Arquivo confirmado; conteúdo/páginas não auditados |

Esses identificadores evitam confundir arquivos homônimos em pastas diferentes. **Nenhum item passa para aprovado com base nesta reconferência**; continuam necessários hash dos bytes, identificação de edição, páginas examinadas e duas passagens independentes documentadas.

## Leitura textual direta da fonte principal (19/11/2026)

O conector Google Drive retornou texto extraído do PDF de ID `1goNl34PwFLNoMjvQJiIei8TSAJP3eyRT`, confirmando que seu conteúdo descreve a convenção de entrada/saída do feixe (DV, VD, laterais, CrCa/CaCr, DP/PD) e apresenta legendas de projeções para tórax, abdômen, ombro, cotovelo, carpo, pelve, joelho, tarso, crânio e coluna. Entre as legendas efetivamente presentes estão carpo oblíquo mediopalmar–dorsolateral, joelho tangencial (*skyline*) e tarso dorsolateral–medioplantar.

**Limite da evidência:** a extração textual recebida não contém separadores confiáveis de página, hash SHA-256 dos bytes nem confirmação de autoria/edição; tampouco demonstra indicações clínicas para escolher modalidade. Portanto, não atribuir páginas a esses trechos, não marcar questões como cientificamente aprovadas e não considerar figuras autorizadas para reprodução. Esta leitura complementa, mas não substitui, a inspeção visual das páginas e a dupla auditoria por item.
