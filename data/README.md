# Dados

O notebook baixa automaticamente a versão 1 do dataset público
[ECG Heartbeat Categorization Dataset](https://www.kaggle.com/datasets/shayanfazeli/heartbeat),
recomendado no enunciado da atividade.

Os arquivos CSV não são versionados neste repositório porque o pacote compactado
tem aproximadamente 100 MB e, descompactado, ultrapassa 500 MB. Após a primeira
execução, esta pasta recebe `mitbih_train.csv` e `mitbih_test.csv`.

Cada linha possui 187 amplitudes normalizadas de um batimento e, na última
coluna, uma classe de 0 a 4. Neste projeto, a classe 0 é convertida em **normal**
e as classes 1 a 4 são agrupadas como **anormal**, formando o problema binário
solicitado.
