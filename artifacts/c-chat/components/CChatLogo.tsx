import React from "react";
import Svg, { Path, Circle, Defs, RadialGradient, Stop, LinearGradient } from "react-native-svg";

interface CChatLogoProps {
  size?: number;
  showText?: boolean;
}

export function CChatLogo({ size = 32 }: CChatLogoProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <RadialGradient id="bgGrad" cx="50%" cy="40%" r="60%">
          <Stop offset="0%" stopColor="#8B5CF6" />
          <Stop offset="60%" stopColor="#7C3AED" />
          <Stop offset="100%" stopColor="#4C1D95" />
        </RadialGradient>
        <LinearGradient id="cGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" />
          <Stop offset="100%" stopColor="#C4B5FD" />
        </LinearGradient>
        <LinearGradient id="dotGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#06B6D4" />
          <Stop offset="100%" stopColor="#0EA5E9" />
        </LinearGradient>
      </Defs>
      <Circle cx="32" cy="32" r="30" fill="url(#bgGrad)" />
      <Path
        d="M42 20C42 20 40 18 32 18C22 18 15 24.5 15 32C15 39.5 21 44 29 44L29 50L36 44C40 44 49 40.5 49 32C49 27 46 22 42 20Z"
        fill="rgba(255,255,255,0.08)"
      />
      <Path
        d="M37 22C37 22 35.5 20.5 29.5 20.5C21.5 20.5 16 26 16 32.5C16 39 21.5 43 28 43L28 48L34 43C37.5 43 45 40 45 32.5C45 28 42.5 24 37 22Z"
        fill="none"
      />
      <Path
        d="M38 24C36 22.5 33 22 30 22C22 22 17 27 17 33C17 39 22.5 43 30 43L30 47L35.5 43C39 43 47 40 47 33C47 29 43.5 25.5 38 24Z"
        fill="rgba(139,92,246,0.3)"
      />
      <Path
        d="M38.5 24.5C34.5 21.5 26 21.5 21 27C17.5 31 18 37 22 40.5C24 42.5 27 43.5 30 43.5L30 47.5L36 43.5C40.5 43.5 47.5 40.5 47.5 33C47.5 29 44 26 38.5 24.5Z"
        fill="rgba(255,255,255,0.04)"
      />
      <Path
        d="M39 27C39 27 37 25.5 31 25.5C24 25.5 19.5 29.5 19.5 33.5C19.5 37.5 24 41 31 41L31 44.5L36 41C39 41 44.5 38.5 44.5 33.5C44.5 30 42 28 39 27Z"
        fill="rgba(0,0,0,0.15)"
      />
      <Path
        d="M33.5 29C31.8 27.5 28.5 26.5 25.5 27.5C21.5 29 20 33 22.5 36C24 37.8 26.5 38.5 29 38.5"
        stroke="url(#cGrad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      <Path
        d="M29 38.5C31 38.5 33.5 37.8 35 36.5"
        stroke="url(#cGrad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        fill="none"
      />
      <Circle cx="44" cy="24" r="7" fill="url(#dotGrad)" />
      <Circle cx="44" cy="24" r="4" fill="#FFFFFF" opacity="0.9" />
      <Circle cx="44" cy="24" r="2" fill="url(#dotGrad)" />
    </Svg>
  );
}
