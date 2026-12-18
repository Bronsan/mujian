import { shade } from '../palette'
import type { PresetProps } from './types'

/** 洞庭湖 / 江畔：远岸、月影、水纹、孤舟与芦苇的纸片剪影。 */
export function LakePreset({ theme }: PresetProps) {
  const water = shade(theme.mid, -0.14)
  const waterLight = shade(theme.near, 0.08)
  const bank = shade(theme.mid, -0.26)
  return (
    <g data-preset="lake">
      {/* 远岸与地平线 */}
      <path d="M104 504Q260 470 420 492T760 484T1100 494T1496 476V664H104Z" fill={theme.far} opacity=".78" />
      <path d="M104 506Q260 472 420 494T760 486T1100 496T1496 478" stroke={theme.rim} strokeWidth="2" opacity=".22" fill="none" />
      <path d="M104 532H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".12" fill="none" />

      {/* 远岸小楼剪影（右侧） */}
      <path d="M1240 494V466H1360V494ZM1256 464L1300 438L1344 464Z" fill={theme.ink} opacity=".36" />
      <path d="M1300 438V414" stroke={theme.ink} strokeWidth="3" opacity=".36" fill="none" />

      {/* 月影与水波 */}
      <ellipse className="scene__floor-glow" cx="1040" cy="542" rx="150" ry="22" fill={theme.glow} opacity=".26" />
      <path d="M986 532H1094M1004 552H1076M1016 572H1064M1030 594H1050" stroke={theme.glow} strokeWidth="5" opacity=".55" fill="none" strokeLinecap="round" />
      <path
        d="M160 544Q230 534 300 544M380 566Q460 554 540 566M620 542Q700 530 780 542M860 576Q950 564 1040 576M1120 552Q1210 540 1300 552M1340 584Q1400 576 1460 584M240 600Q330 588 420 600M700 612Q790 600 880 612M1080 616Q1170 606 1260 616"
        stroke={theme.rim}
        strokeWidth="2.5"
        opacity=".24"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M104 620H1496" stroke={theme.rim} strokeWidth="1.5" opacity=".1" fill="none" />

      {/* 孤舟与帆 */}
      <g opacity=".9">
        <path d="M430 512H586L560 534H456Z" fill={bank} />
        <path d="M430 512H586" stroke={theme.rim} strokeWidth="2" opacity=".38" fill="none" />
        <path d="M506 508V444" stroke={theme.ink} strokeWidth="3" opacity=".7" fill="none" />
        <path d="M510 448L556 496H510Z" fill={theme.mid} />
        <path d="M502 462L468 500H502Z" fill={theme.mid} opacity=".8" />
        <path d="M472 536Q506 546 548 536" stroke={theme.rim} strokeWidth="2" opacity=".28" fill="none" />
        <ellipse className="scene__floor-glow" cx="508" cy="534" rx="64" ry="14" fill={theme.glow} opacity=".18" />
      </g>

      {/* 近岸芦苇（左右） */}
      <path
        d="M130 664Q146 604 138 548M168 664Q176 600 198 556M204 664Q202 616 186 580M1360 664Q1352 600 1370 552M1400 664Q1394 612 1418 570M1436 664Q1440 610 1424 566"
        stroke={water}
        strokeWidth="5"
        opacity=".8"
        fill="none"
        strokeLinecap="round"
      />
      <path d="M118 560Q150 586 176 570Q198 592 220 576Q160 608 118 560ZM1376 566Q1402 588 1424 574Q1446 594 1470 578Q1420 608 1376 566Z" fill={waterLight} opacity=".55" />

      {/* 岸边石阶与前景压暗 */}
      <path d="M104 632Q300 612 520 628T900 624T1496 616V664H104Z" fill={theme.ink} opacity=".18" />
      <rect x="104" y="658" width="1392" height="6" fill={theme.rim} opacity=".16" />
    </g>
  )
}
