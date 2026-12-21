import type { CSSProperties } from 'react'
import type { Medicine } from './types'

// Original cabinet drawings from the PillKnows prototype. All paths are fixed artwork.
const shapes = [
  `<rect x="21" y="25" width="38" height="10" fill="#cbe7db"/>
<path d="M20 31Q9 34 9 46L10 81Q10 91 22 92L59 91Q70 91 70 80V45Q70 35 59 31Z" fill="#fff"/>
<path d="M58 34Q67 36 67 45V81Q67 88 57 88H26Q59 84 58 75Z" fill="#cbe7db" stroke="none"/>
<path d="M10 50Q36 45 69 50V75Q38 80 10 75Z" fill="var(--tint)"/>
<path d="M33 55V69M26 62H40" stroke="white" stroke-width="6"/>
<rect x="14" y="11" width="52" height="17" rx="5" fill="#86c5a7"/>
<path d="M20 16v7m7-7v7m7-7v7m7-7v7m7-7v7m7-7v7m6-7v7" stroke-width="2"/>
<path d="M16 44q1-6 7-6" stroke="#cbe7db" stroke-width="3"/>`,
  `<path d="M31 24V13C30 -2 49 -2 49 13V24" fill="#83b4ff"/>
<rect x="28" y="32" width="24" height="15" fill="white"/>
<path d="M30 40Q16 42 16 54V82Q16 92 27 92H54Q66 92 65 81L64 54Q63 43 51 40Z" fill="#86c5a7"/>
<path d="M53 43Q62 47 61 55V82Q61 89 48 88L52 73Z" stroke="none" fill="#61ac94"/>
<path d="M16 55Q40 59 64 55L65 79Q41 83 16 79Z" fill="white"/>
<path d="M39 60Q25 75 39 76Q53 75 39 60" fill="var(--tint)" stroke="none"/>
<rect x="21" y="21" width="38" height="15" rx="4" fill="white"/>
<path d="M28 25v6m6-6v6m6-6v6m6-6v6m6-6v6" stroke="#86c5a7" stroke-width="2"/>`,
  `<g transform="rotate(9 40 50)"><rect x="12" y="8" width="56" height="83" rx="8" fill="#cbe7db"/>
<path d="M40 15V85M18 36H62M18 62H62" stroke="#fff" stroke-width="1.6" stroke-dasharray="2 4"/>
${[24, 49, 75].map((y) => [27, 53].map((x) => `<g transform="translate(${x} ${y}) rotate(34)"><rect x="-7" y="-11" width="14" height="23" rx="7" fill="white" stroke-width="2"/><path d="M-6 0H6V5A6 6 0 0 1-6 5Z" stroke="none" fill="var(--tint)"/></g>`).join('')).join('')}</g>`,
  `<g transform="rotate(-7 40 52)"><rect x="27" y="75" width="26" height="17" rx="3" fill="var(--tint)"/>
<path d="M12 11H68L59 69Q58 78 48 78H32Q21 78 21 69Z" fill="#fff"/>
<path d="M53 14H66L57 66Q57 76 46 75Z" fill="#cbe7db" stroke="none"/>
<path d="M16 39Q33 46 45 36Q52 31 65 31L62 55Q53 54 43 60Q31 66 19 60Z" fill="#86c5a7"/>
<rect x="10" y="6" width="60" height="10" rx="3" fill="#cbe7db"/>
<path d="M28 25h21" stroke="var(--tint)" stroke-width="4"/></g>`,
  `<path d="M26 15V27Q26 32 17 36Q10 39 10 50V83Q10 92 21 92H59Q70 92 70 81V46Q70 39 60 34Q54 31 54 26V15Z" fill="var(--tint)"/>
<rect x="20" y="4" width="40" height="16" rx="4" fill="#fff"/>
<path d="M27 9v6m6-6v6m6-6v6m6-6v6m6-6v6" stroke="#86c5a7" stroke-width="2"/>
<path d="M10 47Q40 52 70 47V78Q40 85 10 78Z" fill="#fff"/>
<path d="M22 59h25m-25 9h15" stroke="var(--tint)" stroke-width="4"/>
<path d="M19 43l8-6m8-10h8" stroke="#cbe7db" stroke-width="4"/>`,
  `<path d="M9 21L27 10H72V80L55 91H9Z" fill="white"/><path d="M55 21L72 10V80L55 91Z" fill="#86c5a7"/><path d="M9 21H55V91" fill="none"/><path d="M10 57Q21 49 33 60Q43 68 54 55V89H11Z" fill="var(--tint)" stroke="none"/><path d="M23 34h18m-18 9h10" stroke="var(--tint)" stroke-width="4"/>`,
]
export function Package({ medicine, kind }: { medicine?: Medicine; kind?: number }) {
  const form = medicine?.dosage_form?.toLowerCase() || ''
  const t =
    kind ??
    (/drop/.test(form)
      ? 1
      : /capsule/.test(form)
        ? 2
        : /cream|ointment|gel/.test(form)
          ? 3
          : /syrup|liquid|solution/.test(form)
            ? 4
            : /tablet/.test(form)
              ? medicine?.product_name === 'Tempra Forte'
                ? 2
                : 5
              : 0)
  const colors = ['#32846b', '#d57d48', '#8264b1', '#4873b9', '#197c86']
  const hash = Array.from(medicine?.product_name || '').reduce((n, c) => n + c.charCodeAt(0), 0)
  return (
    <svg
      className="package"
      aria-hidden
      viewBox="0 0 80 100"
      style={{ '--tint': colors[hash % colors.length] } as CSSProperties}
    >
      <ellipse cx="40" cy="92" rx="35" ry="5" fill="#203d301a" />
      <g
        stroke="#234e42"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: shapes[t] }}
      />
    </svg>
  )
}

export function HeroArt() {
  return (
    <svg onPointerMove={e=>{
      if(e.pointerType !== 'mouse' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const el=e.currentTarget, rect=el.getBoundingClientRect()
      el.style.setProperty('--dx', ((e.clientX-rect.left)/rect.width-.5)*14+'px')
      el.style.setProperty('--dy', ((e.clientY-rect.top)/rect.height-.5)*10+'px')
    }} onPointerLeave={e=>{e.currentTarget.style.removeProperty('--dx');e.currentTarget.style.removeProperty('--dy')}} className="heroArt" aria-hidden viewBox="0 0 400 268" fill="none">
      <path
        d="M51 208C13 171 41 125 77 105C118 83 123 17 207 27C258 32 264 73 311 86C387 108 403 193 333 222C266 248 76 236 51 208"
        fill="#e1efdf"
      />
      <path
        d="M54 150q-27 -9 -35 11t27 28M355 108q30 -31 33 6"
        stroke="#f1b75e"
        strokeWidth="2"
        strokeDasharray="4 7"
        strokeLinecap="round"
      />
      <g className="corners" stroke="#358362" strokeWidth="6" strokeLinecap="round">
        <path d="M58 91V68Q58 49 77 49H99M301 49H324Q342 49 342 68V91M342 183V205Q342 224 323 224H301M99 224H77Q58 224 58 205V183" />
      </g>
      <ellipse cx="200" cy="221" rx="117" ry="12" fill="#284e351a" />
      <g className="pack"><g transform="rotate(14 267 142)" stroke="#244a40" strokeWidth="3" strokeLinejoin="round">
        <rect x="220" y="68" width="92" height="137" rx="13" fill="#9dbab5" />
        <rect x="218" y="64" width="92" height="137" rx="13" fill="#f4fffb" />
        <path
          d="M264 70V194M222 111H306M222 155H306"
          stroke="#a4c4b9"
          strokeWidth="2"
          strokeDasharray="4 5"
        />
        {[88, 133, 177].map((y) =>
          [243, 286].map((x) => (
            <g key={x + '-' + y} transform={'translate(' + x + ' ' + y + ') rotate(21)'}>
              <rect x="-12" y="-16" width="25" height="36" rx="12" fill="#bdd7cf" stroke="none" />
              <rect x="-11" y="-17" width="22" height="34" rx="11" fill="#fff7df" strokeWidth="2.4" />
              <path d="M-10 0H10V6A10 10 0 0 1 -10 6Z" fill="#fd9974" stroke="none" />
              <path d="M-10 0H10" strokeWidth="2" />
            </g>
          )),
        )}
      </g>
      </g><g className="bottle"><g
        transform="rotate(-9 164 146)"
        stroke="#1f4b40"
        strokeWidth="3.4"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <rect x="131" y="56" width="81" height="42" rx="9" fill="#acd4bf" />
        <path
          d="M128 79Q101 86 101 111V194Q101 214 124 216H215Q239 216 239 195V110Q239 87 214 79Z"
          fill="#fffef5"
        />
        <path
          d="M206 81Q220 87 220 117V188Q218 207 199 208H106Q111 214 127 214H216Q237 214 237 194V111Q237 89 214 81Z"
          fill="#e7e8d4"
          stroke="none"
        />
        <path d="M101 118Q167 125 239 118V184Q169 191 101 184Z" fill="#59af88" />
        <path d="M220 121L237 120V182L219 184Z" fill="#408e72" stroke="none" />
        <path d="M117 125V177" stroke="#8ad0ab" strokeWidth="7" />
        <path
          d="M159 133H177V145H190V163H177V176H159V163H146V145H159Z"
          strokeWidth="2.6"
          fill="#fffdf3"
        />
        <path d="M112 105Q114 94 128 91" stroke="#d8e7cf" strokeWidth="5" />
        <rect x="115" y="41" width="111" height="33" rx="9" fill="#f7b75b" />
        <path d="M119 49Q119 45 124 45H217Q222 45 222 49" stroke="#ffda89" strokeWidth="4" />
        {Array.from({ length: 11 }, (_, i) => (
          <path key={i} d={'M' + (125 + 9 * i) + ' 53v13'} stroke="#95612f" strokeWidth="2.3" />
        ))}
      </g>
      </g><g className="loose"><g transform="translate(244 207) rotate(-28)" stroke="#20483b" strokeWidth="3">
        <rect x="-39" y="-17" width="78" height="34" rx="17" fill="#fffdfa" />
        <path d="M0 -17H22A17 17 0 0 1 22 17H0Z" fill="#ef855e" />
        <path d="M9 -9h11" stroke="#ffd4b6" strokeLinecap="round" strokeWidth="5" />
      </g>
      </g><g className="disc" fill="#ffdf9b" stroke="#624b2b" strokeWidth="2.6">
        <ellipse cx="103" cy="213" rx="24" ry="13" />
        <ellipse cx="103" cy="207" rx="24" ry="12" fill="#fff4d5" />
        <path d="M87 216l29-18" />
      </g>
      <path className="glint" d="M75 44H325" stroke="#fff" strokeWidth="4" /><g className="stars" fill="#f6b441">
        <path d="M84 80Q85 98 99 100Q85 103 84 119Q81 103 67 100Q82 98 84 80M306 195Q307 207 318 208Q307 210 306 222Q304 210 294 208Q304 207 306 195" />
        <circle cx="326" cy="128" r="4" />
      </g>
      <path
        d="M224 38l6-18m9 27 14-12m-6 24 16-3"
        stroke="#eb9855"
        strokeWidth="5"
        strokeLinecap="round"
      />
    </svg>
  )
}
