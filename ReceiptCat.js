import React from "react";
import Svg, { G, Path, Ellipse, Circle, Text } from "react-native-svg";
export function ReceiptCat({ size }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 160 160">
      <Ellipse cx="89" cy="148" rx="57" ry="6" fill="#e4ae63" />
      <G
        stroke="#17100f"
        strokeWidth="4"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="#fffdf8"
      >
        <Path d="M112 119 Q144 137 146 111 Q160 100 156 124 Q151 146 111 137Z" />
        <Path d="M63 79 Q49 107 61 131 Q45 149 76 147 L108 147 Q136 148 122 111 L110 81Z" />
        <Path d="M46 46 Q40 1 58 14 L81 28 Q92 25 108 32 Q144 7 140 37 L135 59 Q150 100 97 102 Q24 102 46 46Z" />
        <Path
          fill="#ff9588"
          stroke="none"
          d="M53 37 L55 21 L69 32Z M118 38 L133 29 L130 48Z"
        />
        <Path d="M45 64 L33 60 M44 72 L31 73 M136 71 L149 68 M135 78 L147 83" />
        <Ellipse cx="65" cy="57" rx="3" ry="5" fill="#15100f" />
        <Ellipse cx="108" cy="62" rx="3" ry="5" fill="#15100f" />
        <Path d="M80 64 L85 65 L82 68 L78 71 M82 68 L85 72" />
        <G fill="#ff99ad" stroke="none">
          <Ellipse cx="57" cy="71" rx="7" ry="5" />
          <Ellipse cx="115" cy="76" rx="7" ry="5" />
        </G>
        <Circle cx="86" cy="109" r="12" fill="#ffdb38" />
        <Path
          d="M16 66 L55 61 L70 123 L60 121 L54 128 L47 124 L40 131 L32 128Z"
          fill="#ff907d"
        />
        <Path d="M29 77 L49 74 M31 87 L52 84 M35 98 L48 96" />
        <Path d="M29 107 C10 92 9 118 32 121 Q44 117 29 107Z M112 111 L96 94 Q84 76 101 79 L118 92 M90 128 L90 144" />
        <Path stroke="#2864f9" d="M14 26 L28 37 M32 15 L35 28 M8 46 L21 47" />
      </G>
      <Text x="86" y="114" fontSize="15" fontWeight="bold" textAnchor="middle">
        P
      </Text>
    </Svg>
  );
}
