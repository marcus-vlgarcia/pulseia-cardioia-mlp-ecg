"""Testes de regressão para imagens enviadas pelo app."""

from io import BytesIO
from pathlib import Path
import unittest

import numpy as np
from PIL import Image, ImageOps

from ecg import decode_image


def png_bytes(image):
    buffer = BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


class UploadPreprocessingTest(unittest.TestCase):
    def test_white_padding_keeps_the_same_model_input(self):
        assets = Path(__file__).resolve().parents[1] / "mobile" / "assets"
        for name in ("ecg-normal.png", "ecg-anormal.png"):
            with self.subTest(name=name), Image.open(assets / name) as original:
                expected = decode_image(png_bytes(original))
                enlarged = original.resize((192, 192), Image.Resampling.NEAREST)
                for image in (original, enlarged):
                    padded = ImageOps.expand(image, border=(8, 12, 4, 6), fill=255)
                    np.testing.assert_array_equal(decode_image(png_bytes(padded)), expected)

    def test_rejects_blank_or_low_contrast_images(self):
        low_contrast = Image.new("L", (32, 32), 240)
        low_contrast.putpixel((12, 12), 225)
        for image in (Image.new("L", (32, 32), 255), Image.new("L", (32, 32), 0), low_contrast):
            with self.assertRaisesRegex(ValueError, "traçado escuro"):
                decode_image(png_bytes(image))


if __name__ == "__main__":
    unittest.main()
