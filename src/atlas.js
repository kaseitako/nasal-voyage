import {P} from './field.js'

export const places=[
  {id:'entry',name:'鼻前庭',kana:'びぜんてい',point:[5.17,2.8,3.3],desc:'鼻の穴のすぐ内側。ここには皮膚が続き、鼻毛が空気に混じった大きなほこりを受け止めます。',hint:'外を向いて斜め下をのぞくと、鼻の穴が見えます。'},
  {id:'septum',name:'鼻中隔',kana:'びちゅうかく',point:[2.72,4.45,10],desc:'左右の鼻腔を仕切る、軟骨と骨でできた壁です。奥でこの壁が終わると、左右の空気は上咽頭で合流します。',hint:'中央の壁に沿って奥に進むと、反対側に抜けられます。'},
  {id:'inferior',name:'下鼻甲介',kana:'かびこうかい',point:[6,4,13],desc:'鼻の外側の壁から張り出す、いちばん下の大きなひだ。血管の多い粘膜に覆われ、吸った空気を温めて湿らせます。',hint:'下のひだを越えて、その上のすき間を探しましょう。'},
  {id:'middle',name:'中鼻甲介',kana:'ちゅうびこうかい',point:[5,8,22],desc:'真ん中のひだです。この下の中鼻道には、上顎洞・前頭洞と篩骨洞の一部から分泌物が流れ込んできます。',hint:'下鼻甲介の上を通り、外側の壁に近づきます。'},
  {id:'superior',name:'上鼻甲介',kana:'じょうびこうかい',point:[3,17,44],desc:'鼻腔の奥の高い位置にある小さなひだ。その下の上鼻道には篩骨洞の後ろ側が開きます。上方にはにおいを感じる粘膜もあります。',hint:'鼻中隔のそばを上昇し、鼻の奥へ。'},
  {id:'throat',name:'上咽頭',kana:'じょういんとう',point:[0,3,66],desc:'左右の鼻腔が、それぞれ後鼻孔という出口で同じ空間につながります。振り返ると、鼻中隔を挟んだ左右の通路が見えます。',hint:'左右が合流する場所です。下にはのどへ続く穴が見えます。'},
  {id:'cheek',name:'上顎洞',kana:'じょうがくどう',point:[24,3,31],desc:'頬の奥、目の下にある大きな副鼻腔。鼻腔につながる穴は内側の壁の高い位置にあり、線毛が粘液をそこへ運びます。',hint:'中鼻甲介の下を通り、頬の方向に曲がります。'},
  {id:'brow',name:'前頭洞',kana:'ぜんとうどう',point:[10.7,32,16.2],desc:'眉の上、おでこの骨の中に広がる副鼻腔。下に続く細い通路を通って中鼻道とつながります。大きさには個人差があります。',hint:'中鼻甲介の手前から、おでこに向かって上昇します。'},
  {id:'cells',name:'篩骨洞',kana:'しこつどう',point:[15,21,30],desc:'両目の間にある、蜂の巣のような小さな空洞の集まりです。前の群は中鼻道、後ろの群は上鼻道に開きます。',hint:'中鼻甲介の手前から、少し外側の小部屋へ。'},
  {id:'deep',name:'蝶形骨洞',kana:'ちょうけいこつどう',point:[8,22,65],desc:'鼻腔のずっと奥、頭の中心に近い蝶形骨の中の副鼻腔です。上鼻甲介の後ろ上方にある小さなくぼみに開きます。',hint:'鼻中隔に沿って上昇し、上鼻甲介のさらに奥へ。'}
]
export const byId=Object.fromEntries(places.map(o=>[o.id,o]))
export const sideText=s=>s===1?'左':'右'
export function target(id,side=-1){
  const [x,y,d]=byId[id].point
  return P(x*side,y,d)
}
export function region(p){
  const x=Math.abs(p.x),y=p.y,d=-p.z
  if(d>56&&y>15)return 'deep'
  if(d<24&&y>23.7)return 'brow'
  if(x>16&&y<13)return 'cheek'
  if(x>11.1&&y>13.6&&d>20)return 'cells'
  if(d>59&&y<15)return 'throat'
  if(d<.9)return 'entry'
  return ''
}
export function location(p){
  const id=region(p)
  const side=sideText(p.x>0?1:-1)
  if(id==='throat')return '上咽頭'
  return side+(id?' '+byId[id].name:'鼻腔')
}
