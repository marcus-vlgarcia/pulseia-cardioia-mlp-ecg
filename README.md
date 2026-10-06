# FIAP - Faculdade de Informática e Administração Paulista

<p align="center">
  <a href="https://www.fiap.com.br/"><img src="assets/logo-fiap.png" alt="FIAP - Faculdade de Informática e Administração Paulista" border="0" width="40%" height="40%"></a>
</p>

# CardioIA — PulseIA

## Ir Além 2 — Diagnóstico visual em cardiologia com rede neural

Este repositório apresenta um classificador acadêmico de imagens de batimentos
de eletrocardiograma. Os sinais públicos do MIT-BIH são transformados em imagens
em tons de cinza e classificados por uma Rede Neural Artificial do tipo **MLP
(Perceptron Multicamadas)**, implementada com Keras, nas classes **normal** e
**anormal**.

O projeto não realiza diagnóstico médico, não analisa um ECG completo e não foi
validado para atendimento clínico.

| Entregável | Implementação |
| --- | --- |
| Notebook comentado e funcional | [`notebooks/diagnostico_visual_ecg_mlp.ipynb`](notebooks/diagnostico_visual_ecg_mlp.ipynb) |
| Dataset público | ECG Heartbeat Categorization Dataset, versão 1, recomendado no enunciado |
| Pré-processamento | Conversão do sinal em imagem, tons de cinza, redimensionamento para 32 × 32 e normalização |
| Rede neural | MLP Keras com duas camadas densas, dropout e saída sigmoide |
| Avaliação | Acurácia, acurácia balanceada, precisão, recall, F1, AUC e matriz de confusão |
| Exemplos de imagens | [`assets/exemplos`](assets/exemplos) |
| Resultados reproduzidos | [`outputs`](outputs) |
| Vídeo de demonstração | Publicação não listada no YouTube pendente |

## Grupo - PulseIA

## 👨‍🎓 Integrantes

- Erik Criscuolo — `RM566484`
- [Marcus Vinícius Loureiro Garcia](https://www.linkedin.com/in/marcusvlgarcia/) — `RM567283`
- [Sidney William de Paula Dias](https://www.linkedin.com/in/sidneywilliamdepaula/) — `RM568142`

## 👩‍🏫 Professores

### Tutor

- [Leonardo Ruiz Orabona](https://www.linkedin.com/in/leonardoorabona/)

### Coordenador

- [André Godoi Chiovato](https://www.linkedin.com/in/andregodoichiovato/)

## 📜 Descrição

O dataset recomendado disponibiliza cada batimento como uma linha com 187
amplitudes normalizadas e uma classe original de 0 a 4. Como os arquivos não
são imagens prontas, o notebook executa uma transformação visual determinística:

1. desenha o sinal em uma tela monocromática de 288 × 96 pixels;
2. redimensiona a imagem para 32 × 32 pixels;
3. converte e mantém os pixels em tons de cinza;
4. inverte a representação para deixar o fundo em zero;
5. normaliza os pixels para o intervalo de 0 a 1 dentro do modelo;
6. achata a imagem com `Flatten` e a envia às camadas densas da MLP.

A classificação binária usa a classe original `0` como **normal** e reúne as
classes `1`, `2`, `3` e `4` como **anormal**. Essa regra classifica tipos de
batimento e não equivale a diagnosticar uma pessoa.

A classe 4 inclui batimentos desconhecidos/não classificáveis. Assim, «anormal»
é o nome didático do agrupamento de classes diferentes de zero. As imagens são
traçados derivados de sinais públicos, não fotografias de exames em papel.

## 🧠 Arquitetura da rede

```text
Imagem 32 × 32 × 1
        ↓
Rescaling (0–1)
        ↓
Flatten (1.024 valores)
        ↓
Dense 96, ReLU + Dropout 30%
        ↓
Dense 48, ReLU + Dropout 20%
        ↓
Dense 1, Sigmoid
        ↓
Probabilidade de batimento anormal
```

A função de perda é `binary_crossentropy`, o otimizador é Adam e o treinamento
usa parada antecipada com restauração dos melhores pesos de validação.

## 📊 Estratégia de dados e avaliação

- **Treino e validação:** amostra balanceada de 20.000 batimentos do arquivo de
  treino, com 80% para treinamento e 20% para validação;
- **Teste:** todos os 21.892 batimentos do arquivo oficial de teste, sem
  rebalanceamento e sem participação no ajuste do modelo;
- **Reprodutibilidade:** semente fixa igual a 42;
- **Métricas:** acurácia, acurácia balanceada, precisão, recall e F1 da classe
  anormal, AUC-ROC e matriz de confusão;
- **Comparação:** baseline que sempre prevê a classe majoritária do teste.

A auditoria dos arquivos verificou zero sinais exatamente duplicados dentro de
cada arquivo e zero sinais idênticos compartilhados entre treino e teste. Isso
não comprova separação por paciente, pois os CSVs não fornecem essa informação.
As sementes favorecem a reprodução; versões ou equipamentos diferentes podem
produzir pequenas variações nos resultados.

### Resultado da execução incluída

O treinamento foi encerrado após **14 épocas** pela parada antecipada. No teste
reservado com 21.892 batimentos, o modelo apresentou:

| Métrica | Resultado |
| --- | ---: |
| Acurácia | **95,41%** |
| Acurácia balanceada | **94,71%** |
| Precisão — anormal | **82,21%** |
| Recall — anormal | **93,64%** |
| F1-score — anormal | **87,55%** |
| AUC-ROC | **98,61%** |
| Baseline majoritário | 82,76% |

A matriz de confusão registrou 17.353 verdadeiros normais, 3.534 verdadeiros
anormais, 765 falsos positivos e 240 falsos negativos. Os valores completos e a
configuração do experimento estão em [`outputs/metricas.json`](outputs/metricas.json).

![Matriz de confusão do teste](outputs/matriz_confusao.png)

## 🖼 Exemplos

| Normal | Anormal |
| --- | --- |
| ![Exemplo de batimento normal](assets/exemplos/ecg_normal.png) | ![Exemplo de batimento anormal](assets/exemplos/ecg_anormal.png) |

As figuras são derivadas dos sinais públicos durante a execução do notebook e
servem apenas para demonstrar o pré-processamento.

## 📁 Estrutura de pastas

```text
pulseia-cardioia-mlp-ecg/
├── assets/
│   ├── exemplos/
│   │   ├── ecg_anormal.png
│   │   └── ecg_normal.png
│   └── logo-fiap.png
├── data/
│   └── README.md                # Os CSVs são baixados pelo notebook
├── notebooks/
│   └── diagnostico_visual_ecg_mlp.ipynb
├── outputs/
│   ├── exemplos_predicoes.png
│   ├── historico_treinamento.png
│   ├── matriz_confusao.png
│   ├── metricas.json
│   └── README.md
├── scripts/
│   └── executar_notebook.py     # Executa e salva todas as células
├── .gitignore
├── requirements.txt
└── README.md
```

## 🔧 Como executar no VS Code

Use **Python 3.11, 3.12 ou 3.13**; o ambiente verificado usa Python 3.13 no
macOS com Apple Silicon. No macOS, os pacotes fixados exigem macOS 14 ou superior.
No terminal, clone o repositório e entre na pasta:

```bash
git clone https://github.com/marcus-vlgarcia/pulseia-cardioia-mlp-ecg.git
cd pulseia-cardioia-mlp-ecg
```

Depois, dentro da pasta do projeto,
crie um ambiente virtual e instale as dependências:

### macOS ou Linux

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

### Windows PowerShell

```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Depois:

1. instale a extensão **Jupyter** do VS Code;
2. abra `notebooks/diagnostico_visual_ecg_mlp.ipynb`;
3. selecione o interpretador Python da pasta `.venv`;
4. clique em **Run All**.

Também é possível executar e salvar o notebook completo pelo terminal:

```bash
python scripts/executar_notebook.py
```

Para uma demonstração curta, após **Run All**, procure a célula
**Demonstração de um batimento**, altere `INDICE_DEMO` e execute somente essa
célula. Ela mostra a imagem, o rótulo da base, a classe prevista e a probabilidade
da classe anormal, fazendo uma nova chamada ao modelo treinado.

Na primeira execução, o notebook baixa automaticamente os dois CSVs MIT-BIH do
Kaggle. O download compactado tem aproximadamente 100 MB e os arquivos
descompactados ocupam cerca de 500 MB. Eles ficam apenas na pasta local `data/`
e são ignorados pelo Git.

Se o download automático estiver indisponível, baixe a versão 1 na página do
Kaggle, extraia `mitbih_train.csv` e `mitbih_test.csv` na pasta `data/` e execute
novamente. A conexão HTTPS é validada com certificados pelo pacote Requests.

O modelo `outputs/modelo_mlp_ecg.keras` é gerado localmente durante a execução;
ele não é publicado no Git. O notebook com as saídas, os gráficos e as métricas
ficam disponíveis no repositório.

## 📚 Fonte dos dados

- [ECG Heartbeat Categorization Dataset — Kaggle](https://www.kaggle.com/datasets/shayanfazeli/heartbeat), versão 1, por Shayan Fazeli;
- [MIT-BIH Arrhythmia Database — PhysioNet](https://physionet.org/content/mitdb/1.0.0/), de George Moody e Roger Mark;
- DOI da base original: [10.13026/C2F305](https://doi.org/10.13026/C2F305).

O Kaggle informa licença desconhecida para seu pacote processado. A fonte
MIT-BIH original informa a licença Open Data Commons Attribution License v1.0.
Por isso, este repositório não redistribui os CSVs processados: o notebook os
baixa da página pública indicada no enunciado.

## 🎥 Vídeo de demonstração

**Pendente para a entrega:** publicar o vídeo no YouTube como **não listado** e
substituir o campo abaixo pelo endereço final.

**Link do vídeo:** pendente.

## ⚠️ Limitações e uso responsável

- o modelo classifica um batimento isolado, não um paciente ou ECG completo;
- agrupar quatro classes diferentes como anormais simplifica o problema;
- a transformação em 32 × 32 perde resolução temporal;
- uma MLP não explora estrutura espacial como uma CNN, mas atende ao objetivo da
  atividade;
- os CSVs processados não trazem identificadores de paciente, então não é
  possível auditar separação por paciente;
- a base é antiga e não representa toda a diversidade clínica, demográfica e de
  equipamentos;
- as métricas refletem somente este experimento e não autorizam uso clínico.

O projeto é exclusivamente acadêmico e não substitui avaliação médica.

## 🗃 Histórico de lançamentos

- `1.1.0` — 06/10/2026: revisão completa, validação de CSVs, auditoria de
  duplicatas, download com certificados, registro de versões, gráficos com
  épocas iniciando em 1 e demonstração interativa de um batimento.
- `1.0.0` — 17/09/2026: criação do pipeline visual, notebook MLP, exemplos,
  avaliação e documentação da entrega.

## 📋 Licença

<img style="height:22px!important;margin-left:3px;vertical-align:text-bottom;" src="https://mirrors.creativecommons.org/presskit/icons/cc.svg?ref=chooser-v1" alt="Creative Commons"><img style="height:22px!important;margin-left:3px;vertical-align:text-bottom;" src="https://mirrors.creativecommons.org/presskit/icons/by.svg?ref=chooser-v1" alt="Attribution">

[MODELO GIT FIAP](https://github.com/agodoi/template) por [FIAP](https://fiap.com.br/)
está licenciado sob a licença
[Attribution 4.0 International](http://creativecommons.org/licenses/by/4.0/?ref=chooser-v1).
