"""Treina uma CNN binária com os CSVs MIT-BIH da etapa anterior."""

import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
import tensorflow as tf
from sklearn.metrics import balanced_accuracy_score, confusion_matrix, f1_score, roc_auc_score
from sklearn.model_selection import train_test_split

from ecg import model_pixels, render_beat

ROOT = Path(__file__).resolve().parents[1]


def read_csv(path):
    rows = pd.read_csv(path, header=None, dtype=np.float32).to_numpy()
    if rows.shape[1] != 188 or not np.isfinite(rows).all():
        raise ValueError(f"CSV MIT-BIH inválido: {path}")
    if not np.isin(rows[:, -1], np.arange(5)).all():
        raise ValueError(f"Rótulos MIT-BIH inválidos: {path}")
    return rows[:, :-1], (rows[:, -1] != 0).astype(np.uint8)


def images(signals):
    return np.stack([model_pixels(render_beat(row)) for row in signals])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("data_dir", type=Path)
    args = parser.parse_args()
    tf.keras.utils.set_random_seed(42)
    rng = np.random.default_rng(42)
    x, y = read_csv(args.data_dir / "mitbih_train.csv")
    selected = np.concatenate([
        rng.choice(np.flatnonzero(y == label), size=10_000, replace=False)
        for label in (0, 1)
    ])
    x_train, x_val, y_train, y_val = train_test_split(
        images(x[selected]), y[selected], test_size=.2, random_state=42, stratify=y[selected]
    )
    x_test, y_test = read_csv(args.data_dir / "mitbih_test.csv")
    model = tf.keras.Sequential([
        tf.keras.Input(shape=(32, 32, 1)),
        tf.keras.layers.Rescaling(1 / 255),
        tf.keras.layers.Conv2D(12, 3, activation="relu", padding="same"),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Conv2D(24, 3, activation="relu", padding="same"),
        tf.keras.layers.MaxPooling2D(),
        tf.keras.layers.Flatten(),
        tf.keras.layers.Dense(32, activation="relu"),
        tf.keras.layers.Dropout(.2),
        tf.keras.layers.Dense(1, activation="sigmoid"),
    ], name="cardioia_cnn")
    model.compile(optimizer="adam", loss="binary_crossentropy", metrics=["accuracy"])
    history = model.fit(
        x_train, y_train, validation_data=(x_val, y_val), batch_size=128, epochs=16,
        callbacks=[tf.keras.callbacks.EarlyStopping(patience=3, restore_best_weights=True)],
        verbose=2,
    )
    scores = model.predict(images(x_test), batch_size=256, verbose=0).ravel()
    predicted = (scores >= .5).astype(np.uint8)
    inference_model = tf.keras.models.clone_model(model)
    inference_model.set_weights(model.get_weights())
    inference_model.save(ROOT / "backend/models/cardioia_cnn.keras")
    metrics = {
        "seed": 42, "train_size": len(y_train), "validation_size": len(y_val),
        "test_size": len(y_test), "epochs": len(history.epoch),
        "accuracy": float(np.mean(predicted == y_test)),
        "balanced_accuracy": balanced_accuracy_score(y_test, predicted),
        "f1_abnormal": f1_score(y_test, predicted),
        "roc_auc": roc_auc_score(y_test, scores),
        "confusion_matrix_normal_abnormal": confusion_matrix(y_test, predicted).tolist(),
    }
    (ROOT / "backend/models/metrics.json").write_text(json.dumps(metrics, indent=2) + "\n")
    for label, name in [(0, "normal"), (1, "anormal")]:
        correct = np.flatnonzero((y_test == label) & (predicted == label))
        indices = correct[(scores[correct] >= .08) & (scores[correct] <= .92)]
        index = (indices if len(indices) else correct)[0]
        render_beat(x_test[index]).save(ROOT / f"mobile/assets/ecg-{name}.png")
        print(f"Amostra {name}: linha {index}, escore Anormal {scores[index]:.5f}")
    print(metrics)


if __name__ == "__main__":
    main()
