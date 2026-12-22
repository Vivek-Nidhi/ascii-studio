# ASCII Studio Backend

FastAPI + OpenCV + NumPy + Pillow + FFmpeg processing engine for ASCII Studio.

## Quick Start

```bash
python -m venv venv
# Windows PowerShell
venv\Scripts\activate
# Linux / macOS
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload
```

Interactive OpenAPI documentation is served at `http://localhost:8000/docs`.

## Run Tests

```bash
pytest -v
```
