import readXlsx from "read-excel-file/universal-single-thread";
import { decryptWorkbook, OoxmlEncryptionError } from "ooxml-encryption";
import { parseCrimeSheets } from "@/lib/crime-sheet";
import { AppError } from "@/lib/domain";

// Keep the password and the raw workbook in this disposable browser worker.
self.onmessage = async ({
  data,
}: {
  data: { file: File; password?: string };
}) => {
  try {
    let bytes: Uint8Array = new Uint8Array(await data.file.arrayBuffer());
    if (bytes[0] === 0xd0 && bytes[1] === 0xcf) {
      if (!data.password) {
        self.postMessage({ locked: true });
        return;
      }
      if (!self.crypto?.subtle)
        throw new AppError(
          "Abre la plataforma por HTTPS para leer archivos cifrados.",
        );
      bytes = await decryptWorkbook(bytes, data.password);
    }
    const sheets = await readXlsx(bytes);
    self.postMessage({ result: parseCrimeSheets(sheets) });
  } catch (e) {
    const error =
      e instanceof AppError
        ? e.message
        : e instanceof OoxmlEncryptionError && e.code === "invalidPassword"
          ? "La contraseña no es correcta. Inténtalo de nuevo."
          : "No se pudo abrir el archivo. Comprueba que sea una matriz XLSX válida y que el cifrado sea compatible con Excel moderno.";
    self.postMessage({ error });
  }
};
