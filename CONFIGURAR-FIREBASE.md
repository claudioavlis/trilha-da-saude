# Configurar o Firebase (nuvem + login)

O app guarda os dados na sua conta do Firebase (plano gratuito **Spark**, sem cartão).
Leva uns 10 minutos e só precisa ser feito uma vez.

## 1. Criar o projeto

1. Abra <https://console.firebase.google.com> com sua conta Google.
2. **Adicionar projeto** → nome, por exemplo, `trilha-da-saude`. O Google Analytics pode ficar desativado.

## 2. Registrar o app da Web e copiar a configuração

1. Na página inicial do projeto, clique no ícone **`</>` (Web)**.
2. Apelido: `Trilha da Saúde`. **Não** marque o Firebase Hosting (o app continua no GitHub Pages).
3. O console mostra um bloco `const firebaseConfig = { ... }`. Copie os valores para o arquivo
   **`js/firebase-config.js`** deste repositório, substituindo os de exemplo:

```js
window.FIREBASE_CONFIG = {
  apiKey: "AIza...",
  authDomain: "trilha-da-saude-xxxx.firebaseapp.com",
  projectId: "trilha-da-saude-xxxx",
  storageBucket: "trilha-da-saude-xxxx.firebasestorage.app",
  messagingSenderId: "1234567890",
  appId: "1:1234567890:web:abcdef"
};
```

> Esses valores não são senhas: servem só para identificar o projeto. Quem protege os dados
> são o login e as regras do passo 4.

## 3. Ativar o login

1. Menu **Criação → Authentication → Vamos começar**.
2. Aba **Método de login**:
   - Ative **E-mail/senha**.
   - (Opcional) Ative **Google** para usar o botão "Continuar com Google".
3. Aba **Configurações → Domínios autorizados → Adicionar domínio**: `claudioavlis.github.io`.

## 4. Criar o banco de dados (Firestore) e as regras

1. Menu **Criação → Firestore Database → Criar banco de dados**.
2. Local: `southamerica-east1 (São Paulo)`. Comece no **modo de produção**.
3. Aba **Regras**: apague o conteúdo, cole o arquivo **`firestore.rules`** deste repositório e clique em **Publicar**.

Com essas regras, cada conta só lê e grava os próprios dados (`users/{seu-id}/...`).

## 5. Primeiro acesso

1. Publique o site (merge no `main` → GitHub Pages) e abra o app.
2. Na tela de entrada, toque em **Criar conta** e cadastre e-mail e senha.
3. Se o aparelho já tiver dados da versão antiga, eles são **enviados automaticamente** para a nuvem.
4. Nos outros aparelhos é só **Entrar** com a mesma conta.
   Se o aparelho tiver dados locais diferentes, o app pergunta qual versão manter.

O indicador no topo mostra o estado: verde **Na nuvem**, amarelo **Sincronizando**, cinza **Offline**
(salva no aparelho e envia quando a conexão voltar).

## 6. (Recomendado) Bloquear novos cadastros

Como só você usa o app, depois de criar a sua conta dá para impedir que outras pessoas se cadastrem:
**Authentication → Configurações → Ações do usuário → desmarque "Ativar criação (inscrição)"**.
Mesmo sem isso, ninguém acessa os seus dados: cada conta só vê o que é dela.

## Backup em arquivo

Em **Dados e backup** continua existindo **Exportar/Importar backup (.json)**.
É uma cópia extra que fica com você e também aceita os arquivos de backup da versão antiga.

## Testar localmente (opcional, para desenvolvimento)

```bash
npx firebase-tools emulators:start --only auth,firestore --project demo-trilha
python3 -m http.server 8000
```

Depois abra `http://localhost:8000/?emu=1`. O app usa os emuladores locais em vez da nuvem.
