import { Platform } from "react-native";
import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
export async function exportText(filename, content, type) {
  if (Platform.OS === "web") {
    const a = document.createElement("a"),
      url = URL.createObjectURL(new Blob([content], { type }));
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }
  if (!(await Sharing.isAvailableAsync())) throw Error("Sharing unavailable");
  const f = new File(Paths.cache, filename);
  f.create({ overwrite: true });
  f.write(content);
  try {
    await Sharing.shareAsync(f.uri, { mimeType: type });
  } finally {
    if (f.exists) f.delete();
  }
}
