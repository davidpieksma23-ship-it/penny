import React from "react";
import { WebView } from "react-native-webview";
export default function GooglePlace({ url, failed }) {
  const source = React.useMemo(
    () => ({
      html:
        '<meta name="viewport" content="width=device-width, initial-scale=1"><body style="margin:0"><iframe width="100%" height="100%" style="border:0" src="' +
        url +
        '"></iframe></body>',
    }),
    [url],
  );
  return (
    <WebView
      source={source}
      incognito
      originWhitelist={["*"]}
      onShouldStartLoadWithRequest={(r) =>
        r.url === "about:blank" ||
        r.url.startsWith("data:text/html") ||
        /^https:\/\/(maps|www)\.google\.com\/maps/.test(r.url)
      }
      onError={failed}
      onHttpError={failed}
      allowFileAccess={false}
      geolocationEnabled={false}
      setSupportMultipleWindows={false}
    />
  );
}
