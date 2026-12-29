# LoRAs dos estilos de imagem

Os arquivos .safetensors NÃO ficam no git (só no disco, nesta pasta). Os links de instalação estão em
[`loras.json`](loras.json): o instalador (`scripts/instalar.ps1`, passo 4) põe cada LoRA em `<Wan2GP>/loras/<família>/`
copiando daqui, ou baixando de um link compartilhado em `mirrors` (Google Drive etc.) ou do Civitai (com `CIVITAI_TOKEN`),
e confere o sha256.

Pasta compartilhada no Google Drive (mirrors): https://drive.google.com/drive/folders/1zNlEyFJJcXhhWPLg83g2NoQMjFPFFq5v O app também copia daqui quando falta no Wan2GP (execução pelo código).

| Estilo visual | Arquivo | Família | Gatilho | Página |
|---|---|---|---|---|
| 📸 Realistic Snapshot | `z_image/RealisticSnapshot-Zimage-Turbov5.safetensors` | Z-Image Turbo | — | https://civitai.com/models/2268008?modelVersionId=2617751 |
| 🧑 Human After All (força 0,8) | `krea2/ta86_haa-human-after-all-krea2-v1.safetensors` | Krea 2 Turbo | `ta86_haa` | https://civitai.com/models/3019799?modelVersionId=3428607 |
| 🌙 Noirven | `krea2/noirvenkr-krea-2-base7.safetensors` | Krea 2 Turbo | `noirvenKR` | https://civitai.com/models/3033457?modelVersionId=3462380 |
| 📷 Digicam 2010 | `krea2/SEEDRAAI-Early-2010s-Digicam-Photography-Krea2Turbo-v2.safetensors` | Krea 2 Turbo | — | https://civitai.com/models/2895477?modelVersionId=3473766 |
| ✨ What I like | `krea2/what-i-like-krea-2-epoch-10.safetensors` | Krea 2 Turbo | — | https://civitai.com/models/1160367?modelVersionId=3489108 |
| 🇰🇷 NexBlend K-drama | `krea2/NexBlend12kr2.safetensors` | Krea 2 Turbo | — | https://civitai.com/models/3032613?modelVersionId=3445430 |
| 👑 NexBlend 1.1 editorial | `krea2/NexBlend11KR2.safetensors` | Krea 2 Turbo | — | https://civitai.com/models/3011449?modelVersionId=3417724 |
| 🤍 Porcelain Skin (força 0,5) | `krea2/porcelain-skin-krea2-v1.safetensors` | Krea 2 Turbo | `porcelain skin` | https://civitai.com/models/3036618?modelVersionId=3450618 |
| (opcional, a instalar) Realistic Snapshot Krea2 v1.0, 1,49 GB | `krea2/RealisticSnapshotKrea2V2.safetensors` | Krea 2 | — | https://civitai.com/models/2268008?modelVersionId=3371723 |
