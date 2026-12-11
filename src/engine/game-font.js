export function gameFont(size, weight = 700) {
  return `${weight} ${size}px Lora, serif`;
}

export async function loadGameFont() {
  // Map signs and titles are baked into canvases during map creation.
  await document.fonts?.load(gameFont(10), 'Trấn Uyên').catch(() => {});
}
