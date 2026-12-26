import qrcode from "qrcode-generator";

/** A QR code as an image the browser can print. */
export function qrImage(text: string) {
  const qr = qrcode(0, "M");
  qr.addData(text);
  qr.make();
  return qr.createDataURL(4, 0);
}
