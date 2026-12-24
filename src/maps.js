const sideDrawing=`
<g fill="none" stroke-linecap="round" stroke-linejoin="round">
  <!-- outline of face, upper lip, bony palate and skull base -->
  <path d="M65 1C61 15 56 28 56 34Q55 40 58 44Q59 49 53 57C45 69 35 79 18 91Q6 101 16 108C20 111 28 111 36 114Q42 116 39 122L35 127Q33 130 39 131L48 132Q35 134 39 139Q45 142 44 148H202Q190 119 202 102Q208 94 211 83L214 43Q168 8 122 6Z" fill="url(#skin)" stroke="url(#outline)" stroke-width="1.6"/>
  <path d="M24 105Q44 106 45 112Q41 110 35 111Q24 109 24 105" fill="#24192a" stroke="#ffd0c1" stroke-opacity=".7"/>
  <path d="M42 101Q59 96 61 105Q62 113 51 114M74 51Q83 43 93 51L91 54Q82 51 74 54ZM71 60Q75 61 78 60Q84 59 91 62M45 124Q57 116 72 120C101 120 120 117 138 124Q148 130 153 126M46 133Q54 132 55 131M50 138Q75 136 102 132Q130 128 148 142" stroke="#f4d4d4" stroke-opacity=".53" stroke-width="1.25"/>
  <path d="M49 95C65 76 72 61 78 42Q84 19 96 9M106 19Q147 36 187 42Q206 44 199 66M149 88Q174 80 195 86" stroke="#ffcdc2" stroke-opacity=".33"/>
  <g fill="url(#cos)" stroke="#ffa899" stroke-width="1.35">
    <path d="M66 45Q61 39 64 32C62 26 65 20 69 20C71 12 76 10 79 17Q87 12 85 23Q90 29 83 34L72 43Q69 49 66 61L62 67Q65 56 66 45Z"/>
    <path d="M146 66Q155 58 159 54C165 49 182 47 187 54Q196 70 180 76Q167 80 160 73L157 66L147 68Z"/>
    <path d="M82 60Q81 52 90 51Q96 45 101 52C105 45 112 48 111 54Q118 47 125 53Q134 50 137 58Q139 66 131 68Q128 73 120 67Q112 76 105 69Q96 74 94 69L82 75Z"/>
    <path d="M93 53Q98 57 95 67M103 53Q110 57 105 69M115 52Q112 58 120 67M127 55Q122 62 129 66M86 61Q91 59 95 61M108 61L115 59"/>
  </g>
  <path d="M33 103Q42 95 52 81Q60 69 70 65L83 62C79 68 89 71 99 71Q118 74 136 65L147 62Q151 62 152 68L158 82Q181 78 192 92Q198 103 192 113L187 130Q186 137 190 145H156L160 119Q156 111 143 111L68 112Q61 107 61 103C58 98 48 99 43 103Z" fill="url(#cavity)" stroke="#ffb4aa" stroke-width="1.55"/>
  <path d="M60 98Q71 89 93 90L136 88Q153 87 153 96Q153 100 144 100C121 99 93 97 79 102Q68 106 65 103" fill="#ff997e" stroke="#ffcbab" stroke-width="1.1"/>
  <path d="M74 86C83 74 91 74 105 76Q123 79 139 72Q149 70 146 79C143 85 129 81 114 84C95 88 86 83 74 86Z" fill="#ed947f" stroke="#ffbc9d" stroke-width="1.35"/>
  <path d="M117 71L137 61Q146 58 147 62Q147 66 139 66L126 71Z" fill="#ff9576" stroke="#ffbb9c" stroke-width="1.25"/>
  <path d="M82 94Q105 91 130 92M80 80Q102 81 114 80M160 85Q179 84 184 97" stroke="#ffd8ad" stroke-opacity=".83"/>
  <path d="M82 89Q75 98 84 112Q99 126 123 116Q133 110 130 96Q125 87 111 88L106 83L100 82L93 88Z" fill="#ffaf78" fill-opacity=".13" stroke="#ffd093" stroke-opacity=".96" stroke-width="1.4" stroke-dasharray="3 3"/>
  <path d="M36 104C79 107 125 108 158 103Q178 99 174 130" stroke="#ffe6cf" stroke-width="1.35" stroke-opacity=".8" stroke-dasharray="2 4"/>
</g>`
const axialDrawing=`
<path d="M113 142Q102 157 87 135Q23 125 17 71Q5 3 113 1Q221 3 209 71Q203 125 139 135Q124 157 113 142Z" fill="url(#skin)" stroke="#d6b1b9" stroke-width="1.25"/>
<g id="half" stroke-width="1.4" stroke-linejoin="round">
  <path d="M113 18L97 18Q77 24 86 51L78 77Q75 105 88 125L90 132Q100 146 108 128L109 49Q108 40 113 39" stroke="#ffb5a6" fill="url(#cavity)"/>
  <path d="M89 52Q81 82 91 98Q96 110 100 100L98 67Q95 47 89 52Z" fill="#e78679" stroke="#ffbeac"/>
  <path d="M78 77Q74 67 56 64Q29 63 28 80Q27 105 51 109Q72 108 71 91L82 88L83 81L71 82Z" fill="url(#cos)" stroke="#ffb19c"/>
  <path d="M99 130Q113 109 101 54Q100 27 113 27" stroke="#ffe8bd" stroke-dasharray="3 3" fill="none"/>
</g><use href="#half" transform="translate(226 0) scale(-1 1)"/>
<path d="M110 49L110 123Q113 132 116 123L116 49Q113 34 110 49Z" fill="#efc0a4"/>
<g stroke-width="1.1" fill="#ffe4e8" font-weight="bold" font-size="9.5" text-anchor="middle"><text x="49" y="126">右</text><text x="177" y="126">左</text><text x="113" y="13">上咽頭</text></g>`
const sinusLabels=`
  <g stroke="#fff5ce" fill="none" stroke-width=".95" opacity=".94">
    <path d="M74 28L55 17H16M109 57L121 28H140M172 62L188 35H209M103 104L96 130H71"/>
    <g fill="#ffc774" stroke="white">
      <circle cx="74" cy="28" r="2.3"/><circle cx="109" cy="57" r="2.3"/>
      <circle cx="172" cy="62" r="2.3"/><circle cx="103" cy="104" r="2.3"/>
    </g>
  </g>
  <g fill="#fff7e8" text-anchor="middle" font-size="10.4" font-weight="bold" style="paint-order:stroke;stroke:#271c2c;stroke-width:2.2px;stroke-linejoin:round">
    <text x="33" y="12">前頭洞</text><text x="129" y="23">篩骨洞</text>
    <text x="195" y="30">蝶形骨洞</text><text x="81" y="143">上顎洞</text>
  </g>`
export function mapMarkup(id,axial=false){
  return ('<svg class="anatomy" viewBox="0 0 226 150" aria-label="'+(axial?'下から見た左右の鼻腔':'横から見た鼻腔と副鼻腔')+'">'+`
  <defs>
    <linearGradient id="skin" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#e3a680" stop-opacity=".31"/><stop offset=".7" stop-color="#cf859a" stop-opacity=".15"/><stop offset="1" stop-color="#bc9bba" stop-opacity=".04"/></linearGradient>
    <linearGradient id="outline"><stop stop-color="#ffdec1"/><stop offset=".42" stop-color="#ffdfd0" stop-opacity=".73"/><stop offset="1" stop-color="#ffdcda" stop-opacity=".08"/></linearGradient>
    <linearGradient id="cos" x2="0" y2="1"><stop stop-color="#fc846d" stop-opacity=".9"/><stop offset="1" stop-color="#ed667b" stop-opacity=".32"/></linearGradient>
    <linearGradient id="cavity" x2=".2" y2="1"><stop stop-color="#67243b"/><stop offset=".6" stop-color="#b94851"/><stop offset="1" stop-color="#54243d" stop-opacity=".38"/></linearGradient>
    <radialGradient id="ping"><stop stop-color="#41ffea" stop-opacity=".95"/><stop offset="1" stop-color="#27ffe9" stop-opacity="0"/></radialGradient>
  </defs>`+(axial?axialDrawing:sideDrawing+(id==='big'?sinusLabels:''))+`
  <g class="marker">
    <circle r="23" fill="url(#ping)"/>
    <circle r="12" fill="#113745" fill-opacity=".7" stroke="#85fff4" stroke-width=".9"/>
    <path d="M-6-7L9 0-6 7-3 0Z" fill="#4bffe3" stroke="#c9fff8" stroke-width="1.4" stroke-linejoin="round"/>
  </g>
  </svg>`).replace(/(id="|#)(ping|skin|half|cos|cavity|outline)/g,'$1'+id+'-$2')
}
export function moveMarker(marker,p,yaw,pitch,axial=false){
  const u=axial?113+p.x*2.64:42-p.z*2.07
  const v=axial?130+p.z*1.5:105-p.y*1.94
  const a=axial?yaw-Math.PI*.5:Math.atan2(-Math.sin(pitch),Math.cos(pitch)*Math.cos(yaw))
  marker.setAttribute('transform','translate('+u.toFixed(2)+' '+v.toFixed(2)+') rotate('+(a*180/Math.PI).toFixed(1)+')')
}
