# CardioIA — Ir Além 2

Protótipo acadêmico da FIAP para classificar imagens de batimentos de ECG. A tela em React Native permite escolher uma imagem, conferir a prévia e enviar o arquivo à API. O resultado mostra a categoria **Normal** ou **Anormal** e os escores das duas classes.

A API em **Node.js** carrega um processo de inferência **TensorFlow/Keras**. A CNN treinada acompanha o repositório. O uso do protótipo é didático, sem finalidade diagnóstica.

## Executar

Pré-requisitos: **Node.js 22.13 ou superior** (prefira a linha LTS), **Python 3.11 a 3.13** e, para testes no celular, [Expo Go compatível com o SDK 58](https://expo.dev/sdk/58).

Clone o repositório na branch da entrega:

```bash
git clone --branch ir-alem-2-mobile https://github.com/marcus-vlgarcia/pulseia-cardioia-mlp-ecg.git
cd pulseia-cardioia-mlp-ecg/cardioia-mobile
```

### 1. Inicie a API

Na pasta `cardioia-mobile`, abra um terminal:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
PYTHON=python HOST=0.0.0.0 node backend/server.mjs
```

No PowerShell, use `py -m venv .venv`, ative com `.\.venv\Scripts\Activate.ps1`, instale as dependências com o mesmo comando e execute `$env:PYTHON = 'python'`, `$env:HOST = '0.0.0.0'` e `node backend/server.mjs`.

O endereço `http://127.0.0.1:8000/health` deve retornar `{"status":"ready"}` após carregar a CNN. Use a API de desenvolvimento em uma rede local confiável.

### 2. Inicie o app

Em outro terminal:

```bash
cd mobile
npm install
npm start
```

- **Celular:** copie `.env.example` para `.env` e defina `EXPO_PUBLIC_API_URL=http://IP-DO-COMPUTADOR:8000` antes de iniciar o Expo. Conecte computador e celular à mesma rede Wi-Fi, então leia o QR Code do terminal com o Expo Go ou com a câmera do iPhone. No iPhone, execute `npx expo login` e entre com a mesma conta no Expo Go.
- **Emulador:** pressione `a` para Android ou `i` para o simulador iOS. O app usa `10.0.2.2:8000` no emulador Android e `127.0.0.1:8000` no iOS por padrão.
- **Navegador:** execute `npm run web` nessa mesma pasta. O endereço padrão da API é `http://127.0.0.1:8000`.

Na tela, toque em **Escolher imagem** para testar a seleção de arquivo, ou use **Exemplo normal** e **Exemplo anormal**. Depois toque em **Classificar imagem**. Os arquivos de exemplo também estão em [mobile/assets](mobile/assets).

## Fluxo e contrato da API

| Rota | Entrada | Saída |
| --- | --- | --- |
| `GET /health` | — | Estado do carregamento da CNN |
| `GET /examples/normal` ou `/examples/anormal` | — | Nome e conteúdo Base64 da amostra |
| `POST /predict` | JSON com `image`, contendo o arquivo em Base64 | Identificador do modelo, categoria e escores das duas classes |

O servidor aceita PNG, JPEG e WebP de até 5 MB e 12 megapixels. Ele decodifica a imagem, aplica a orientação EXIF, converte para tons de cinza, redimensiona para 32 × 32 e inverte os pixels. A normalização 0–1 ocorre na primeira camada do modelo. A saída sigmoide representa o escore Anormal. O limiar de classificação é 0,5, e o escore Normal corresponde a 1 menos a saída sigmoide. Os escores são específicos do modelo.

## CNN e dados

O [classificador visual anterior](https://github.com/marcus-vlgarcia/pulseia-cardioia-mlp-ecg) usava uma MLP. Para esta atividade, uma **CNN com duas camadas convolucionais e max pooling** foi treinada com o mesmo método de renderização de batimentos do [ECG Heartbeat Categorization Dataset](https://www.kaggle.com/datasets/shayanfazeli/heartbeat), derivado da [MIT-BIH Arrhythmia Database](https://physionet.org/content/mitdb/1.0.0/). A classe original 0 corresponde a Normal e as classes 1–4 correspondem ao agrupamento didático Anormal. Use imagens de um batimento isolado, no formato dos exemplos, com fundo claro e traçado escuro.

| Partição | Batimentos |
| --- | ---: |
| Treino | 16.000 |
| Validação | 4.000 |
| Teste oficial | 21.892 |

No teste oficial, a CNN obteve **95,97% de acurácia**, **95,53% de acurácia balanceada** e **89,02% de F1 para Anormal**. As [métricas completas](backend/models/metrics.json) registram a matriz de confusão e a AUC. Os CSVs processados não fornecem IDs dos pacientes para auditar a separação por paciente. As duas figuras de demonstração foram renderizadas a partir do conjunto de teste e selecionadas entre os acertos.

Para retreinar, coloque `mitbih_train.csv` e `mitbih_test.csv` em uma pasta local. Na raiz desta entrega e com o ambiente Python ativo, execute:

```bash
python -m pip install -r backend/requirements-train.txt
python backend/train.py /caminho/para/os/csvs
```

## Estrutura e verificação

- [mobile/App.js](mobile/App.js) contém a interface React Native.
- [mobile/api.js](mobile/api.js) implementa as chamadas da interface.
- [backend/server.mjs](backend/server.mjs) implementa as rotas e a comunicação com o processo Python.
- [backend/infer.py](backend/infer.py) e [backend/ecg.py](backend/ecg.py) executam a CNN e o pré-processamento.
- [backend/train.py](backend/train.py) reproduz o treinamento, as métricas e as amostras.

Com as dependências Python instaladas, execute `PYTHON=python node backend/verify.mjs` na raiz da entrega para verificar as rotas e o modelo treinado com os dois exemplos, além das respostas para entradas inválidas. O verificador usa o mesmo manipulador de requisições do servidor.
