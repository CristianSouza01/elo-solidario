# Elo Solidário

App de doações perto de casa. Quem tem algo sobrando publica na vitrine, quem precisa reserva, os dois combinam a retirada pela conversa e a entrega é confirmada com um código de 4 números.

É um site instalável (PWA): abre por um link e pode ser instalado na tela inicial do celular, no Android e no iPhone.

**Acesse:** https://cristiansouza01.github.io/elo-solidario/

O site é publicado no GitHub Pages automaticamente a cada envio para a branch `main` (veja `.github/workflows/pages.yml`). O login e o banco de dados ficam no Firebase.

## O que o app faz

- Entrar com conta Google ou com e-mail e senha, com a opção "Esqueci minha senha"
- Vitrine com foto ou ilustração, ordenada pela distância até o seu bairro, com filtro de 2, 5 ou 10 km
- Publicar doação com foto, categoria, estado, ponto e horário de retirada
- Reserva com código de retirada: o código fica guardado só para quem reservou, e **o servidor só aceita a entrega se o doador digitar o código certo**
- Conversa entre doador e quem recebe
- Pedido de ajuda com transporte para voluntários
- Lista privada do que a pessoa precisa, que avisa quando aparece um item que combina
- Avaliação com estrelas depois da entrega
- 8 itens de exemplo para testar o fluxo inteiro sozinho

## Tecnologias

- HTML, CSS e JavaScript puro, sem framework e sem etapa de build
- Firebase Authentication (Google e e-mail/senha)
- Cloud Firestore como banco de dados, com regras de segurança em `firestore.rules`
- Firebase Hosting para publicar
- Service worker e manifest para instalar como app

Tudo cabe no plano gratuito do Firebase (Spark). As fotos são comprimidas no próprio celular e guardadas no Firestore, então não é preciso usar o Cloud Storage, que hoje exige o plano pago.

## Estrutura

```
elo-solidario/
├── public/                 ← o site
│   ├── index.html
│   ├── styles.css
│   ├── app.js              ← todas as telas e ações
│   ├── config.js           ← configurações (exemplos ligados/desligados)
│   ├── sw.js               ← service worker (app instalável)
│   ├── manifest.webmanifest
│   └── icons/
├── firestore.rules         ← regras de segurança do banco
├── firestore.indexes.json
├── firebase.json           ← configuração da hospedagem
└── test/                   ← teste automático com um Firebase simulado
```

## Como colocar no ar (uns 20 minutos)

### 1. Criar o projeto no Firebase

1. Entre em https://console.firebase.google.com com sua conta Google.
2. Clique em **Criar um projeto** (ou **Adicionar projeto**). Dê o nome `elo-solidario` e pode desligar o Google Analytics.

### 2. Ligar o login

1. No menu da esquerda: **Criação > Authentication > Vamos começar**.
2. Na aba **Método de login**, ative **Google**: escolha seu e-mail como e-mail de suporte e salve.
3. Ative também **E-mail/senha** (só a primeira chave, não precisa do "link por e-mail") e salve.
4. Opcional: em **Templates**, mude o idioma para Português para o e-mail de "Esqueci minha senha" chegar em português.

### 3. Criar o banco de dados

1. No menu: **Criação > Firestore Database > Criar banco de dados**.
2. Local: **southamerica-east1 (São Paulo)**.
3. Escolha **modo de produção**. As regras certas são enviadas no passo 6.

### 4. Instalar as ferramentas no seu computador

1. Instale o **Node.js LTS** em https://nodejs.org (se ainda não tiver).
2. Abra o terminal e rode:

```bash
npm install -g firebase-tools
firebase login
```

### 5. Ligar esta pasta ao seu projeto

No terminal, dentro da pasta `elo-solidario`:

```bash
firebase use --add
```

Escolha o projeto que você criou e, quando perguntar o apelido (alias), digite `default`.

### 6. Publicar

```bash
firebase deploy
```

Esse comando envia o site **e** as regras de segurança. No fim ele mostra o link, algo como `https://elo-solidario-xxxx.web.app`. É esse link que você manda para as pessoas.

Publicando pelo Firebase Hosting, **não precisa mexer no `config.js`**: o app pega a configuração do seu projeto sozinho.

### 7. Instalar no celular

- **Android (Chrome):** abra o link e toque em **Instalar** no aviso do app, ou no menu ⋮ > **Instalar app**.
- **iPhone (Safari):** abra o link, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.

## Depois de publicado

- **Atualizar o app:** mude os arquivos e rode `firebase deploy` de novo.
- **Tirar os itens de exemplo:** em `public/config.js`, troque `mostrarExemplos: true` para `false` e publique de novo.
- **Ver os dados:** no console do Firebase, em **Firestore Database > Dados**.
- **Usar domínio próprio:** em **Hosting > Adicionar domínio personalizado**.

## Publicar em outro lugar (GitHub Pages, Netlify...)

1. No console do Firebase: **Configurações do projeto** (engrenagem) > **Seus apps** > ícone **</>** para registrar um app da Web. Copie os valores do `firebaseConfig` para `public/config.js`.
2. Em **Authentication > Configurações > Domínios autorizados**, adicione o domínio do site (por exemplo `seuusuario.github.io`).
3. Envie as regras de segurança: rode `firebase deploy --only firestore` (passos 4 e 5) ou cole o conteúdo de `firestore.rules` em **Firestore Database > Regras** e publique.
4. Publique a pasta `public/`.

O login pelo Google funciona melhor no Firebase Hosting. Em outros endereços, alguns celulares bloqueiam a janela do Google.

## Testar no computador

Com o Firebase configurado (passo 5):

```bash
firebase serve --only hosting
```

E abra http://localhost:5000.

Para testar sem mexer nos dados de verdade, use os emuladores. Em `public/config.js`, troque `usarEmulador` para `true` e rode:

```bash
firebase emulators:start
```

O teste automático em `test/` usa um Firebase simulado e roda o fluxo completo com três contas (precisa de Python e Playwright):

```bash
cd test
python3 montar.py
python3 fluxo.py
```

## Como a confirmação por código funciona

1. Quem reserva gera um código de 4 números. Ele fica no documento `codigos/{item}`, que pelas regras só pode ser lido por quem reservou.
2. Na retirada, a pessoa fala o código para o doador.
3. O doador digita o código, e o app tenta marcar o item como entregue.
4. A regra `entregando()` em `firestore.rules` compara o código digitado com o que está guardado. Se não bater, o Firestore recusa a gravação e o app mostra "Código incorreto".

Como a conferência acontece no servidor, nem um doador mal-intencionado consegue concluir uma entrega sem o código.

## Limites conhecidos

- O plano gratuito do Firestore permite 50 mil leituras e 20 mil gravações por dia. Dá para bastante uso, mas a vitrine carrega todos os itens de uma vez. Com milhares de itens, vale paginar.
- Os bairros com distância calculada são cerca de 65, de São Paulo, Guarulhos e ABC. Para adicionar mais, edite a lista `BAIRROS` em `app.js`.
- Não há notificações no celular. A pessoa vê as novidades quando abre o app.
