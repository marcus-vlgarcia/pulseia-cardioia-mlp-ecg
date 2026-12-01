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

### 1. Inicie a API no computador

Na pasta `cardioia-mobile`, abra um terminal:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
PYTHON=python node backend/server.mjs
```

No PowerShell, use `py -m venv .venv`, ative com `.\.venv\Scripts\Activate.ps1`, instale as dependências com o mesmo comando e execute `$env:PYTHON = 'python'` e `node backend/server.mjs`.

Abra [127.0.0.1:8000/health](http://127.0.0.1:8000/health) no navegador. Quando retornar `{"status":"ready"}`, mantenha o terminal da API aberto e passe à próxima etapa.

### 2. Abra o app no navegador

Em outro terminal:

```bash
cd mobile
npm install
npm run web
```

Abra o endereço exibido pelo Expo, geralmente [localhost:8081](http://localhost:8081). Para demonstrar a interação, clique em **Escolher imagem**, selecione `ecg-normal.png` da pasta [mobile/assets](mobile/assets) e clique em **Classificar imagem**. Repita com `ecg-anormal.png`. Os botões de exemplo também carregam as amostras pela API.

### Simulador, celular e máquina virtual

| Ambiente | Como abrir |
| --- | --- |
| **Simulador iOS no Mac** | Instale o Xcode e um runtime iOS. Na pasta `mobile`, execute `npm start` e pressione `i`. O simulador usa `127.0.0.1:8000` para chegar à API. |
| **Emulador Android** | Instale o Android Studio e inicie um dispositivo virtual. Na pasta `mobile`, execute `npm start` e pressione `a`. O app usa `10.0.2.2:8000` para chegar à API no computador. |
| **Celular com Expo Go** | Na API, acrescente `HOST=0.0.0.0` ao comando de inicialização. No app, copie `.env.example` para `.env` e defina `EXPO_PUBLIC_API_URL=http://IP-DO-COMPUTADOR:8000`. Na mesma rede Wi-Fi, execute `npm start` e leia o QR Code. Em iPhone físico, entre com a mesma conta no Expo Go e em `npx expo login`. |
| **Máquina virtual** | Execute as duas etapas dentro da VM e abra o endereço do Expo no navegador dela. Para uma VM remota com SSH, use `npm run web -- --localhost` na VM e encaminhe as portas para o seu computador com o comando abaixo. |

```bash
ssh -N -L 8000:127.0.0.1:8000 -L 8081:127.0.0.1:8081 usuario@host-da-vm
```

Com o túnel aberto, acesse [localhost:8081](http://localhost:8081) no seu computador. Se o Expo usar outra porta, ajuste a porta correspondente no comando.

O [guia do Expo](https://docs.expo.dev/get-started/start-developing/) detalha a abertura do app em cada dispositivo. Se o app abrir mas a análise falhar, teste primeiro a rota `/health` e confira se `.env` aponta para o endereço da API acessível pelo aparelho. A API de desenvolvimento pode recarregar o modelo se o processo de inferência encerrar após a inicialização.

## Fluxo e contrato da API

| Rota | Entrada | Saída |
| --- | --- | --- |
| `GET /health` | — | Estado do carregamento da CNN |
| `GET /examples/normal` ou `/examples/anormal` | — | Nome e conteúdo Base64 da amostra |
| `POST /predict` | JSON com `image`, contendo o arquivo em Base64 | Identificador do modelo, categoria e escores das duas classes |

O servidor aceita PNG, JPEG e WebP de até 5 MB e 12 megapixels. Ele corrige a orientação EXIF, converte para tons de cinza, recorta as margens claras, redimensiona para 32 × 32 e inverte os pixels. Imagens em branco, sem contraste suficiente ou com traços muito estreitos recebem HTTP `422`. O recorte foi feito para traçados isolados em fundo claro, no formato dos exemplos. Fotos de exames completos, grades, legendas e outros elementos podem prejudicar a classificação.

A normalização 0–1 ocorre na primeira camada do modelo. A saída sigmoide representa o escore Anormal. O limiar de classificação é 0,5, e o escore Normal corresponde a 1 menos a saída sigmoide. Os escores são específicos do modelo.

## CNN e dados

O [classificador visual anterior](https://github.com/marcus-vlgarcia/pulseia-cardioia-mlp-ecg) usava uma MLP. Para esta atividade, uma **CNN com duas camadas convolucionais e max pooling** foi treinada com o mesmo método de renderização de batimentos do [ECG Heartbeat Categorization Dataset](https://www.kaggle.com/datasets/shayanfazeli/heartbeat), derivado da [MIT-BIH Arrhythmia Database](https://physionet.org/content/mitdb/1.0.0/). A classe original 0 corresponde a Normal e as classes 1–4 correspondem ao agrupamento didático Anormal. Use imagens de um batimento isolado, no formato dos exemplos, com fundo claro e traçado escuro.

| Partição | Batimentos |
| --- | ---: |
| Treino | 16.000 |
| Validação | 4.000 |
| Teste oficial | 21.892 |

No teste oficial, a CNN obteve **95,97% de acurácia**, **95,53% de acurácia balanceada** e **89,02% de F1 para Anormal**. As [métricas completas](backend/models/metrics.json) registram a matriz de confusão e a AUC. Os CSVs processados não fornecem IDs dos pacientes para auditar a separação por paciente. As duas figuras de demonstração foram renderizadas a partir do conjunto de teste e selecionadas entre os acertos.

O pré-processamento do upload foi verificado em 1.000 batimentos do teste. Acrescentar 4 pixels de margem branca em cada lado das imagens de 32 × 32 manteve as 1.000 previsões após o recorte, com acurácia de 95,5% nessa amostra.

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

Com as dependências Python instaladas, execute `PYTHON=python node backend/verify.mjs` na raiz da entrega para verificar as rotas e o modelo treinado com os dois exemplos. Execute `python -m unittest discover -s backend` para verificar o recorte das margens e a rejeição de imagens sem traçado.
