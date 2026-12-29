# LoRAs dos estilos de imagem

Usadas pelos estilos visuais com LoRA (`src/shared/image-loras.ts`). O app procura cada arquivo em `<Wan2GP>/loras/<família>/`
e, se não achar, copia daqui (`models/loras/<família>/`). Guardadas pelo Git LFS.

| Estilo visual | Arquivo | Família | Gatilho | Força |
|---|---|---|---|---|
| 📸 Realistic Snapshot | `z_image/RealisticSnapshot-Zimage-Turbov5.safetensors` | Z-Image Turbo | `ta86_haa` | 1,0 |
| 🌙 Noirven | `krea2/noirvenkr-krea-2-base7.safetensors` (Civitai 3462380) | Krea 2 Turbo | `noirvenKR` | 1,0 |
| 📷 Digicam 2010 | `krea2/SEEDRAAI-Early-2010s-Digicam-Photography-Krea2Turbo-v2.safetensors` (Civitai 3473766) | Krea 2 Turbo | — | 1,0 |
| ✨ What I like | `krea2/what-i-like-krea-2-epoch-10.safetensors` (Civitai 3489108; feita para prompts curtos, força -1..2) | Krea 2 Turbo | — | 1,0 |
| 🇰🇷 NexBlend K-drama | `krea2/NexBlend12kr2.safetensors` (Civitai 3445430) | Krea 2 Turbo | — | 1,0 |
