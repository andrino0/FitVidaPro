# FitVidaPro — etapa de integração Firebase

## Estado desta etapa
- Firebase Authentication e Cloud Firestore têm um cliente isolado em `app/src/lib/firebase.js`.
- O app publicado continua usando o Supabase. Esta branch não troca o login nem a persistência da versão publicada.
- As regras Firestore estão em `firestore.rules` e são restritas ao UID autenticado.
- Nenhum dado do Supabase foi apagado, alterado ou copiado.
- A validação automática usa o arquivo compactado da branch de integração, pois o checkout padrão não conseguiu buscar o commit de merge do pull request.

## Configuração já confirmada
Projeto Firebase: `fitvidapro`
- Authentication: Email/senha habilitado.
- Firestore: banco `(default)` criado.
- Plano: Spark (gratuito).
- Região: confirmar no console antes de qualquer dado real; a região de um banco Firestore não pode ser alterada depois da criação.

## Estrutura Firestore prevista
- `profiles/{uid}`: nome de exibição e e-mail.
- `users/{uid}/health_records/{recordId}`: categoria, payload e datas de registro.

## Migração segura — ainda não executada
1. Fazer cópia/exportação dos dados existentes no Supabase e conferir quantidades.
2. Definir como cada conta antiga será vinculada a uma conta Firebase. Senhas do Supabase não podem ser copiadas diretamente para Firebase Authentication; usuários precisarão redefinir/criar senha ou haverá fluxo de autenticação legado temporário.
3. Importar os registros preservando os IDs de usuário e validar contagens e amostras.
4. Testar cadastro, login, recuperação de senha, leitura, gravação e exclusão com conta de teste.
5. Só então ativar Firebase no app, gerar APK de teste e validar atualização sem desinstalar.

## Segurança
- A configuração Web do Firebase contém identificadores públicos do cliente; a proteção depende das regras Firestore e Authentication.
- Nunca colocar service-account JSON, chave Admin SDK ou credenciais administrativas no repositório/app.
- Não publicar regras permissivas nem migrar sem backup.
