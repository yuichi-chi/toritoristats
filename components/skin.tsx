export function Skin({ uuid, size = 32, body = false }: { uuid: string; size?: number; body?: boolean }) {
  const src = body
    ? `https://mc-heads.net/body/${encodeURIComponent(uuid)}`
    : `https://mc-heads.net/avatar/${encodeURIComponent(uuid)}/${size}`;
  const width = body ? 80 : size;
  const height = body ? 160 : size;
  return (
    // Remote skins stay on a plain img so server and client attributes match.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      width={width}
      height={height}
      className={body ? "h-40 w-20 object-contain" : "rounded-lg"}
    />
  );
}
