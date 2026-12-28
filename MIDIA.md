# Origem das mídias

## Ingredientes da seção "A composição" (`public/ingredientes/`)

Imagens **geradas por IA**, enviadas pelo cliente/equipe em 15/12/2026.

- Ferramenta: ChatGPT (geração de imagem da OpenAI). Modelo exato não informado.
- Prompt base (em inglês): "Photorealistic studio product photo of a single [ingrediente] floating, isolated, soft diffused warm studio lighting, macro lens, ultra sharp, luxury perfume campaign style. No text, no logo, no props."
- Tratamento: fundo removido com `rembg` (modelo isnet-general-use; a baunilha já veio com fundo transparente), recorte, redução para até 512 px e conversão para WebP qualidade 82.
- Uso: texturas dentro da cena 3D (canvas), decorativas. A lista em texto das famílias continua no HTML.

| Arquivo | Ingrediente | Tamanho |
| --- | --- | --- |
| `laranja.webp` | Fatia de laranja | 48 KB |
| `petala-rosa.webp` | Pétala de rosa | 20 KB |
| `baunilha.webp` | Fava de baunilha | 17 KB |
| `anis.webp` | Anis-estrelado | 59 KB |
| `pimenta-rosa.webp` | Pimenta-rosa | 39 KB |
| `cedro.webp` | Lasca de cedro | 27 KB |
| `ambar.webp` | Resina de âmbar | 40 KB |

## Prévia do link (`public/og-image.jpg`)

Quadro aos 7 s do vídeo `public/video/pr-intro.mp4` (mídia já existente no projeto), recortado para 1200×630.

## Vídeo da seção 04 (`public/video/exhibition/entrada-loja-*`)

Derivado do vídeo `atomizer-gold.mp4`, que já existia no projeto (a origem do original não está registrada). Em 28/12/2026 foi cortado de 0,5 s a 6,5 s, sem áudio, com um quadro-chave a cada 6 quadros para avançar e voltar com a rolagem. Nenhuma imagem nova foi gerada.

| Arquivo | Uso | Tamanho |
| --- | --- | --- |
| `entrada-loja-1600.mp4` | Telas acima de 900 px | 3,4 MB |
| `entrada-loja-960.mp4` | Celular | 1,8 MB |
| `entrada-loja.webp` | Primeiro quadro, enquanto o vídeo carrega | 22 KB |

## Música de fundo (`public/audio/eternity.mp3`)

"Eternity", de Kevin MacLeod. Baixada de https://incompetech.com em 28/12/2026 e escolhida pelo cliente.

- Licença: Creative Commons Atribuição 4.0 (https://creativecommons.org/licenses/by/4.0/). Permite uso comercial e **exige crédito**: ele está no rodapé do site (`footer__credit`) e não pode ser removido enquanto a faixa tocar.
- Alterações: silêncio das pontas cortado, volume reduzido e conversão para MP3 96 kbps (2,3 MB, 3min13).
