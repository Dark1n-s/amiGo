export function getContrastTextColor(color: string): '#12110f' | '#f7f4ee' {
  const match = /^#([\da-f]{6})$/i.exec(color);
  if (!match) return '#12110f';

  const value = match[1];
  const channels = [0, 2, 4].map((offset) => {
    const channel = Number.parseInt(value.slice(offset, offset + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance =
    channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;

  return luminance > 0.179 ? '#12110f' : '#f7f4ee';
}
