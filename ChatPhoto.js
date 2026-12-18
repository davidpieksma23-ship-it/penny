import React from "react";
import { Image, View } from "react-native";
import * as Picker from "expo-image-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { request } from "./cloud";
import { session } from "./storage";
import { Link, T, gray } from "./ui";

export async function pickPhoto() {
  const result = await Picker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    exif: false,
  });
  if (result.canceled) return null;
  const { uri, width, height } = result.assets[0];
  const resize =
    width > height
      ? { width: Math.min(width, 1280) }
      : { height: Math.min(height, 1280) };
  const image = await manipulateAsync(uri, [{ resize }], {
    compress: 0.72,
    format: SaveFormat.JPEG,
    base64: true,
  });
  if (!image.base64 || image.base64.length > 1950000)
    throw Error("Choose a smaller photo.");
  return "data:image/jpeg;base64," + image.base64;
}
export function ChatPhoto({ id }) {
  const [uri, set] = React.useState("");
  const [status, say] = React.useState("");
  async function view() {
    say("Loading photo…");
    try {
      const a = JSON.parse(await session.get());
      const data = await request(a.base, "chat-photo", { id }, a.token);
      if (!data.url) throw Error();
      set(data.url);
      say("");
    } catch {
      say("Photo unavailable. Check your account and connection.");
    }
  }
  return (
    <View>
      {uri ? (
        <Image
          accessibilityLabel="Attached photo"
          style={{ height: 190, width: 175, borderRadius: 12 }}
          resizeMode="contain"
          source={{ uri }}
          onError={() => {
            set("");
            say("Couldn’t load photo.");
          }}
        />
      ) : (
        <Link title="View photo" press={view} />
      )}
      {!!status && (
        <T size={13} c={gray}>
          {status}
        </T>
      )}
    </View>
  );
}
