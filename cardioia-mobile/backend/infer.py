"""Processo de inferência chamado pelo servidor Node.js."""

import base64
import binascii
import json
import math
from pathlib import Path
import sys

from PIL import Image, UnidentifiedImageError
import tensorflow as tf

from ecg import decode_image

MODEL_PATH = Path(__file__).with_name("models") / "cardioia_cnn.keras"


def classify(model, image_base64):
    data = base64.b64decode(image_base64, validate=True)
    pixels = decode_image(data)
    abnormal = float(model(pixels[None, ...], training=False).numpy()[0, 0])
    if not math.isfinite(abnormal) or not 0 <= abnormal <= 1:
        raise RuntimeError("Saída inválida da CNN.")
    return {
        "model": "cardioia-cnn-v1",
        "category": "anormal" if abnormal >= .5 else "normal",
        "scores": {"normal": 1 - abnormal, "anormal": abnormal},
    }


def main():
    model = tf.keras.models.load_model(MODEL_PATH, compile=False)
    print(json.dumps({"ready": True}), flush=True)
    for line in sys.stdin:
        try:
            result = classify(model, json.loads(line)["image"])
        except (UnidentifiedImageError, Image.DecompressionBombError, OSError, binascii.Error):
            result = {"error": "Envie uma imagem PNG, JPEG ou WebP válida."}
        except ValueError as error:
            result = {"error": str(error)}
        print(json.dumps(result), flush=True)


if __name__ == "__main__":
    main()
