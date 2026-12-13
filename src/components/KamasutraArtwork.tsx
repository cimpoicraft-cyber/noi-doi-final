import React from 'react';
import {renderExtraPoseSvg} from './KamasutraArtworkExtra';

interface Props {
  poseId: string;
  activeName: string;
  targetName: string;
}

const A_STROKE = '#FDE68A';
const A_FILL = 'rgba(253, 230, 138, 0.16)';
const T_STROKE = '#FB7185';
const T_FILL = 'rgba(251, 113, 133, 0.18)';
const PROP_STROKE = 'rgba(255, 255, 255, 0.22)';
const PROP_FILL = 'rgba(212, 175, 55, 0.08)';
const ARROW_STROKE = '#D4AF37';

function renderPoseSvg(poseId: string): React.ReactNode {
  const extra = renderExtraPoseSvg(poseId);
  if (extra) return extra;

  switch (poseId) {
    case 'km-lotus':
      return (
        <g>
          {/* Pat și pernă spate */}
          <line x1="35" y1="186" x2="325" y2="186" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M52 186 L52 95 Q52 84 64 84 L72 84 L72 186" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.8" />
          {/* Target (Rose) așezat turcește spre dreapta */}
          <circle cx="118" cy="76" r="14" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M112 91 C100 112 100 142 112 168 L178 178 C192 178 192 162 174 156 L138 148 L138 106 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M126 112 Q164 118 192 104" fill="none" stroke={T_STROKE} strokeWidth="4.5" strokeLinecap="round" opacity="0.85" />
          {/* Active (Gold) în poală, față în față */}
          <circle cx="204" cy="74" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M206 89 C220 112 216 142 198 164 L164 162 C154 158 156 144 170 138 L184 128 L186 102 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Picior încolăcit în jurul taliei */}
          <path d="M174 152 Q132 162 108 148" fill="none" stroke={A_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Braț în jurul gâtului */}
          <path d="M192 102 Q154 88 128 88" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          {/* Săgeată legănare pelviană */}
          <path d="M148 194 Q170 206 192 194" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M188 190 L194 194 L189 199" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M152 190 L146 194 L151 199" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-lingura':
      return (
        <g>
          {/* Saltea + perne */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="78" cy="175" rx="28" ry="8" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          <ellipse cx="164" cy="179" rx="18" ry="5" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) în față pe o parte */}
          <circle cx="118" cy="140" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M132 142 C158 140 190 144 212 152 C226 156 244 136 266 142 C278 146 274 160 258 160 L214 168 C186 172 154 170 132 162 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M266 146 L296 172" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) strâns în spate */}
          <circle cx="80" cy="126" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M93 128 C126 122 168 124 196 136 C214 144 242 126 268 134 C282 138 278 152 260 152 L202 158 C166 160 124 156 93 148 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M136 132 Q166 142 184 156" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M270 140 L306 168" fill="none" stroke={A_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Ritm intim */}
          <path d="M180 105 Q204 97 228 105" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M223 101 L230 105 L223 109" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-arc':
      return (
        <g>
          {/* Pat și pernă sub piept */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="105" cy="174" rx="34" ry="10" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) arcuit cu pieptul jos și fesele ridicate */}
          <circle cx="72" cy="150" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M86 154 C118 164 152 130 184 124 C202 122 208 140 198 156 L194 180 L176 180 L176 152 C148 156 116 174 86 168 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M98 166 L76 180 L114 180" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Active (Gold) în genunchi în spate */}
          <circle cx="242" cy="68" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M236 84 C224 108 214 126 202 138 L224 180 L256 180 L248 142 C254 122 256 102 250 86 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M230 100 Q206 112 188 122" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
          {/* Unghi */}
          <path d="M214 114 L196 126" fill="none" stroke={ARROW_STROKE} strokeWidth="2" strokeDasharray="3 3" />
          <path d="M196 119 L194 127 L203 127" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-amazoana-inversa':
      return (
        <g>
          {/* Pat */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="78" cy="174" rx="28" ry="8" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) întins pe spate */}
          <circle cx="82" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M96 158 L224 158 L286 178 L100 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M132 162 Q156 146 172 136" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          {/* Active (Gold) deasupra cu fața spre picioarele lui Target (dreapta) */}
          <circle cx="192" cy="64" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M186 80 C178 104 176 130 184 154 L208 154 L222 178 L236 178 L212 132 C206 114 204 94 198 80 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Mâini sprijinite pe coapse */}
          <path d="M196 96 L236 148" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          {/* Mișcare verticală */}
          <path d="M150 92 L150 128" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M146 98 L150 90 L154 98" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M146 122 L150 130 L154 122" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-fluture':
      return (
        <g>
          {/* Pat înalt / masă până la mijloc */}
          <path d="M25 148 L206 148 L206 196" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="1.8" opacity="0.5" />
          <ellipse cx="182" cy="141" rx="20" ry="6" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) pe spate la marginea patului cu picioarele sus */}
          <circle cx="78" cy="126" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M92 130 L196 132 C206 132 208 144 196 146 L94 146 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Picioarele lui Target pe umerii lui Active */}
          <path d="M198 134 L256 76 L278 88" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Active (Gold) în picioare la marginea patului */}
          <circle cx="256" cy="56" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M248 72 L222 136 L234 194 L256 194 L258 138 L266 74 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M246 88 L208 128" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          {/* Săgeată profunzime */}
          <path d="M228 118 L204 128" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M210 120 L203 128 L213 130" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-tron':
      return (
        <g>
          {/* Podea și scaun/tron */}
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          <path d="M98 76 L106 142 L176 142 M110 142 L106 194 M170 142 L172 194" fill="none" stroke={PROP_STROKE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {/* Target (Rose) așezat pe scaun */}
          <circle cx="132" cy="58" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M124 74 L118 138 L174 140 L184 192 L168 192 L158 152 L114 148 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în poală față în față cu tălpile pe podea */}
          <circle cx="204" cy="60" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M206 76 C214 102 206 124 186 138 L156 138 L194 154 L204 192 L220 192 L212 140 C216 116 218 94 214 76 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M196 88 Q166 78 144 84" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M134 94 L176 116" fill="none" stroke={T_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          {/* Rotație */}
          <path d="M236 100 Q246 120 236 140" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M231 106 L236 98 L241 106" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-foarfeca':
      return (
        <g>
          {/* Pat */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="78" cy="174" rx="26" ry="7" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) pe spate cu un picior întins și unul ridicat în X */}
          <circle cx="82" cy="152" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M96 156 L186 156 L278 176 L96 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M180 156 L224 94 L256 118" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Active (Gold) perpendicular peste piciorul de jos */}
          <circle cx="216" cy="56" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M210 72 C196 98 186 124 184 150 L214 152 L248 178 L266 178 L228 134 C228 110 226 90 222 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M202 88 L156 132" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M174 128 Q190 120 206 128" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-cascada':
      return (
        <g>
          {/* Pat + pernă sub abdomen */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="182" cy="178" rx="30" ry="6" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) întins pe burtă, picioare lipite */}
          <circle cx="88" cy="158" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M102 162 C136 164 166 154 198 156 L296 174 L296 180 L102 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) întins deasupra pe antebrațe */}
          <circle cx="110" cy="112" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M124 116 L212 134 L298 166 L290 174 L204 152 L120 132 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M126 126 L112 152 L134 158" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M148 98 Q174 92 200 100" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M195 95 L202 100 L194 103" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-x-seductie':
      return (
        <g>
          {/* Pat */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate, ambele picioare lipite sus pe umărul stâng al lui Active */}
          <circle cx="76" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M90 158 L190 158 L192 176 L92 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M188 158 L244 74 L268 82" fill="none" stroke={T_STROKE} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M186 164 L240 84 L262 90" fill="none" stroke={T_STROKE} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
          {/* Active (Gold) înclinat oblic */}
          <circle cx="242" cy="56" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M234 72 C214 96 200 124 196 154 L224 156 L264 178 L280 178 L242 134 C244 112 246 92 248 74 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M224 88 L178 134" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M158 118 L184 142" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M176 142 L185 143 L182 134" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-varful-muntelui':
      return (
        <g>
          {/* Perete + podea */}
          <line x1="92" y1="24" x2="92" y2="194" stroke={PROP_STROKE} strokeWidth="3" strokeLinecap="round" />
          <line x1="40" y1="194" x2="320" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) sprijinit cu spatele de perete, ridicat ușor */}
          <circle cx="114" cy="48" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M104 64 L104 128 L130 128 L128 64 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Un picior sus în jurul taliei lui Active */}
          <path d="M126 120 Q174 112 206 124" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          <path d="M112 128 L108 188" fill="none" stroke={T_STROKE} strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          {/* Active (Gold) în picioare susținând fesele lui Target */}
          <circle cx="188" cy="54" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M178 70 L166 130 L176 192 L198 192 L202 132 L198 70 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Braț care susține pe Target */}
          <path d="M174 88 L124 132" fill="none" stroke={A_STROKE} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M124 78 Q150 68 174 78" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M150 156 L150 134" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M146 140 L150 132 L154 140" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-puntea':
      return (
        <g>
          {/* Pat */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) în pod/punte cu șoldurile sus */}
          <circle cx="68" cy="162" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M82 164 C112 136 146 116 178 122 L196 180 L178 180 L168 142 C140 140 112 162 84 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în genunchi susținând șoldurile */}
          <circle cx="238" cy="68" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M230 84 L208 134 L228 180 L256 180 L248 134 L248 84 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M224 98 L178 126" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M158 98 L158 116" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M154 104 L158 96 L162 104" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-69-regal':
      return (
        <g>
          {/* Saltea */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe partea de jos, cap spre stânga */}
          <circle cx="84" cy="158" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M98 160 L216 154 L278 168 L272 178 L100 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) aliniat paralel pe spate/parte, cap spre dreapta */}
          <circle cx="268" cy="116" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M254 114 L144 108 L86 122 L92 134 L254 132 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Săgeți cerc reciproc */}
          <path d="M108 100 Q176 78 246 100" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M240 96 L248 100 L240 104" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M114 96 L106 100 L114 104" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-calareata-inclinata':
      return (
        <g>
          {/* Pat */}
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate cu genunchii îndoiți */}
          <circle cx="76" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M90 158 L206 158 L242 126 L276 178 L92 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) deasupra, aplecat mult pe spate cu mâinile pe glezne */}
          <circle cx="216" cy="78" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M204 90 C184 108 172 130 174 154 L204 154 L196 178 L212 178 L206 138 C208 122 212 106 216 92 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Braț întins spre spate pe picioarele lui Target */}
          <path d="M206 98 L262 152" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M150 96 Q172 86 194 94" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M188 89 L196 94 L188 97" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-misionarul-inaltat':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="164" cy="177" rx="28" ry="7" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) pe spate, pelvis ridicat ușor pe pernă */}
          <circle cx="80" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M94 158 L168 148 L224 162 L274 178 L96 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M120 158 Q144 134 168 124" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          {/* Active (Gold) aliniat puțin mai sus pe bazin */}
          <circle cx="114" cy="108" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M126 112 L192 136 L278 166 L268 176 L176 150 L118 128 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M122 122 L110 154 L132 158" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          {/* Alunecare CAT înainte-înapoi */}
          <path d="M148 92 L182 98" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M176 92 L184 98 L175 102" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M154 88 L146 92 L152 98" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-leaganul':
      return (
        <g>
          {/* Marginea patului */}
          <path d="M25 148 L280 148 L280 198" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="198" x2="335" y2="198" stroke={PROP_STROKE} strokeWidth="1.8" opacity="0.5" />
          {/* Active (Gold) așezat pe pat aplecat înainte */}
          <circle cx="222" cy="70" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M214 86 L204 146 L160 150 L170 194 L188 194 L184 156 L226 146 C230 122 228 102 226 86 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Target (Rose) așezat față în față pe spate-șezut cu picioarele peste coapse */}
          <circle cx="106" cy="96" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M114 110 L146 148 L194 146 L232 190 L216 192 L176 156 L130 156 L104 120 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M212 96 L154 128" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M148 92 Q168 84 188 92" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-sarpele':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate cu picioarele încolăcite peste șoldurile lui Active */}
          <circle cx="82" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M96 158 L206 158 L206 176 L98 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M196 158 Q216 114 176 116" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) complet lipit deasupra pe coate */}
          <circle cx="116" cy="116" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M128 122 L204 138 L286 172 L276 180 L194 152 L120 138 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M122 128 L104 152 L126 156" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M142 96 Q172 88 202 98" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-calareata-clasica':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="78" cy="174" rx="28" ry="8" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) întins pe spate */}
          <circle cx="80" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M94 158 L216 158 L286 178 L98 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) călare față în față, aplecat ușor spre piept */}
          <circle cx="158" cy="64" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M164 80 C178 102 184 128 182 154 L208 156 L224 178 L202 178 L168 152 C156 130 150 104 152 80 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M154 96 L112 152" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M138 160 L176 134" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M196 106 Q206 122 196 138" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-clepsidra':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) întins spre stânga-sus */}
          <circle cx="88" cy="134" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M100 138 L178 156 L264 134 L268 148 L176 172 L96 152 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în unghi opus de 45° cu picioarele împletite */}
          <circle cx="268" cy="108" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M254 114 L184 146 L104 176 L98 164 L178 134 L250 100 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M148 100 Q178 90 208 100" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-regina':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate cu genunchii ridicați */}
          <circle cx="78" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M92 158 L208 158 L236 124 L274 178 L94 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) călare cu spatele la el, aplecat mult înainte spre picioarele lui Target */}
          <circle cx="242" cy="104" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M232 114 C214 122 192 134 182 152 L206 154 L224 178 L206 178 L184 146 L228 102 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M240 116 L264 156" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M168 108 L194 122" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-tronul-lateral':
      return (
        <g>
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Scaun solid */}
          <path d="M98 76 L106 142 L180 142 M110 142 L106 194 M172 142 L174 194" fill="none" stroke={PROP_STROKE} strokeWidth="3" strokeLinecap="round" />
          {/* Target (Rose) așezat pe scaun */}
          <circle cx="132" cy="58" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M124 74 L118 138 L178 140 L190 192 L172 192 L162 152 L114 148 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) așezat perpendicular lateral pe coapsele lui Target */}
          <circle cx="184" cy="64" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M180 80 L174 134 L148 138 L156 152 L212 156 L220 192 L236 192 L222 142 L194 134 L194 80 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M178 88 Q154 74 138 78" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M208 98 L208 126" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-fuziunea-t':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate formând bara de jos a lui T */}
          <circle cx="72" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M86 158 L194 158 L206 176 L88 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Picioare peste șoldul lui Active */}
          <path d="M186 158 Q214 118 242 136" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) perpendicular pe o parte formând tulpina lui T */}
          <circle cx="268" cy="128" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M254 134 L194 148 L194 176 L264 166 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M204 114 L184 114" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-vulture':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="164" cy="178" rx="22" ry="6" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) pe spate cu picioarele desfăcute larg */}
          <circle cx="74" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M88 158 L184 152 L192 176 L90 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M180 156 L222 104 L256 122" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M182 166 L248 178" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" opacity="0.6" />
          {/* Active (Gold) vertical între picioare */}
          <circle cx="218" cy="64" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M210 80 L192 146 L216 178 L244 178 L234 138 L228 80 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M206 94 L164 134" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M198 116 L176 136" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-piramida':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) în stânga sprijinit pe palme în spate */}
          <circle cx="92" cy="96" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M100 110 L166 158 L166 176 L124 176 L88 122 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M90 124 L68 180" fill="none" stroke={T_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M164 162 L230 144" fill="none" stroke={T_STROKE} strokeWidth="5" strokeLinecap="round" opacity="0.7" />
          {/* Active (Gold) în dreapta sprijinit pe palme în spate (simetric în V / piramidă) */}
          <circle cx="268" cy="96" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M260 110 L194 158 L194 176 L236 176 L272 122 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M270 124 L292 180" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M196 162 L130 144" fill="none" stroke={A_STROKE} strokeWidth="5" strokeLinecap="round" opacity="0.7" />
          <path d="M158 118 L202 118" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-69-pod':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="78" cy="176" rx="22" ry="6" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) pe spate */}
          <circle cx="84" cy="156" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M98 158 L226 158 L272 178 L98 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în genunchi deasupra în sens invers (cap spre zona intimă a lui Target, bazin spre gura lui Target) */}
          <circle cx="196" cy="112" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M188 126 C174 114 142 106 116 116 L96 136 L112 146 L142 128 L178 138 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M126 122 L114 176" fill="none" stroke={A_STROKE} strokeWidth="5" strokeLinecap="round" />
          <path d="M140 84 Q166 74 192 86" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-broscuta':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) în genunchi deschis cu mâinile în față */}
          <circle cx="96" cy="122" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M108 128 L178 142 L192 178 L142 178 L112 144 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M108 140 L94 180" fill="none" stroke={T_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          {/* Active (Gold) vertical deasupra pe genunchi */}
          <circle cx="212" cy="56" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M204 72 L182 138 L198 180 L232 180 L226 134 L222 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M202 88 L156 126" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M188 106 L188 134" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-doggy-canapea':
      return (
        <g>
          {/* Canapea și podea */}
          <path d="M40 194 L40 122 Q40 106 58 106 L152 106 Q168 106 168 124 L168 194" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="2.5" />
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) aplecat peste brațul canapelei */}
          <circle cx="78" cy="96" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M92 98 L168 96 L192 112 L198 192 L180 192 L172 116 L94 114 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în picioare în spate */}
          <circle cx="242" cy="54" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M232 70 L204 126 L216 192 L238 192 L242 128 L250 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M228 84 L182 106" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M214 114 L194 114" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-presa-amazon':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Active (Gold) pe spate cu genunchii aduși sus la piept */}
          <circle cx="80" cy="154" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M94 158 L194 158 L192 178 L94 178 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M188 158 L156 104 L126 118" fill="none" stroke={A_STROKE} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Target (Rose) ghemuit deasupra între picioarele lui Active conducând ritmul */}
          <circle cx="236" cy="70" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M226 86 L194 134 L214 156 L248 178 L264 178 L236 130 L242 86 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M220 96 L180 124" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M210 100 L190 126" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-lumanarea':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="144" cy="176" rx="28" ry="8" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) pe umeri cu șoldurile și picioarele aproape vertical */}
          <circle cx="76" cy="158" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M90 164 L162 128 L178 144 L118 178 L90 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M170 132 L182 42" fill="none" stroke={T_STROKE} strokeWidth="6" strokeLinecap="round" />
          {/* Active (Gold) în genunchi intrând aproape vertical */}
          <circle cx="242" cy="64" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M232 80 L196 132 L218 180 L252 180 L246 134 L250 82 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M224 92 L180 68" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M196 106 L176 128" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-balerina':
      return (
        <g>
          <line x1="88" y1="24" x2="88" y2="194" stroke={PROP_STROKE} strokeWidth="3" strokeLinecap="round" />
          <line x1="35" y1="194" x2="325" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) în picioare lângă perete, un picior sus pe umărul lui Active */}
          <circle cx="122" cy="48" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M114 64 L114 128 L124 192 L138 192 L136 128 L134 64 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M132 120 L192 78 L216 86" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M116 82 L90 92" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          {/* Active (Gold) în picioare față în față */}
          <circle cx="204" cy="52" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M194 68 L178 130 L188 192 L212 192 L216 130 L212 68 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M192 86 L142 118" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M150 144 L168 134" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-podul-invers':
      return (
        <g>
          {/* Canapea și podea */}
          <path d="M136 194 L136 116 L296 116 L296 194" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="2.5" />
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          <ellipse cx="64" cy="186" rx="22" ry="7" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) cu umerii jos pe pernă și șoldurile sus pe marginea canapelei */}
          <circle cx="64" cy="172" r="12" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M76 168 L138 110 L176 112 L198 114 L152 130 L84 184 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în genunchi pe canapea intrând de sus */}
          <circle cx="222" cy="48" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M212 64 L182 110 L204 116 L246 116 L234 64 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M206 76 L156 106" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M168 88 L156 108" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-cascada-inversa':
      return (
        <g>
          {/* Pat pe partea dreaptă și podea */}
          <path d="M168 196 L168 134 L335 134" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) cu mâinile pe podea în stânga și picioarele/șoldurile pe pat */}
          <circle cx="96" cy="146" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M108 142 L152 122 L212 124 L212 134 L162 134 L112 156 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M104 152 L92 194" fill="none" stroke={T_STROKE} strokeWidth="4.4" strokeLinecap="round" />
          {/* Active (Gold) în genunchi pe pat în spate */}
          <circle cx="256" cy="56" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M248 72 L216 116 L236 134 L268 134 L264 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M242 86 L196 116" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M226 106 L202 116" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M208 109 L200 117 L210 118" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'km-roaba-catifea':
    default:
      return (
        <g>
          {/* Pat jos în stânga + pernă pe podea */}
          <path d="M25 138 L178 138 L178 196" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          <ellipse cx="92" cy="188" rx="22" ry="6" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) sprijinit pe palme pe pernă cu abdomenul peste marginea patului */}
          <circle cx="72" cy="134" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M86 138 L174 126 L216 124 L216 140 L172 142 L94 152 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M96 146 L90 184" fill="none" stroke={T_STROKE} strokeWidth="4.4" strokeLinecap="round" />
          {/* Picioare susținute în spate */}
          <path d="M214 132 L264 124" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) în picioare în spate ținând coapsele */}
          <circle cx="258" cy="60" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M250 76 L236 130 L246 194 L268 194 L272 132 L268 76 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M246 92 L212 128" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M236 112 L212 122" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
          <path d="M218 115 L210 123 L220 124" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
  }
}

export const KamasutraArtwork: React.FC<Props> = ({
  poseId,
  activeName,
  targetName,
}) => {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#D4AF37]/25 bg-gradient-to-b from-[#1A0810] via-[#11060B] to-[#0A0407]">
      {/* Subtle radial glow behind figures */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(225,29,72,0.18),transparent_68%)]"
      />

      {/* Legend */}
      <div className="relative z-10 flex items-center justify-between px-4 pt-3 text-[11px]">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-[#FDE68A] font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FDE68A] shadow-[0_0_8px_rgba(253,230,138,0.7)]" />
            {activeName}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[#FB7185] font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FB7185] shadow-[0_0_8px_rgba(251,113,133,0.7)]" />
            {targetName}
          </span>
        </div>
        <span className="text-rose-200/50 tracking-wide">Schemă poziție</span>
      </div>

      {/* SVG Pose Stage */}
      <div className="relative z-10 px-2 pb-2">
        <svg
          viewBox="0 0 360 220"
          className="w-full h-auto max-h-[250px] drop-shadow-[0_4px_18px_rgba(0,0,0,0.65)]"
          role="img"
          aria-label={`Ilustrație poziție Kamasutra pentru ${activeName} și ${targetName}`}
        >
          {renderPoseSvg(poseId)}
        </svg>
      </div>
    </div>
  );
};

export const PoseThumbSvg: React.FC<{poseId: string}> = ({poseId}) => (
  <svg
    viewBox="0 0 360 220"
    className="w-full h-full"
    aria-hidden="true"
  >
    {renderPoseSvg(poseId)}
  </svg>
);
