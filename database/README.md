# Cadastro central — Desafio DPI
Status: **Banco de homologação provisionado, conectado exclusivamente a Preview e schema validado em 16/12/2026.**
Base preservada: `fix/dpi-operacional-20261214` (projeto e domínio oficiais não modificados).
## Diagnóstico
- `dpi-r18.1/voz-e-mascotes/dpi-profile-draft.js` registra apelido, perfil, e-mail obrigatório, WhatsApp opcional e CRMV/UF apenas quando aplicável; os dados ficam em localStorage/sessionStorage.
- `api/dpi-admin.js` protege o acesso aos comentários/materiais, não aos cadastros. O Drive privado atual continua reservado ao fluxo de colaboração.
## Procedimento
1. No projeto Vercel `desafio-dpi-veterinario-v40-preview`, verificar Storage/integrations. Preferir PostgreSQL gerenciado (Neon), com plano gratuito conferido e ambiente isolado, sem autorizar cobrança.
2. Conectar apenas ao Preview/branch de homologação. Não copiar credenciais para arquivos, GitHub ou JavaScript do navegador.
3. Aplicar `001-cadastro-central.sql` e executar `test-cadastro-central.sql`. Validar que nenhum dado de teste permaneceu.
4. Implementar API server-side com consultas parametrizadas e e-mail normalizado; não devolver dados por mera consulta de e-mail. Uma identidade só poderá ser recuperada/assumida após comprovação de posse (ex.: OAuth Google ou link de verificação). Nunca confiar em e-mail enviado pelo cliente como autenticação.
5. Sessão com token aleatório, apenas hash no banco e cookie HttpOnly, Secure, SameSite; a opção de lembrar permanece no formulário. Cadastro local prévio exige confirmação do aviso de privacidade central e verificação antes de sincronizar.
6. Integrar leitura de cadastros somente ao painel protegido existente (/dpi-admin) usando a credencial administrativa já configurada e sem alterar o painel de comentários. Não incluir e-mail/WhatsApp/CRMV no ranking público.
7. Testar inclusão, duplicidade concorrente, persistência, recuperação após verificação, visitante, bloqueio não autorizado, falha de rede, desktop/mobile e regressão das funcionalidades aprovadas. Usar registros fictícios; sem publicação oficial até aprovação.
## Resultado da instalação — 16/12/2026
- Neon `desafio-dpi-cadastros-homologacao`: plano Free, São Paulo (gru1), Managed Better Auth habilitado, Realtime desativado.
- Conexão verificada no painel Vercel: projeto `desafio-dpi-veterinario-v40-preview`, ambiente **Preview** exclusivo, variáveis sensíveis. Production e Development não conectados.
- Migração 001 executada como bloco `DO` único para compatibilidade com o editor SQL, que não aceita múltiplos comandos preparados. Criação confirmada. Teste de integridade equivalente ao script, com rollback em subtransação: bem-sucedido. Consulta final: 0 cadastros, 0 sessões, 2 tabelas com RLS habilitado. Editor devolvido a modo read-only.
- Nenhum dado real inserido. Nenhuma alteração na publicação oficial. O formulário e o painel ainda precisam de integração e testes de ponta a ponta com autenticação gerenciada. Conferir documentação Neon Auth para implementação, evitando identificar usuários apenas por e-mail informado no navegador.

## Implementação candidata — 16/12/2026
- API de cadastro, recuperação por OTP (Neon Managed Better Auth), sessão HttpOnly/Secure/SameSite, perfil vinculado à identidade verificada, painel administrativo paginado e atribuição de comentários por sessão.
- A migração aditiva `002-autenticacao-cadastro.sql` precisa ser aplicada antes do teste conectado. O provedor precisa habilitar envio de OTP para login e allowlist da URL de Preview. Usar somente SMTP de teste compartilhado; configurar remetente dedicado antes de produção.
- Nenhuma senha é criada ou armazenada pela aplicação. A API não retorna tokens nem dados de terceiros. O ranking público permanece como no jogo aprovado; nenhuma informação pessoal nova é exibida.
- Testes locais `node --test tests/dpi-player.test.cjs`: 11 verificações com dependências simuladas. A entrega de código de e-mail e a persistência via API dependem do teste real em Preview. Não promover produção antes da validação e aprovação.
- Ao abrir Neon Console por SSO, a conta solicitou verificação de e-mail. Não houve confirmação automática dessa identidade administrativa.DPI_EOF_734

## Unicidade de contatos — 16/12/2026
- E-mail já é UNIQUE no banco, normalizado em minúsculas. Depois de verificar o OTP, um e-mail existente recupera o cadastro original e informa que não foi criado outro perfil. Não revela se o e-mail existe antes de provar sua posse.
- O WhatsApp é opcional. Ao ser informado, é normalizado para DDI 55, DDD e número; formatos equivalentes compartilham a mesma chave. Não é possível comprovar a posse do WhatsApp sem sua própria verificação; a autenticação continua exclusivamente por e-mail.
- Antes de homologar, aplicar `003-whatsapp-unico.sql` no banco Neon **Preview** existente. A migração não apaga nem reescreve cadastros; aborta e informa apenas a quantidade de grupos duplicados caso haja conflitos. Não resolver conflitos removendo dados sem aprovação.
- O servidor recusa novos cadastros/alterações com número informado até que o índice único válido exista. Uma colisão posterior ao OTP, inclusive durante edição, retorna 409 sem revelar dados do outro perfil. Permanece permitido registrar sem WhatsApp.
- Executar `node --test tests/dpi-player.test.cjs tests/dpi-profile-central.test.cjs`. Testes simulados não substituem a conferência de duas tentativas simultâneas no banco de homologação, recuperação real e painel. Não aplicar em Production nem publicar sem autorização.
