# FitVidaPro — integração Firebase (em preparação)

## Estado desta etapa
- Cliente Firebase para Authentication e Cloud Firestore preparado em `app/src/lib/firebase.js`.
- Tela de cadastro, login e recuperação de senha Firebase preparada em `app/src/App.jsx`.
- Migração individual assistida preparada em `app/src/lib/legacy-migration.js`.
- Os registros `health_records` são copiados em lotes de 400, preservando o ID original em `legacyRecordId`, além de categoria, conteúdo e data.
- Os documentos importados recebem o prefixo `legacy_` no Firestore para evitar colisão com registros criados diretamente no Firebase; a operação é idempotente para os mesmos IDs legados.
- A migração confere a presença de cada ID legado no Firestore antes de encerrar.
- Dados locais conhecidos (resumo, notificações, preferências e versão avisada) são copiados para as chaves do novo UID sem apagar as chaves antigas.
- Durante a migração, a sessão Firebase fica bloqueada para impedir a abertura antecipada do aplicativo.
- O app publicado continua usando a versão de produção atual. Esta branch não altera o site nem o APK publicado.
- Nenhuma migração real de usuário foi executada; não houve leitura ou cópia de dados pessoais de usuários nesta etapa.
- A compilação da revisão com prevenção de colisões passou no GitHub Actions; a revisão seguinte com perfil legado opcional está em validação.

## Projeto Firebase
Projeto: `fitvidapro`
- Authentication: e-mail/senha habilitado.
- Cloud Firestore: banco `(default)` criado.
- Plano: Spark (gratuito).
- Região: confirmar no Console antes de armazenar dados reais. A região do banco não pode ser alterada depois da criação.

## Estrutura Firestore
- `profiles/{uid}`: nome de exibição, e-mail e referência de migração no Firebase. A tabela `profiles` do Supabase é consultada apenas como fonte opcional do nome; se não existir ou não estiver acessível, o nome vem dos metadados de autenticação e a migração do histórico continua.
- `users/{uid}/health_records/{recordId}`: categoria, payload, data e ID legado.

## Como a migração individual funciona
1. A pessoa informa e-mail e senha que já usa na conta antiga; a senha é enviada diretamente ao Supabase Auth e nunca é armazenada pelo FitVidaPro.
2. O aplicativo autentica a pessoa no Supabase e confirma a identidade da conta legada.
3. O aplicativo entra ou cria a conta Firebase com o mesmo e-mail e senha, quando possível.
4. O perfil e os registros são copiados para o UID Firebase.
5. Cada ID de registro copiado é conferido no Firestore.
6. As sessões temporárias são encerradas e a pessoa entra com a conta Firebase.

Se o e-mail já existir no Firebase com outra senha, a migração para e pede recuperação da senha Firebase. Não tenta sobrescrever a conta. Os dados antigos permanecem no Supabase.

## Segurança e limites
- Regras em `firestore.rules` restringem cada perfil e histórico ao UID autenticado.
- O cliente usa somente a chave pública do Supabase e a configuração pública Web do Firebase.
- Não há credenciais administrativas, service-role ou service-account no aplicativo.
- O aplicativo não apaga registros do Supabase nem as chaves antigas do armazenamento local.
- As regras ainda não foram implantadas no Firebase; o arquivo está versionado e `firebase.json` aponta para ele.
- O teste com uma conta real ainda é necessário para validar permissões RLS do Supabase, migração de ponta a ponta e experiência de login.
- Não mesclar esta branch nem substituir o APK de produção antes desses testes.

## Próximas etapas
1. Confirmar a região do Firestore no Console e publicar as regras `firestore.rules`.
2. Confirmar a leitura de `health_records` pela própria conta legada (RLS).
3. Testar com uma conta de teste autorizada, sem pedir ou compartilhar senha com terceiros.
4. Conferir perfil, histórico, registros locais, cadastro, login, recuperação e isolamento entre duas contas.
5. Atualizar o texto da revisão e só então aprovar a integração, preparar publicação web e gerar APK de teste.
