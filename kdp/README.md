# KDP Studio Analytics

Painel de royalties do Amazon KDP (vendas, KENP, retenção de 30% na Amazon.com, dólar do
último dia útil de cada mês, projeções, abertura por escritor). Publicado junto com o Trilha da
Saúde em **https://trilhadasaude.web.app/kdp/** e usa **a mesma conta de login**.

## Como usar

1. Abra https://trilhadasaude.web.app/kdp/ e entre com a conta do Trilha da Saúde
   (e-mail/senha ou Google).
2. Toque em **Enviar relatório** e escolha o `.xlsx` exportado do painel do KDP
   (pode enviar vários de uma vez, ou arrastar o arquivo para a página).
3. Pronto: os dados ficam guardados na sua conta. Nas próximas vezes é só enviar o relatório novo.

Regra de junção: um arquivo novo **substitui** os dados já guardados nos dias que ele cobre
(da primeira à última data do arquivo). Dá para reenviar o relatório do mês corrente todo dia
sem somar em dobro. Em **Dados** dá para ver os meses guardados, os últimos envios e apagar.

Preferências (alíquota da retenção, dólar manual por mês, total do painel KDP) e as cotações já
buscadas também ficam na conta, então aparecem iguais em qualquer aparelho.

## Onde ficam os dados

Firestore do projeto `trilha-da-saude`, em `users/{uid}/kdp/` (as regras de `../firestore.rules`
já garantem que cada conta só lê e grava o que é dela):

- `meta` — preferências, cotações do dólar, histórico de envios e aba *Resumo* do KDP
- `m_AAAA-MM` — linhas de vendas e de KENP do mês (em formato compacto; divide em partes se passar de ~300 mil caracteres)

## Arquivos

```text
kdp/
├── index.html
└── assets/
    ├── css/styles.css
    ├── vendor/xlsx-0.18.5.full.min.js   # SheetJS (ler/exportar Excel)
    └── js/
        ├── config.js            # lojas, formatação PT-BR, leitura de números BR/US
        ├── fxService.js         # dólar do último dia útil (AwesomeAPI → BCB PTAX → Frankfurter)
        ├── kdpParser.js         # leitura do .xlsx do KDP (PT/EN)
        ├── store.js             # formato salvo, junção de envios, montagem do dataset
        ├── analyticsEngine.js   # retenção EUA, calibração KENP, projeções, agregações
        ├── charts.js            # gráficos (Chart.js de ../js/vendor)
        ├── exporter.js          # exportação .xlsx (6 abas)
        ├── cloud.js             # login + Firestore (Firebase de ../js/vendor)
        └── app.js               # tela, estado e eventos
```

Reaproveita do Trilha: `../js/firebase-config.js`, `../js/vendor/firebase-13.4.0.js`,
`../js/vendor/chart-4.4.1.umd.min.js` e a fonte Inter em `../fonts/`.

## Testar localmente

```bash
npx firebase-tools emulators:start --only auth,firestore --project demo-trilha
python3 -m http.server 8000
```

Abra `http://localhost:8000/kdp/?emu=1`.
