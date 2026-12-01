from io import BytesIO

import numpy as np
from PIL import Image, ImageDraw, ImageOps

SIZE = (32, 32)
FORMATS = ("PNG", "JPEG", "WEBP")
MAX_PIXELS = 12_000_000


def render_beat(signal):
    """Reproduz a representação visual da etapa anterior (fundo claro)."""
    span = float(np.ptp(signal))
    normalized = (signal - signal.min()) / span if span else np.zeros_like(signal)
    canvas = Image.new("L", (288, 96), 255)
    xs = np.linspace(0, 287, len(signal)).astype(int)
    ys = ((1 - normalized) * 95).astype(int)
    ImageDraw.Draw(canvas).line(list(zip(xs, ys)), fill=0, width=2, joint="curve")
    return canvas.resize(SIZE, Image.Resampling.LANCZOS)


def model_pixels(image):
    small = image.convert("L").resize(SIZE, Image.Resampling.LANCZOS)
    return np.asarray(ImageOps.invert(small), dtype=np.uint8)[..., None]


def decode_image(data):
    with Image.open(BytesIO(data), formats=FORMATS) as image:
        if image.width * image.height > MAX_PIXELS:
            raise ValueError("A imagem ultrapassa o limite de 12 megapixels.")
        rgb = ImageOps.exif_transpose(image).convert("RGBA")
        background = Image.new("RGBA", rgb.size, "white")
        grayscale = Image.alpha_composite(background, rgb).convert("L")

    darkest, lightest = grayscale.getextrema()
    if lightest < 180 or lightest - darkest < 40:
        raise ValueError("Envie um traçado escuro e visível sobre fundo claro.")

    # Exclui o fundo antes de redimensionar, inclusive margens assimétricas.
    trace_mask = grayscale.point([255 if value < lightest - 20 else 0 for value in range(256)])
    bounds = trace_mask.getbbox()
    left, top, right, bottom = bounds
    if right - left < 2 or bottom - top < 2:
        raise ValueError("Envie a imagem de um batimento completo.")

    # Amostrar novamente sem suavizar preserva o traçado rasterizado da CNN.
    cropped = grayscale.crop(bounds).resize(SIZE, Image.Resampling.NEAREST)
    return model_pixels(cropped)
