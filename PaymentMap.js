import React, { useState } from "react";
import { View, Image, Linking } from "react-native";
import { project, validPin } from "./replayLogic";
import { T, Link, gray } from "./ui";

export function PaymentMap({ pin, accuracy }) {
  const [zoom, set] = useState(null),
    [width, measure] = useState(0),
    [error, fail] = useState("");
  if (!validPin(pin)) return null;
  const height = 205;
  const { tiles, points } =
    zoom && width
      ? project([pin], width, height, zoom)
      : { tiles: [], points: [] };
  const open = (url) =>
    Linking.openURL(url).catch(() => fail("Unable to open Maps."));
  const point = pin.join(",");
  return (
    <View
      style={{ gap: 4 }}
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
    >
      {accuracy > 0 && <T size={14}>Estimated accuracy ±{accuracy} m</T>}
      <Link
        title={zoom ? "Hide map" : "Show nearby buildings"}
        press={() => {
          fail("");
          set(zoom ? null : 18);
        }}
      />
      {!zoom ? (
        <T size={13} c={gray}>
          Opening the map shares this area with OpenStreetMap.
        </T>
      ) : (
        <>
          <View
            style={{
              overflow: "hidden",
              borderRadius: 16,
              height,
              backgroundColor: "#ede8dc",
            }}
          >
            {tiles.map((t) => (
              <Image
                key={t.uri}
                source={{
                  uri: t.uri,
                  headers: {
                    "User-Agent": "PennyBudget/3.3 (com.paytin.budget)",
                  },
                }}
                onError={() => fail("Map unavailable. Try satellite view.")}
                style={{
                  position: "absolute",
                  width: 256,
                  height: 256,
                  left: t.left,
                  top: t.top,
                }}
              />
            ))}
            {points.map(([x, y]) => (
              <View
                key="pin"
                style={{
                  position: "absolute",
                  left: x - 10,
                  top: y - 10,
                  height: 20,
                  width: 20,
                  borderRadius: 10,
                  backgroundColor: "#1665ea",
                  borderWidth: 3,
                  borderColor: "white",
                }}
              />
            ))}
            <View
              style={{
                position: "absolute",
                right: 0,
                bottom: 0,
                backgroundColor: "white",
                padding: 3,
              }}
            >
              <T size={12}>© OpenStreetMap contributors</T>
            </View>
          </View>
          <Link
            title={zoom === 18 ? "Wider area" : "Building detail"}
            press={() => {
              fail("");
              set(zoom === 18 ? 16 : 18);
            }}
          />
          <Link
            title="Satellite view in Google Maps"
            press={() =>
              open(
                "https://www.google.com/maps/@?api=1&map_action=map&center=" +
                  point +
                  "&zoom=19&basemap=satellite",
              )
            }
          />
          <Link
            title="Open pin in Google Maps"
            press={() =>
              open("https://www.google.com/maps/search/?api=1&query=" + point)
            }
          />
          {!!error && <T>{error}</T>}
        </>
      )}
    </View>
  );
}
