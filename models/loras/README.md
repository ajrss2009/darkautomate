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

## LoRAs de vídeo do MiniMax H3 (`minimax_h3/`, 31/12/2026)

As 26 LoRAs de luta, movimento e aceleração usadas nas cenas de ação (Singularity V3 × 10Eros, UltraFrame, pi-H3) estão em
`minimax_h3/` e catalogadas em `loras.json` com o sha256 (família `minimax_h3` → `<Wan2GP>/loras/minimax_h3/`).
Destaques: `BUNNY_Pure_2D_Anime` (anime, 0,6–0,7), `Bunny_weapon_combatV1` (armas, 0,6), `GunFu`, `H3_COMBAT_V3`,
`H3_Fight_Flow_V2`, `H3_High_Tension_Combat`, `CROWN_H3_VFX_Combat_Boost_V2_r64` (poderes, 0,45–0,5), `sakuga_staging_r16`,
`Motion_Repair_V2` (0,35–0,5 com LoRA de combate), `SuperHunman` (SuperHuman, 0,6–0,65), `minimax_h3_Impact_Response_Slider` (1,0),
KinetiX (hit-stop, cadeia cinética, carga, atrito) e os aceleradores `minimax_h3_ref2v_turbo_fusion_8step_v1.0_comfyui`,
`pika_h3_flex_ref2va_v1_bf16`, AnyFlow 2.0 e pi-H3 1.5 DWD. A QKVM 4 passos (FL2VA) ficou guardada mas não é usada.
