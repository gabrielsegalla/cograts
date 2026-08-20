type StaticPixOptions = {
  key: string;
  amount: number;
  merchantName: string;
  merchantCity: string;
};

function tlv(id: string, value: string) {
  const length = new TextEncoder().encode(value).length;
  if (length > 99) throw new Error(`Campo Pix ${id} excede 99 bytes.`);
  return `${id}${String(length).padStart(2, "0")}${value}`;
}

function normalizeEmvText(value: string, maxLength: number) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9 $%*+\-./:]/g, "").toUpperCase().slice(0, maxLength);
}

function crc16Ccitt(payload: string) {
  let crc = 0xffff;
  for (const byte of new TextEncoder().encode(payload)) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

export function createStaticPixPayload({ key, amount, merchantName, merchantCity }: StaticPixOptions) {
  if (!key.trim()) throw new Error("A chave Pix é obrigatória.");
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("O valor do Pix deve ser maior que zero.");

  const merchantAccount = tlv("00", "br.gov.bcb.pix") + tlv("01", key.trim());
  const additionalData = tlv("05", "***");
  const payloadWithoutCrc = [
    tlv("00", "01"),
    tlv("26", merchantAccount),
    tlv("52", "0000"),
    tlv("53", "986"),
    tlv("54", amount.toFixed(2)),
    tlv("58", "BR"),
    tlv("59", normalizeEmvText(merchantName, 25)),
    tlv("60", normalizeEmvText(merchantCity, 15)),
    tlv("62", additionalData),
    "6304",
  ].join("");

  return payloadWithoutCrc + crc16Ccitt(payloadWithoutCrc);
}
