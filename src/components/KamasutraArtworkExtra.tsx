import React from 'react';

const A_STROKE = '#FDE68A';
const A_FILL = 'rgba(253, 230, 138, 0.16)';
const T_STROKE = '#FB7185';
const T_FILL = 'rgba(251, 113, 133, 0.18)';
const PROP_STROKE = 'rgba(255, 255, 255, 0.22)';
const PROP_FILL = 'rgba(212, 175, 55, 0.08)';
const ARROW_STROKE = '#D4AF37';

export function renderExtraPoseSvg(poseId: string): React.ReactNode | null {
  switch (poseId) {
    case 'km-lotus-culcat':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe o parte spre dreapta */}
          <circle cx="96" cy="144" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M110 146 L192 152 L276 168 L272 178 L112 174 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) pe o parte față în față lipit piept pe piept */}
          <circle cx="242" cy="116" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M228 122 L152 132 L88 164 L98 174 L178 148 L234 136 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Brațe îmbrățișate */}
          <path d="M134 146 Q170 118 214 128" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M148 102 Q178 90 208 102" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-sirena':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="192" cy="178" rx="18" ry="5" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) întins drept pe o parte cu gleznele lipite */}
          <circle cx="80" cy="150" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M94 152 L292 162 L292 176 L96 172 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în genunchi peste șoldul lui Target */}
          <circle cx="192" cy="64" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M184 80 L170 144 L190 176 L218 176 L208 140 L204 80 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M178 98 L128 144" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M156 110 L174 126" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-valul-tantric':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate cu mâinile pe talia lui Active */}
          <circle cx="82" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M96 158 L220 158 L286 178 L98 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M132 160 Q158 140 176 132" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          {/* Active (Gold) călare vertical cu unduire */}
          <circle cx="184" cy="54" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M176 70 C170 100 172 128 176 154 L204 154 L218 178 L196 178 L192 142 L196 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Unduire în formă de 8 */}
          <path d="M148 112 Q158 96 168 112 T188 112" fill="none" stroke={ARROW_STROKE} strokeWidth="2" strokeDasharray="3 2" />
        </g>
      );

    case 'km-fluturele-asezat':
      return (
        <g>
          {/* Canapea în stânga */}
          <path d="M35 194 L35 76 L62 76 L62 148 L196 148 L196 194" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="2.4" />
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) așezat pe canapea cu genunchii larg deschiși */}
          <circle cx="90" cy="84" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M92 98 L108 144 L172 146 L176 130 L132 128 L112 96 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M148 140 Q186 112 198 146" fill="none" stroke={T_STROKE} strokeWidth="5.2" strokeLinecap="round" />
          {/* Active (Gold) în genunchi în față pe podea/șezut */}
          <circle cx="222" cy="72" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M214 88 L196 140 L216 192 L242 192 L236 140 L232 88 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M210 104 L162 134" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M190 120 L168 130" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-misionarul-strang':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate cu picioarele întinse și lipite strâns */}
          <circle cx="76" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M90 158 L286 164 L286 178 L92 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) deasupra încadrând coapsele din exterior */}
          <circle cx="104" cy="108" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M116 112 L198 134 L276 168 L266 178 L184 150 L108 128 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M112 124 L98 156 L122 160" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M150 94 L182 102" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-lingura-adanca':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe o parte cu piciorul de jos întins și piciorul de sus ridicat peste talia lui Active */}
          <circle cx="116" cy="142" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M130 146 L290 162 L290 176 L132 172 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M196 148 Q168 106 118 126" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) în spate lipit și sprijinit */}
          <circle cx="80" cy="122" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M92 126 L186 138 L244 166 L228 176 L166 154 L88 144 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M126 130 L170 118" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M168 92 L192 98" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-triunghiul':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate cu genunchii îndoiți la 90 grade formând triunghi */}
          <circle cx="72" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M86 158 L194 158 L224 104 L256 178 L88 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) cu trunchiul drept în fața genunchilor */}
          <circle cx="222" cy="60" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M212 76 L186 146 L208 178 L236 178 L228 138 L230 76 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M208 94 L168 142" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M186 118 L164 138" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-cowgirl-sprijinit':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate */}
          <circle cx="80" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M94 158 L220 158 L284 178 L96 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) călare aplecat înainte piept pe piept */}
          <circle cx="114" cy="116" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M128 118 L194 140 L218 178 L198 178 L174 154 L120 134 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M134 128 Q168 114 196 124" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-reverse-lap':
      return (
        <g>
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          <path d="M98 76 L106 142 L180 142 M110 142 L106 194 M172 142 L174 194" fill="none" stroke={PROP_STROKE} strokeWidth="3" />
          {/* Target (Rose) așezat pe scaun */}
          <circle cx="128" cy="56" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M122 72 L116 138 L178 140 L188 192 L170 192 L160 152 L112 148 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în poală cu spatele la Target, sprijinit pe tălpi */}
          <circle cx="192" cy="58" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M184 74 C178 100 172 126 168 138 L204 152 L214 192 L230 192 L218 138 L200 74 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M132 94 L182 110" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M222 92 L222 126" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-x-oral':
      return (
        <g>
          <path d="M25 142 L192 142 L192 196" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) pe marginea patului cu picioarele desfăcute pe umerii lui Active */}
          <circle cx="88" cy="84" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M92 98 L108 138 L184 140 L184 128 L124 126 L108 98 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M180 132 L242 108" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) în genunchi pe podea aplecat înainte */}
          <circle cx="212" cy="112" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M224 118 L244 162 L236 194 L268 194 L262 152 L236 110 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M214 126 L174 134" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M188 94 Q202 86 216 94" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-tronul-zeitei':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="96" cy="176" rx="22" ry="7" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) pe spate */}
          <circle cx="102" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M116 158 L242 158 L296 178 L116 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) călare direct peste fața lui Target */}
          <circle cx="104" cy="56" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M100 72 C94 98 96 126 104 140 L124 140 L138 178 L114 178 L108 144 L116 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M126 158 Q112 132 104 114" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M72 108 L72 136" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-scaunul-regal-spate':
      return (
        <g>
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          <path d="M98 76 L106 142 L180 142 M110 142 L106 194 M172 142 L174 194" fill="none" stroke={PROP_STROKE} strokeWidth="3" />
          {/* Target (Rose) pe scaun */}
          <circle cx="128" cy="56" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M120 72 L114 138 L176 140 L186 192 L168 192 L158 152 L112 148 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) cu spatele la Target și aplecat pe spate pe pieptul lui Target */}
          <circle cx="158" cy="64" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M158 80 L172 136 L208 150 L218 192 L234 192 L218 136 L176 80 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M126 100 L182 122" fill="none" stroke={T_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M214 96 L214 128" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-calareata-in-patru':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate */}
          <circle cx="76" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M90 158 L224 158 L286 178 L92 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în patru labe deasupra lui Target */}
          <circle cx="118" cy="94" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M132 96 L206 106 L220 176 L202 176 L194 122 L128 112 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M126 110 L118 176" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M148 80 L196 86" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-fluture-masa':
      return (
        <g>
          {/* Masă înaltă în stânga */}
          <path d="M25 130 L196 130 L196 196" fill="none" stroke={PROP_STROKE} strokeWidth="3" strokeLinecap="round" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="1.8" opacity="0.5" />
          {/* Target (Rose) pe masă cu genunchii trași spre piept */}
          <circle cx="78" cy="108" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M92 112 L192 114 L194 128 L94 128 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M188 116 L152 68 L178 62" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Active (Gold) în picioare în fața mesei */}
          <circle cx="238" cy="48" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M230 64 L208 122 L222 194 L244 194 L246 124 L248 64 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M224 82 L182 112" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M214 102 L192 112" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-crucea-placere':
      return (
        <g>
          <path d="M25 144 L206 144 L206 196" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) pe marginea patului cu un picior pe podea și unul pe umărul lui Active */}
          <circle cx="82" cy="122" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M96 126 L194 128 L206 142 L96 142 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M196 136 L210 192" fill="none" stroke={T_STROKE} strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          <path d="M196 130 L256 76" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) în picioare oblic */}
          <circle cx="256" cy="54" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M248 70 L228 130 L238 194 L260 194 L262 132 L266 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M244 86 L204 124" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    case 'km-foarfeca-in-picioare':
      return (
        <g>
          <path d="M25 144 L194 144 L194 196" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) pe colțul patului, un picior jos și celălalt pe pieptul lui Active */}
          <circle cx="84" cy="122" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M98 126 L186 126 L194 142 L98 142 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M186 136 L168 192" fill="none" stroke={T_STROKE} strokeWidth="5" strokeLinecap="round" opacity="0.65" />
          <path d="M186 130 L234 96" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) în picioare ținând glezna */}
          <circle cx="246" cy="54" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M238 70 L216 126 L228 194 L250 194 L254 128 L256 70 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M236 86 L220 100" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
        </g>
      );

    case 'km-cascada-pe-genunchi':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate: un picior întins și unul tras la piept */}
          <circle cx="78" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M92 158 L274 168 L274 178 L94 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M184 158 L144 106 L124 124" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Active (Gold) aplecat adânc pe genunchi */}
          <circle cx="176" cy="84" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M188 96 L216 146 L236 178 L214 178 L194 150 L172 102 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M174 96 L124 148" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    case 'km-ancora':
      return (
        <g>
          <path d="M25 142 L192 142 L192 196" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) așezat pe margine sprijinit în palme în spate */}
          <circle cx="102" cy="88" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M110 102 L152 138 L192 138 L192 126 L158 124 L118 96 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M104 106 L80 140" fill="none" stroke={T_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M186 130 L248 110" fill="none" stroke={T_STROKE} strokeWidth="5.2" strokeLinecap="round" />
          {/* Active (Gold) în genunchi trăgând șoldurile spre sine */}
          <circle cx="240" cy="78" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M232 94 L214 142 L228 194 L256 194 L252 142 L248 94 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M230 110 L182 134" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
          <path d="M186 122 L212 122" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-spiral-twist':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="192" cy="178" rx="22" ry="6" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) răsucit oblic pe șolduri */}
          <circle cx="76" cy="152" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M90 156 L174 148 L224 126 L262 170 L176 176 L92 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) oblic în genunchi */}
          <circle cx="238" cy="64" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M230 80 L204 134 L224 178 L254 178 L248 134 L248 80 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M226 96 L176 138" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    case 'km-scoica-inchisa':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate cu genunchii lipiți trași sus la piept */}
          <circle cx="80" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M94 158 L178 158 L152 104 L118 118 L96 176 L186 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în genunchi ținând genunchii strânși */}
          <circle cx="212" cy="62" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M204 78 L184 142 L206 178 L238 178 L228 138 L224 78 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M202 94 L154 114" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
        </g>
      );

    case 'km-doggy-adanc-in-picioare':
      return (
        <g>
          {/* Oglindă / perete în stânga */}
          <rect x="66" y="24" width="12" height="170" rx="4" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="2" />
          <line x1="35" y1="194" x2="330" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) aplecat cu palmele pe oglindă */}
          <circle cx="114" cy="86" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M126 94 L190 112 L198 192 L180 192 L172 122 L120 112 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M118 102 L78 86" fill="none" stroke={T_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          {/* Active (Gold) în picioare în spate */}
          <circle cx="242" cy="54" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M232 70 L204 126 L216 192 L238 192 L242 128 L250 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M228 84 L184 110" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
        </g>
      );

    case 'km-arc-in-picioare':
      return (
        <g>
          {/* Chiuvetă / margine duș în stânga + picături */}
          <path d="M40 194 L40 120 L108 120 L108 134 L54 134 L54 194" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="2.4" />
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) arcuit sprijinit pe chiuvetă */}
          <circle cx="106" cy="96" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M118 102 L182 118 L194 192 L176 192 L168 128 L112 118 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M112 114 L92 120" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          {/* Active (Gold) în picioare în spate */}
          <circle cx="242" cy="56" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M232 72 L202 128 L214 192 L236 192 L240 130 L248 74 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M228 88 L178 118" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
        </g>
      );

    case 'km-doggy-perna':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="96" cy="174" rx="28" ry="9" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) jos pe pernă cu mâinile aduse la spate */}
          <circle cx="80" cy="150" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M94 154 L182 128 L196 180 L178 180 L172 146 L96 168 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M118 148 Q144 120 176 118" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          {/* Active (Gold) în genunchi ținând încheieturile lui Target */}
          <circle cx="238" cy="68" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M230 84 L204 134 L224 180 L254 180 L246 134 L246 84 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M224 98 L176 118" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
        </g>
      );

    case 'km-podul-dublu':
      return (
        <g>
          {/* Canapea lateral */}
          <path d="M40 194 L40 94 L66 94 L66 146 L296 146 L296 194" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="2.4" />
          <line x1="25" y1="194" x2="335" y2="194" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) cu spatele sprijinit de brațul canapelei */}
          <circle cx="86" cy="98" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M94 112 L156 140 L196 144 L196 130 L160 124 L106 102 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în genunchi pe șezutul canapelei */}
          <circle cx="222" cy="54" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M214 70 L188 128 L206 146 L246 146 L234 70 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M208 86 L160 122" fill="none" stroke={A_STROKE} strokeWidth="4" strokeLinecap="round" />
        </g>
      );

    case 'km-plugul':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) cu picioarele trecute mult peste cap */}
          <circle cx="96" cy="158" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M110 162 L180 126 L192 146 L132 178 L110 178 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M174 128 Q126 74 64 118" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) vertical deasupra */}
          <circle cx="236" cy="60" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M226 76 L194 134 L216 180 L252 180 L244 134 L246 78 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M222 92 L176 116" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
        </g>
      );

    case 'km-suspendat-pat':
      return (
        <g>
          <path d="M25 148 L194 148 L194 196" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Target (Rose) cu capul lăsat ușor pe marginea opusă și șoldurile ridicate sus */}
          <circle cx="64" cy="146" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M78 142 L192 114 L198 134 L86 156 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M196 122 L242 96" fill="none" stroke={T_STROKE} strokeWidth="5.2" strokeLinecap="round" />
          {/* Active (Gold) în picioare ridicând șoldurile cu ambele mâini */}
          <circle cx="246" cy="54" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M238 70 L214 128 L226 194 L248 194 L252 130 L256 72 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M234 90 L194 132" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
        </g>
      );

    case 'km-69-in-picioare':
      return (
        <g>
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Active (Gold) ferm în picioare susținând pe Target */}
          <circle cx="196" cy="48" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M188 64 L184 126 L192 194 L214 194 L214 128 L208 64 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Target (Rose) cu capul în jos ținut de șolduri/coapse */}
          <circle cx="164" cy="144" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M168 128 L170 68 L184 68 L182 130 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M174 72 Q196 42 214 70" fill="none" stroke={T_STROKE} strokeWidth="5.2" strokeLinecap="round" />
          <path d="M190 88 L170 110" fill="none" stroke={A_STROKE} strokeWidth="4.4" strokeLinecap="round" />
        </g>
      );

    case 'km-69-scaun':
      return (
        <g>
          <path d="M25 142 L200 142 L200 196" fill="none" stroke={PROP_STROKE} strokeWidth="2.5" />
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Active (Gold) pe spate pe margine */}
          <circle cx="88" cy="120" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M102 124 L196 126 L196 140 L102 140 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Target (Rose) deasupra invers cu mâinile sprijinite spre podea */}
          <circle cx="176" cy="96" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M166 84 L124 84 L106 106 L124 114 L164 102 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M120 96 L110 138" fill="none" stroke={T_STROKE} strokeWidth="4.4" strokeLinecap="round" />
        </g>
      );

    case 'km-puntea-in-picioare':
      return (
        <g>
          <line x1="25" y1="196" x2="335" y2="196" stroke={PROP_STROKE} strokeWidth="2" />
          {/* Active (Gold) în picioare susținând pe Target */}
          <circle cx="198" cy="50" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M190 66 L180 128 L188 194 L212 194 L214 128 L208 66 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Target (Rose) complet ridicat în aer, picioare după talie, brațe după gât */}
          <circle cx="146" cy="48" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M142 64 L144 122 L176 122 L166 64 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M170 116 Q204 118 220 106" fill="none" stroke={T_STROKE} strokeWidth="5.2" strokeLinecap="round" />
          <path d="M158 68 Q182 54 196 66" fill="none" stroke={T_STROKE} strokeWidth="4" strokeLinecap="round" />
          <path d="M188 86 L154 126" fill="none" stroke={A_STROKE} strokeWidth="4.5" strokeLinecap="round" />
        </g>
      );

    case 'km-doggy-anal-blând':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="148" cy="172" rx="34" ry="12" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) relaxat cu abdomenul peste două perne */}
          <circle cx="84" cy="150" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M98 154 L178 136 L204 178 L184 178 L170 156 L98 168 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Active (Gold) în spate în ritm lent */}
          <circle cx="238" cy="68" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M230 84 L204 134 L224 180 L254 180 L246 134 L246 84 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M222 98 L174 132" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M196 106 L176 122" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    case 'km-vulture-invers':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          {/* Target (Rose) pe spate cu picioarele ridicate larg în V */}
          <circle cx="76" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M90 158 L194 158 L198 176 L92 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M190 158 L166 76" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          <path d="M192 162 L248 92" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" opacity="0.65" />
          {/* Active (Gold) aplecat peste Target pe palme lângă umeri */}
          <circle cx="116" cy="112" r="13" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M128 116 L204 134 L276 172 L266 180 L192 150 L122 132 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M122 126 L108 176" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
        </g>
      );

    case 'km-extaz-total':
      return (
        <g>
          <line x1="25" y1="184" x2="335" y2="184" stroke={PROP_STROKE} strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="164" cy="176" rx="26" ry="7" fill={PROP_FILL} stroke={PROP_STROKE} strokeWidth="1.5" />
          {/* Target (Rose) pe spate cu tălpile sprijinite pe pieptul lui Active */}
          <circle cx="76" cy="154" r="13" fill={T_FILL} stroke={T_STROKE} strokeWidth="2.4" />
          <path
            d="M90 158 L184 148 L192 176 L92 176 Z"
            fill={T_FILL}
            stroke={T_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M184 152 L212 96" fill="none" stroke={T_STROKE} strokeWidth="5.5" strokeLinecap="round" />
          {/* Active (Gold) în genunchi pătrunzând adânc și stimulând manual simultan */}
          <circle cx="236" cy="64" r="14" fill={A_FILL} stroke={A_STROKE} strokeWidth="2.4" />
          <path
            d="M226 80 L196 138 L216 178 L248 178 L242 134 L244 80 Z"
            fill={A_FILL}
            stroke={A_STROKE}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <path d="M220 96 L176 144" fill="none" stroke={A_STROKE} strokeWidth="4.2" strokeLinecap="round" />
          <path d="M174 114 Q192 106 208 116" fill="none" stroke={ARROW_STROKE} strokeWidth="1.8" strokeDasharray="3 3" />
        </g>
      );

    default:
      return null;
  }
}
