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
export function FabricationIllustration({ categorySlug = 'main-gates', productSlug = '', dark = true, height = 180 }) {
  const stroke = dark ? '#E6E9EE' : COLORS.obsidian;
  const accent = COLORS.amber;
  const muted = dark ? 'rgba(255,255,255,0.14)' : 'rgba(23,25,28,0.12)';
  const bgColor = dark ? '#25282E' : '#EAE6DD';
  const key = `${String(productSlug || '')} ${String(categorySlug || '')}`.toLowerCase();

  const isCnc = key.includes('cnc') || key.includes('jali') || key.includes('mandala');
  const isFurniture = key.includes('bed') || key.includes('cupboard') || key.includes('table') || key.includes('rack') || key.includes('chair') || key.includes('bench') || key.includes('furniture');
  const isDoorWin = key.includes('door') || key.includes('window') || key.includes('partition') || key.includes('ventilator');
  const isTrussShed = key.includes('shed') || key.includes('truss') || key.includes('purlin');
  const isShutter = key.includes('shutter');
  const isGate = key.includes('gate');
  const isRailing = !isGate && (key.includes('railing') || key.includes('stair') || key.includes('handrail'));
  const isGrill = !isGate && !isRailing && key.includes('grill');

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

        {isCnc ? (
          <>
            <Rect x="44" y="18" width="192" height="112" rx="8" stroke={stroke} strokeWidth="3.2" fill="none" />
            <Circle cx="140" cy="74" r="36" stroke={accent} strokeWidth="2.5" fill="none" />
            <Circle cx="140" cy="74" r="20" stroke={stroke} strokeWidth="2" fill="none" />
            <Path d="M84 36 L196 112 M196 36 L84 112 M140 24 L140 124 M64 74 L216 74" stroke={muted} strokeWidth="1.8" />
          </>
        ) : isFurniture ? (
          <>
            <Line x1="48" y1="30" x2="48" y2="122" stroke={stroke} strokeWidth="3.8" />
            <Line x1="232" y1="54" x2="232" y2="122" stroke={stroke} strokeWidth="3.8" />
            <Rect x="48" y="88" width="184" height="14" rx="4" stroke={stroke} strokeWidth="2.6" fill="none" />
            <Line x1="48" y1="58" x2="232" y2="58" stroke={accent} strokeWidth="2.4" />
            <Line x1="140" y1="88" x2="140" y2="122" stroke={muted} strokeWidth="2.4" />
          </>
        ) : isDoorWin ? (
          <>
            <Rect x="94" y="16" width="92" height="118" rx="6" stroke={stroke} strokeWidth="3.2" fill="none" />
            <Rect x="106" y="28" width="68" height="42" rx="4" stroke={accent} strokeWidth="2" fill="none" />
            <Rect x="106" y="78" width="68" height="44" rx="4" stroke={muted} strokeWidth="2" fill="none" />
            <Line x1="168" y1="68" x2="168" y2="86" stroke={accent} strokeWidth="3" strokeLinecap="round" />
          </>
        ) : isGrill ? (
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
        ) : isRailing ? (
          <>
            <Line x1="35" y1="112" x2="245" y2="34" stroke={stroke} strokeWidth="4.2" strokeLinecap="round" />
            <Line x1="35" y1="124" x2="245" y2="46" stroke={accent} strokeWidth="2.2" />
            {[55, 100, 145, 190, 230].map((x, idx) => (
              <Line key={x} x1={x} y1={108 - idx * 16} x2={x} y2={130 - idx * 8} stroke={stroke} strokeWidth="3" />
            ))}
            <Line x1="35" y1="130" x2="245" y2="130" stroke={muted} strokeWidth="2" />
          </>
        ) : isShutter ? (
          <>
            <Rect x="54" y="18" width="172" height="106" rx="6" stroke={stroke} strokeWidth="3" fill="none" />
            <Rect x="50" y="16" width="180" height="18" rx="6" fill={stroke} />
            {[46, 60, 74, 88, 102].map((y) => (
              <Line key={y} x1="58" y1={y} x2="222" y2={y} stroke={y === 74 ? accent : stroke} strokeWidth="2.2" />
            ))}
          </>
        ) : isTrussShed ? (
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

export function FooterWorkshopIllustration() {
  return (
    <View style={styles.footerArtWrap} pointerEvents="none">
      <Svg width="100%" height="120" viewBox="0 0 960 140" preserveAspectRatio="xMidYMax slice">
        {/* Left ornamental CNC gate & filigree panel */}
        <Rect x="24" y="34" width="132" height="106" rx="6" fill="#F4F4F5" stroke="#0D0E12" strokeWidth="3.5" />
        <Rect x="36" y="46" width="50" height="84" rx="2" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="2.5" />
        <Rect x="94" y="46" width="50" height="84" rx="2" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="2.5" />
        <Circle cx="61" cy="88" r="16" fill="none" stroke="#0D0E12" strokeWidth="2.2" />
        <Circle cx="119" cy="88" r="16" fill="none" stroke="#0D0E12" strokeWidth="2.2" />
        <Line x1="45" y1="62" x2="77" y2="114" stroke="#0D0E12" strokeWidth="1.8" />
        <Line x1="103" y1="114" x2="135" y2="62" stroke="#0D0E12" strokeWidth="1.8" />

        {/* Left craftsman with safety visor & arc sparks */}
        <Circle cx="215" cy="56" r="16" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="3.2" />
        <Rect x="203" y="49" width="24" height="11" rx="3" fill="#0D0E12" />
        <Path d="M190 140 L194 82 C194 74 236 74 236 82 L240 140 Z" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="3.2" />
        <Line x1="215" y1="78" x2="215" y2="128" stroke="#0D0E12" strokeWidth="2.2" />
        <Path d="M250 72 L262 60 M256 80 L272 78 M250 88 L264 98" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />

        {/* Center-left staircase & glass balustrade */}
        <Path d="M280 140 L280 112 L322 112 L322 86 L364 86 L364 60 L414 60 L414 140 Z" fill="#E5E7EB" stroke="#0D0E12" strokeWidth="3" />
        <Line x1="278" y1="90" x2="416" y2="34" stroke="#FFFFFF" strokeWidth="5" strokeLinecap="round" />
        <Line x1="278" y1="90" x2="416" y2="34" stroke="#0D0E12" strokeWidth="2.4" strokeLinecap="round" />
        <Line x1="316" y1="74" x2="316" y2="112" stroke="#0D0E12" strokeWidth="3" />
        <Line x1="364" y1="54" x2="364" y2="86" stroke="#0D0E12" strokeWidth="3" />

        {/* Center workshop lead silhouette (matching video figure focus) */}
        <Circle cx="480" cy="48" r="18" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="3.4" />
        <Path d="M463 40 C467 27 493 27 497 40 C492 35 468 35 463 40 Z" fill="#0D0E12" />
        <Circle cx="474" cy="49" r="2" fill="#0D0E12" />
        <Circle cx="486" cy="49" r="2" fill="#0D0E12" />
        <Path d="M474 56 Q480 61 486 56" fill="none" stroke="#0D0E12" strokeWidth="2.2" strokeLinecap="round" />
        <Path d="M450 140 L455 76 C456 68 504 68 505 76 L510 140 Z" fill="#18191D" stroke="#FFFFFF" strokeWidth="2.5" />
        <Rect x="467" y="92" width="26" height="48" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="2.2" />

        {/* Center-right structural Fink roof truss & workshop bay */}
        <Path d="M540 82 L646 28 L752 82 Z" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="3.4" strokeLinejoin="round" />
        <Line x1="646" y1="28" x2="646" y2="82" stroke="#0D0E12" strokeWidth="2.6" />
        <Line x1="593" y1="55" x2="620" y2="82" stroke="#0D0E12" strokeWidth="2.4" />
        <Line x1="699" y1="55" x2="672" y2="82" stroke="#0D0E12" strokeWidth="2.4" />
        <Rect x="556" y="82" width="12" height="58" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="2.8" />
        <Rect x="724" y="82" width="12" height="58" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="2.8" />

        {/* Right fabricator & architectural frame */}
        <Circle cx="792" cy="58" r="15" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="3" />
        <Path d="M770 140 L774 82 C775 74 809 74 810 82 L814 140 Z" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="3" />
        <Rect x="836" y="38" width="102" height="102" rx="6" fill="#F4F4F5" stroke="#0D0E12" strokeWidth="3.4" />
        <Circle cx="887" cy="89" r="30" fill="#FFFFFF" stroke="#0D0E12" strokeWidth="2.6" />
        <Circle cx="887" cy="89" r="14" fill="none" stroke="#0D0E12" strokeWidth="2" />
        <Line x1="887" y1="49" x2="887" y2="129" stroke="#0D0E12" strokeWidth="2" />
        <Line x1="847" y1="89" x2="927" y2="89" stroke="#0D0E12" strokeWidth="2" />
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
  footerArtWrap: {
    width: '100%',
    overflow: 'hidden',
  },
  scrimWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
