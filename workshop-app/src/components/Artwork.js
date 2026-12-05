import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Line,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { COLORS } from '../theme/theme';

/**
 * Subtle organic contour wave backdrop for dark obsidian headers and featured cards.
 */
export function WaveBackdrop({ opacity = 0.42 }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <Svg width="100%" height="100%" viewBox="0 0 400 220" preserveAspectRatio="none">
        <Path
          d="M-20 40 C 80 10, 160 90, 260 50 C 330 22, 370 60, 420 35"
          stroke={COLORS.obsidianWave}
          strokeWidth="1.3"
          fill="none"
        />
        <Path
          d="M-20 75 C 90 35, 175 125, 280 75 C 345 45, 380 90, 420 65"
          stroke={COLORS.obsidianWave}
          strokeWidth="1.2"
          fill="none"
        />
        <Path
          d="M-20 115 C 100 70, 190 155, 300 105 C 355 80, 390 120, 420 95"
          stroke={COLORS.obsidianWave}
          strokeWidth="1.1"
          fill="none"
        />
        <Path
          d="M-20 155 C 110 110, 200 190, 320 140 C 370 120, 395 150, 420 130"
          stroke={COLORS.bronze}
          strokeOpacity="0.36"
          strokeWidth="1.1"
          fill="none"
        />
        <Path
          d="M-20 190 C 120 150, 220 215, 340 175 C 380 160, 405 185, 420 165"
          stroke={COLORS.obsidianWave}
          strokeWidth="1"
          fill="none"
        />
      </Svg>
    </View>
  );
}

/**
 * Warm ambient bronze/amber radial orb inspired by frosted glass references.
 */
export function AmbientGlowOrb({ size = 260, style }) {
  return (
    <View pointerEvents="none" style={[{ width: size, height: size }, style]}>
      <Svg width={size} height={size} viewBox="0 0 200 200">
        <Defs>
          <RadialGradient id="bronzeOrb" cx="50%" cy="50%" r="50%">
            <Stop offset="0%" stopColor={COLORS.amber} stopOpacity="0.58" />
            <Stop offset="55%" stopColor={COLORS.bronze} stopOpacity="0.20" />
            <Stop offset="100%" stopColor={COLORS.bronze} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="100" cy="100" r="100" fill="url(#bronzeOrb)" />
      </Svg>
    </View>
  );
}

/**
 * Progressive bottom scrim gradient (SVG) for full-bleed editorial cards.
 */
export function ProgressiveScrim({ height = 160, color = '#181A1D' }) {
  return (
    <View pointerEvents="none" style={[styles.scrimWrap, { height }]}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="bottomScrim" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={color} stopOpacity="0" />
            <Stop offset="42%" stopColor={color} stopOpacity="0.58" />
            <Stop offset="78%" stopColor={color} stopOpacity="0.92" />
            <Stop offset="100%" stopColor={color} stopOpacity="1" />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100" height="100" fill="url(#bottomScrim)" />
      </Svg>
    </View>
  );
}

/**
 * Architectural metal fabrication illustration for products & designs.
 */
export function FabricationIllustration({ categorySlug = 'main-gates', dark = true, height = 180 }) {
  const stroke = dark ? '#E6E9EE' : COLORS.obsidian;
  const accent = COLORS.amber;
  const muted = dark ? 'rgba(255,255,255,0.14)' : 'rgba(23,25,28,0.12)';
  const bgColor = dark ? '#25282E' : '#EAE6DD';
  const slug = String(categorySlug || '').toLowerCase();

  return (
    <View style={[styles.artBox, { height, backgroundColor: bgColor }]}>
      <Svg width="100%" height="100%" viewBox="0 0 280 150">
        <Defs>
          <RadialGradient id="artGlow" cx="76%" cy="24%" r="68%">
            <Stop offset="0%" stopColor={accent} stopOpacity="0.34" />
            <Stop offset="100%" stopColor={accent} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect x="0" y="0" width="280" height="150" fill="url(#artGlow)" />

        {slug.includes('grill') ? (
          <>
            <Rect x="48" y="20" width="184" height="96" rx="8" stroke={stroke} strokeWidth="3.2" fill="none" />
            {[78, 108, 138, 168, 198].map((x) => (
              <Line key={x} x1={x} y1="20" x2={x} y2="116" stroke={stroke} strokeWidth="2.2" />
            ))}
            {[50, 86].map((y) => (
              <Line key={y} x1="48" y1={y} x2="232" y2={y} stroke={accent} strokeWidth="2.5" />
            ))}
            <Path d="M78 50 L108 86 L138 50 L168 86 L198 50" stroke={muted} strokeWidth="2" fill="none" />
          </>
        ) : slug.includes('railing') || slug.includes('stair') ? (
          <>
            <Line x1="35" y1="112" x2="245" y2="34" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
            <Line x1="35" y1="124" x2="245" y2="46" stroke={accent} strokeWidth="2.2" />
            {[55, 100, 145, 190, 230].map((x, idx) => (
              <Line key={x} x1={x} y1={108 - idx * 16} x2={x} y2={130 - idx * 8} stroke={stroke} strokeWidth="3" />
            ))}
            <Line x1="35" y1="130" x2="245" y2="130" stroke={muted} strokeWidth="2" />
          </>
        ) : slug.includes('shutter') ? (
          <>
            <Rect x="54" y="18" width="172" height="106" rx="6" stroke={stroke} strokeWidth="3" fill="none" />
            <Rect x="50" y="16" width="180" height="18" rx="6" fill={stroke} />
            {[46, 60, 74, 88, 102].map((y) => (
              <Line key={y} x1="58" y1={y} x2="222" y2={y} stroke={y === 74 ? accent : stroke} strokeWidth="2.2" />
            ))}
          </>
        ) : slug.includes('shed') ? (
          <>
            <Path d="M35 66 L140 22 L245 66" stroke={stroke} strokeWidth="4" fill="none" strokeLinejoin="round" />
            <Line x1="52" y1="60" x2="52" y2="122" stroke={stroke} strokeWidth="3.5" />
            <Line x1="228" y1="60" x2="228" y2="122" stroke={stroke} strokeWidth="3.5" />
            <Line x1="52" y1="66" x2="228" y2="66" stroke={accent} strokeWidth="2.5" />
            <Path d="M75 66 L140 22 L205 66" stroke={muted} strokeWidth="2" fill="none" />
          </>
        ) : (
          <>
            <Rect x="34" y="22" width="212" height="94" rx="6" stroke={stroke} strokeWidth="3.2" fill="none" />
            <Line x1="140" y1="22" x2="140" y2="116" stroke={stroke} strokeWidth="3" />
            {[46, 62, 78, 94, 110].map((y, idx) => (
              <Line
                key={y}
                x1="42"
                y1={y}
                x2="238"
                y2={y}
                stroke={idx === 2 ? accent : stroke}
                strokeWidth={idx === 2 ? '3' : '2'}
                strokeOpacity={idx === 2 ? 1 : 0.72}
              />
            ))}
            <Circle cx="130" cy="68" r="4" fill={accent} />
            <Circle cx="150" cy="68" r="4" fill={accent} />
            <Line x1="24" y1="118" x2="256" y2="118" stroke={muted} strokeWidth="2.5" />
          </>
        )}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  artBox: {
    width: '100%',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrimWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
