# Cadastro central — Desafio DPI
Status: **estrutura de dados preparada; banco NÃO provisionado nem conectado.**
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
## Limitação atual
Consultas Vercel via integração retornaram 404/zero projetos apesar de o navegador mostrar o projeto e o domínio. A sessão do navegador deixou de responder ao abrir Storage. Não houve alteração de produção nem criação de banco. Os scripts SQL ainda não foram executados em PostgreSQL.
