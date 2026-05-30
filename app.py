from flask import Flask, render_template, request, send_file, jsonify
from PIL import Image
import pillow_heif
import io
import zipfile

pillow_heif.register_heif_opener()

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 500 * 1024 * 1024  # 500 MB

SUPPORTED = {"heic", "heif", "png", "jpg", "jpeg", "webp", "bmp", "tiff", "tif"}

FORMATS = {
    "png":  {"pil": "PNG",  "mime": "image/png",  "ext": "png"},
    "jpg":  {"pil": "JPEG", "mime": "image/jpeg", "ext": "jpg"},
    "heic": {"pil": "HEIF", "mime": "image/heic", "ext": "heic"},
}


def do_convert(stream, target):
    img = Image.open(stream)
    buf = io.BytesIO()

    if target == "jpg":
        if img.mode == "P":
            img = img.convert("RGBA")
        if img.mode in ("RGBA", "LA"):
            bg = Image.new("RGB", img.size, (255, 255, 255))
            bg.paste(img, mask=img.split()[-1])
            img = bg
        elif img.mode != "RGB":
            img = img.convert("RGB")
        img.save(buf, "JPEG", quality=92, optimize=True)

    elif target == "png":
        if img.mode not in ("RGB", "RGBA", "L", "LA", "P"):
            img = img.convert("RGBA")
        img.save(buf, "PNG", optimize=True)

    elif target == "heic":
        if img.mode == "P":
            img = img.convert("RGBA")
        if img.mode not in ("RGB", "RGBA"):
            img = img.convert("RGB")
        img.save(buf, "HEIF", quality=90)

    buf.seek(0)
    return buf


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/convert", methods=["POST"])
def convert():
    files = request.files.getlist("files")
    target = request.form.get("target", "png").lower()

    if target not in FORMATS:
        return jsonify({"error": "Formato no soportado"}), 400

    valid = []
    for f in files:
        if not f.filename:
            continue
        ext = f.filename.rsplit(".", 1)[-1].lower() if "." in f.filename else ""
        if ext in SUPPORTED:
            valid.append(f)

    if not valid:
        return jsonify({"error": "No se encontraron archivos compatibles"}), 400

    fmt = FORMATS[target]

    if len(valid) == 1:
        f = valid[0]
        try:
            buf = do_convert(f.stream, target)
            stem = f.filename.rsplit(".", 1)[0]
            return send_file(
                buf,
                mimetype=fmt["mime"],
                as_attachment=True,
                download_name=f'{stem}.{fmt["ext"]}',
            )
        except Exception as e:
            return jsonify({"error": str(e)}), 500

    zip_buf = io.BytesIO()
    with zipfile.ZipFile(zip_buf, "w", zipfile.ZIP_DEFLATED) as zf:
        for f in valid:
            try:
                buf = do_convert(f.stream, target)
                stem = f.filename.rsplit(".", 1)[0]
                zf.writestr(f'{stem}.{fmt["ext"]}', buf.read())
            except Exception:
                pass

    zip_buf.seek(0)
    return send_file(
        zip_buf,
        mimetype="application/zip",
        as_attachment=True,
        download_name="converted.zip",
    )


if __name__ == "__main__":
    print("\n  HEIC Converter → http://localhost:5000\n")
    app.run(debug=False, port=5000)
