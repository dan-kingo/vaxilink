import * as React from "react";
import Svg, {
  Rect,
  Circle,
  Path,
  Defs,
  LinearGradient,
  Stop,
  G,
} from "react-native-svg";

type Props = {
  width?: number;
  height?: number;
};

export function ClinicIllustration({ width = 431, height = 220 }: Props) {
  return (
    <Svg width={width} height={height} viewBox="0 0 431 220" fill="none">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#D6E8FF" />
          <Stop offset="1" stopColor="#EBF3FF" />
        </LinearGradient>
        <LinearGradient id="bldg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#FFFFFF" />
          <Stop offset="1" stopColor="#F0F5FF" />
        </LinearGradient>
        <LinearGradient id="roof" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#2588EB" />
          <Stop offset="1" stopColor="#1A6BB8" />
        </LinearGradient>
        <LinearGradient id="accent" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#4DA3F0" />
          <Stop offset="1" stopColor="#2588EB" />
        </LinearGradient>
        <LinearGradient id="cross" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FF6B6B" />
          <Stop offset="1" stopColor="#EF4444" />
        </LinearGradient>
        <LinearGradient id="ground" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#B8E6C8" />
          <Stop offset="1" stopColor="#90D5A8" />
        </LinearGradient>
        <LinearGradient id="tree" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#6BCB8A" />
          <Stop offset="1" stopColor="#4CAF6E" />
        </LinearGradient>
        <LinearGradient id="sun" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#FFD93D" />
          <Stop offset="1" stopColor="#FF9F43" />
        </LinearGradient>
      </Defs>

      {/* Sky */}
      <Rect width={431} height={220} fill="url(#sky)" rx={24} />

      {/* Sun */}
      <Circle cx={350} cy={45} r={28} fill="url(#sun)" opacity={0.6} />
      <Circle cx={350} cy={45} r={22} fill="#FFF3D6" opacity={0.4} />

      {/* Clouds */}
      <G opacity={0.6}>
        <Path
          d="M80 60 C80 50 90 45 100 50 C105 40 120 40 125 50 C135 48 140 58 135 65 L80 65Z"
          fill="white"
        />
        <Path
          d="M290 80 C290 72 298 68 306 72 C310 64 322 64 326 72 C334 70 338 78 334 83 L290 83Z"
          fill="white"
        />
      </G>

      {/* Ground */}
      <Rect x={0} y={175} width={431} height={45} fill="url(#ground)" rx={0} />

      {/* Main Building */}
      <G>
        <Rect
          x={140}
          y={85}
          width={150}
          height={100}
          rx={12}
          fill="url(#bldg)"
        />
        <Rect
          x={140}
          y={75}
          width={150}
          height={18}
          rx={9}
          fill="url(#roof)"
        />
        {/* Roof accent */}
        <Rect
          x={195}
          y={75}
          width={40}
          height={18}
          rx={9}
          fill="url(#accent)"
        />

        {/* Left window */}
        <Rect x={160} y={108} width={32} height={36} rx={6} fill="#E8F0FE" />
        <Rect x={164} y={112} width={24} height={28} rx={4} fill="white" />
        <Rect x={176} y={112} width={1} height={28} fill="#E8F0FE" />
        <Rect x={164} y={126} width={24} height={1} fill="#E8F0FE" />

        {/* Right window */}
        <Rect x={238} y={108} width={32} height={36} rx={6} fill="#E8F0FE" />
        <Rect x={242} y={112} width={24} height={28} rx={4} fill="white" />
        <Rect x={254} y={112} width={1} height={28} fill="#E8F0FE" />
        <Rect x={242} y={126} width={24} height={1} fill="#E8F0FE" />

        {/* Door */}
        <Rect x={198} y={143} width={34} height={42} rx={8} fill="url(#accent)" />
        <Rect x={202} y={147} width={26} height={34} rx={6} fill="#2588EB" />
        {/* Door handle */}
        <Circle cx={222} cy={167} r={3} fill="white" opacity={0.8} />
      </G>

      {/* Medical Cross on roof */}
      <G>
        <Rect x={202} y={77} width={6} height={14} rx={1.5} fill="white" />
        <Rect x={207} y={82} width={14} height={6} rx={1.5} fill="white" />
      </G>

      {/* Left Tree */}
      <G>
        <Rect x={105} y={155} width={8} height={20} rx={3} fill="#8B6B4A" />
        <Circle cx={109} cy={148} r={18} fill="url(#tree)" />
        <Circle cx={100} cy={158} r={14} fill="#3E9F5E" opacity={0.6} />
        <Circle cx={118} cy={158} r={12} fill="#3E9F5E" opacity={0.6} />
      </G>

      {/* Right Tree */}
      <G>
        <Rect x={316} y={155} width={7} height={20} rx={3} fill="#8B6B4A" />
        <Circle cx={319} cy={148} r={16} fill="url(#tree)" />
        <Circle cx={311} cy={156} r={12} fill="#3E9F5E" opacity={0.6} />
        <Circle cx={328} cy={156} r={10} fill="#3E9F5E" opacity={0.6} />
      </G>

      {/* Small bush */}
      <Circle cx={275} cy={170} r={10} fill="#58B87A" opacity={0.7} />
      <Circle cx={282} cy={172} r={8} fill="#4CAF6E" opacity={0.6} />

      {/* Path to door */}
      <Path d="M215 185 L205 220 L225 220Z" fill="#C8B896" opacity={0.5} />

      {/* Small flowers */}
      <Circle cx={120} cy={178} r={2.5} fill="#FF6B8A" opacity={0.8} />
      <Circle cx={125} cy={180} r={2} fill="#FFB347" opacity={0.8} />
      <Circle cx={300} cy={177} r={2.5} fill="#FF6B8A" opacity={0.8} />
      <Circle cx={306} cy={179} r={2} fill="#FFB347" opacity={0.8} />
    </Svg>
  );
}
