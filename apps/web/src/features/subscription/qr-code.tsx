import QRCode from "qrcode";

/** Renders `content` as a QR image on the server, so no QR code is built in the browser. */
export async function QrCode({ content, label }: { content: string; label: string }) {
  const source = await QRCode.toDataURL(content, { errorCorrectionLevel: "M", margin: 1, width: 240 });

  // A data URL of a fixed-size image: next/image would only add a loader hop.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={source} alt={label} width={240} height={240} className="size-60 rounded-md border border-border bg-white p-2" />;
}
