"""Executa o notebook completo no Python ativo e salva suas saídas."""

import sys
from pathlib import Path

import nbformat
from nbclient import NotebookClient
from jupyter_client.kernelspec import KernelSpecManager


def main():
    raiz = Path(__file__).resolve().parents[1]
    caminho = raiz / 'notebooks/diagnostico_visual_ecg_mlp.ipynb'
    notebook = nbformat.read(caminho, as_version=4)
    # Usa o ambiente ativo, mesmo se outro Python estiver registrado no Jupyter.
    especificacao = KernelSpecManager().get_kernel_spec('python3')
    especificacao.argv[0] = sys.executable
    cliente = NotebookClient(
        notebook, timeout=1800, kernel_name='python3', allow_errors=False,
        resources={'metadata': {'path': str(raiz)}},
    )
    from jupyter_client import KernelManager
    cliente.km = KernelManager(kernel_name='python3')
    cliente.km._kernel_spec = especificacao
    cliente.execute()
    nbformat.validate(notebook)
    nbformat.write(notebook, caminho)
    print('Notebook executado sem erros:', caminho)
    print('Métricas atualizadas em outputs/metricas.json.')


if __name__ == '__main__':
    main()
