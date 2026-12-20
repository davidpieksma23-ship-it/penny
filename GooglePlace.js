import React from "react";
export default function GooglePlace({ url }) {
  return (
    <iframe
      title="Google Maps"
      src={url}
      style={{ width: "100%", height: "100%", border: 0 }}
      allowFullScreen
      referrerPolicy="no-referrer-when-downgrade"
    />
  );
}
