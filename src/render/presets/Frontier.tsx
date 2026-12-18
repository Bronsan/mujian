import { shade } from '../palette'
import type { PresetProps } from './types'

/** 边塞关山：远山、长城烽燧、战旗与沙丘的纸片剪影。 */
export function FrontierPreset({ theme }: PresetProps) {
  const ridge = shade(theme.mid, -0.12)
  const ridgeDark = shade(theme.mid, -0.3)
  const wall = shade(theme.near, -0.1)
  return (
    <g data-preset="frontier">
      {/* 远山两层 */}
      <path d="M104 500L280 336L418 426L560 286L724 430L884 320L1048 438L1196 352L1348 448L1496 388V664H104Z" fill={theme.far} opacity=".72" />
      <path d="M104 566L300 448L484 520L680 404L880 530L1088 442L1300 544L1496 462V664H104Z" fill={ridge} opacity=".86" />
      <path d="M560 286L592 330M884 320L912 356M1196 352L1222 388" stroke={theme.rim} strokeWidth="3" opacity=".2" fill="none" />

      {/* 长城：沿山脊的城墙与垛口 */}
      <path
        d="M104 520L280 462L420 486L600 420L780 468L960 428L1140 474L1320 436L1496 470V492L1320 458L1140 496L960 450L780 490L600 442L420 508L280 484L104 542Z"
        fill={wall}
      />
      <path
        d="M146 514V502H162V514M270 470V458H286V470M360 486V474H376V486M560 432V420H576V432M680 448V436H696V448M900 436V424H916V436M1000 446V434H1016V446M1200 462V450H1216V462M1380 446V434H1396V446"
        stroke={theme.rim}
        strokeWidth="3"
        opacity=".35"
        fill="none"
      />

      {/* 两座烽火台 */}
      <rect x="542" y="360" width="84" height="86" fill={ridgeDark} />
      <rect x="530" y="350" width="108" height="16" fill={theme.near} />
      <path d="M556 534V384H612V534M560 402H608M560 420H608" stroke={theme.ink} strokeWidth="3" opacity=".3" fill="none" />
      <path d="M552 384V340M614 384V348" stroke={theme.ink} strokeWidth="2" opacity=".4" fill="none" />
      <rect x="1068" y="398" width="70" height="62" fill={ridgeDark} />
      <rect x="1058" y="390" width="90" height="14" fill={theme.near} />
      <path d="M1082 434H1124V460H1082Z" fill={theme.ink} opacity=".34" />

      {/* 战旗（左）与长枪剪影 */}
      <path d="M330 640V292" stroke={theme.mid} strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M330 300Q376 288 420 306Q378 330 330 342Z" fill={theme.propAccent} opacity=".72" />
      <path d="M330 300Q376 288 420 306" stroke={theme.rim} strokeWidth="2" opacity=".3" fill="none" />
      <path d="M1216 640L1260 430M1244 640L1288 444" stroke={theme.mid} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M1258 430L1266 408L1272 434Z" fill={theme.rim} opacity=".55" />

      {/* 沙丘与地面 */}
      <path d="M104 600Q340 562 600 592T1060 582T1496 570V664H104Z" fill={theme.floorDeep} opacity=".5" />
      <path d="M104 626Q420 600 760 618T1496 606" stroke={theme.rim} strokeWidth="2" opacity=".14" fill="none" />
      <path d="M220 650H520M760 638H1120M1180 656H1420" stroke={theme.rim} strokeWidth="1.5" opacity=".1" fill="none" />
      <rect x="104" y="658" width="1392" height="6" fill={theme.rim} opacity=".16" />
    </g>
  )
}
