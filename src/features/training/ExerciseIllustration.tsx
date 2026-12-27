import type { CSSProperties } from 'react'

type Point = readonly [number, number]
type Pose = {
  head: Point
  shoulder: Point
  hip: Point
  arms: Point[][]
  legs: Point[][]
  equipment?: string
}
type Study = { frames: { caption: string; pose: Pose }[] }
const p = (head: Point, shoulder: Point, hip: Point, arms: Point[][], legs: Point[][], equipment?: string): Pose => ({
  head,
  shoulder,
  hip,
  arms,
  legs,
  equipment,
})
const pair = (a: Pose, b: Pose, second = 'Working position'): Study => ({
  frames: [
    { caption: 'Setup', pose: a },
    { caption: second, pose: b },
  ],
})
const hold = (pose: Pose, caption = 'Supported position'): Study => ({ frames: [{ caption, pose }] })
const floor = 'M10 102H150'
const wall = 'M132 8V102 M132 15L143 9 M132 34L143 28 M132 53L143 47 M132 72L143 66 M132 91L143 85'
const counter = 'M113 56H151 M118 56V102 M146 56V102 M113 61H151'
const rowStation = 'M128 8V102 M117 42H141 M121 102H147'
const overhead = 'M35 17H125 M38 8V17 M122 8V17'
const step = 'M66 91H105V102H66Z'
const chair = 'M25 64H67V69H25Z M29 69V102 M63 69V102 M25 64V29'
const studies: Record<string, Study> = {
  p1: pair(
    p(
      [79, 22],
      [75, 36],
      [61, 65],
      [
        [
          [75, 36],
          [101, 39],
          [132, 42],
        ],
      ],
      [
        [
          [61, 65],
          [50, 83],
          [40, 100],
          [52, 100],
        ],
      ],
      wall,
    ),
    p(
      [107, 27],
      [99, 42],
      [75, 68],
      [
        [
          [99, 42],
          [111, 57],
          [132, 42],
        ],
      ],
      [
        [
          [75, 68],
          [58, 86],
          [40, 100],
          [52, 100],
        ],
      ],
      wall,
    ),
    'Lower with control',
  ),
  p2: pair(
    p(
      [102, 24],
      [89, 38],
      [57, 69],
      [
        [
          [89, 38],
          [103, 46],
          [117, 56],
        ],
      ],
      [
        [
          [57, 69],
          [39, 85],
          [21, 100],
          [31, 100],
        ],
      ],
      counter,
    ),
    p(
      [105, 43],
      [92, 54],
      [58, 78],
      [
        [
          [92, 54],
          [101, 68],
          [117, 56],
        ],
      ],
      [
        [
          [58, 78],
          [39, 89],
          [21, 100],
          [31, 100],
        ],
      ],
      counter,
    ),
    'Lower with control',
  ),
  p3: pair(
    p(
      [119, 54],
      [104, 65],
      [68, 75],
      [
        [
          [104, 65],
          [109, 82],
          [112, 101],
        ],
      ],
      [
        [
          [68, 75],
          [43, 100],
          [25, 87],
        ],
      ],
    ),
    p(
      [123, 78],
      [109, 87],
      [68, 90],
      [
        [
          [109, 87],
          [94, 86],
          [112, 101],
        ],
      ],
      [
        [
          [68, 90],
          [43, 100],
          [25, 87],
        ],
      ],
    ),
  ),
  p4: pair(
    p(
      [125, 40],
      [110, 51],
      [63, 72],
      [
        [
          [110, 51],
          [112, 76],
          [114, 101],
        ],
      ],
      [
        [
          [63, 72],
          [39, 84],
          [18, 100],
          [29, 100],
        ],
      ],
    ),
    p(
      [124, 78],
      [110, 87],
      [63, 92],
      [
        [
          [110, 87],
          [96, 83],
          [114, 101],
        ],
      ],
      [
        [
          [63, 92],
          [39, 96],
          [18, 100],
          [29, 100],
        ],
      ],
    ),
    'Lower with control',
  ),
  r1: hold(
    p(
      [80, 21],
      [80, 39],
      [80, 70],
      [
        [
          [80, 39],
          [51, 55],
          [46, 34],
        ],
        [
          [80, 39],
          [109, 55],
          [114, 34],
        ],
      ],
      [
        [
          [80, 70],
          [70, 85],
          [67, 99],
        ],
        [
          [80, 70],
          [90, 85],
          [93, 99],
        ],
      ],
    ),
    'W shape / overhead view',
  ),
  r2: pair(
    p(
      [66, 23],
      [71, 39],
      [84, 70],
      [
        [
          [71, 39],
          [98, 42],
          [128, 42],
        ],
      ],
      [
        [
          [84, 70],
          [92, 85],
          [101, 100],
          [115, 100],
        ],
      ],
      rowStation,
    ),
    p(
      [99, 23],
      [99, 39],
      [89, 70],
      [
        [
          [99, 39],
          [106, 56],
          [128, 42],
        ],
      ],
      [
        [
          [89, 70],
          [95, 85],
          [101, 100],
          [115, 100],
        ],
      ],
      rowStation,
    ),
    'Pull toward station',
  ),
  r3: pair(
    p(
      [80, 34],
      [80, 49],
      [80, 70],
      [
        [
          [80, 49],
          [58, 31],
          [53, 17],
        ],
        [
          [80, 49],
          [102, 31],
          [107, 17],
        ],
      ],
      [
        [
          [80, 70],
          [74, 84],
          [74, 90],
        ],
        [
          [80, 70],
          [91, 81],
          [94, 90],
        ],
      ],
      overhead + ' ' + step,
    ),
    p(
      [80, 9],
      [80, 26],
      [80, 52],
      [
        [
          [80, 26],
          [58, 35],
          [53, 17],
        ],
        [
          [80, 26],
          [102, 35],
          [107, 17],
        ],
      ],
      [
        [
          [80, 52],
          [72, 73],
          [74, 90],
        ],
        [
          [80, 52],
          [91, 73],
          [94, 90],
        ],
      ],
      overhead + ' ' + step,
    ),
    'Feet remain supported',
  ),
  r4: pair(
    p(
      [80, 34],
      [80, 49],
      [80, 74],
      [
        [
          [80, 49],
          [58, 31],
          [53, 17],
        ],
        [
          [80, 49],
          [102, 31],
          [107, 17],
        ],
      ],
      [
        [
          [80, 74],
          [77, 87],
          [73, 92],
        ],
        [
          [80, 74],
          [84, 87],
          [88, 92],
        ],
      ],
      overhead,
    ),
    p(
      [80, 9],
      [80, 26],
      [80, 51],
      [
        [
          [80, 26],
          [58, 35],
          [53, 17],
        ],
        [
          [80, 26],
          [102, 35],
          [107, 17],
        ],
      ],
      [
        [
          [80, 51],
          [76, 68],
          [72, 85],
        ],
        [
          [80, 51],
          [84, 68],
          [88, 85],
        ],
      ],
      overhead,
    ),
    'Controlled pull',
  ),
  l1: pair(
    p(
      [70, 19],
      [66, 35],
      [58, 64],
      [
        [
          [66, 35],
          [81, 49],
          [92, 61],
        ],
      ],
      [
        [
          [58, 64],
          [93, 68],
          [93, 100],
          [106, 100],
        ],
      ],
      chair,
    ),
    p(
      [91, 18],
      [90, 35],
      [88, 64],
      [
        [
          [90, 35],
          [100, 54],
          [101, 70],
        ],
      ],
      [
        [
          [88, 64],
          [91, 84],
          [93, 100],
          [106, 100],
        ],
      ],
      chair,
    ),
    'Stand evenly',
  ),
  l2: pair(
    p(
      [83, 18],
      [81, 35],
      [80, 63],
      [
        [
          [81, 35],
          [96, 53],
          [109, 62],
        ],
      ],
      [
        [
          [80, 63],
          [81, 84],
          [84, 100],
          [97, 100],
        ],
      ],
    ),
    p(
      [88, 29],
      [80, 44],
      [57, 72],
      [
        [
          [80, 44],
          [102, 51],
          [123, 51],
        ],
      ],
      [
        [
          [57, 72],
          [95, 74],
          [84, 100],
          [97, 100],
        ],
      ],
    ),
    'Comfortable depth',
  ),
  lean: hold(
    p(
      [132, 42],
      [119, 58],
      [67, 78],
      [
        [
          [119, 58],
          [112, 79],
          [104, 101],
        ],
      ],
      [
        [
          [67, 78],
          [39, 91],
          [18, 100],
          [29, 100],
        ],
      ],
    ),
    'Small lean / feet down',
  ),
  lever: hold(
    p(
      [120, 48],
      [105, 58],
      [76, 58],
      [
        [
          [105, 58],
          [105, 36],
          [105, 17],
        ],
      ],
      [
        [
          [76, 58],
          [52, 42],
          [70, 38],
        ],
      ],
      overhead + ' M39 64H95V102H39Z',
    ),
    'Assisted tuck / support',
  ),
  wall: hold(
    p(
      [56, 22],
      [55, 39],
      [56, 69],
      [
        [
          [55, 39],
          [73, 56],
          [97, 65],
        ],
      ],
      [
        [
          [56, 69],
          [96, 69],
          [96, 100],
          [110, 100],
        ],
      ],
      'M47 8V102 M36 20L47 14 M36 42L47 36 M36 64L47 58',
    ),
    'Comfortable wall sit',
  ),
  'handstand-supported': hold(
    p(
      [92, 85],
      [92, 69],
      [93, 43],
      [
        [
          [92, 69],
          [89, 84],
          [89, 101],
        ],
      ],
      [
        [
          [93, 43],
          [100, 23],
          [112, 9],
        ],
      ],
      'M114 4V102 M114 18L125 12 M114 40L125 34 M114 62L125 56',
    ),
    'Wall support / spotter required',
  ),
  'lsit-assisted': hold(
    p(
      [63, 22],
      [62, 39],
      [66, 74],
      [
        [
          [62, 39],
          [50, 57],
          [48, 78],
        ],
        [
          [62, 39],
          [74, 57],
          [76, 78],
        ],
      ],
      [
        [
          [66, 74],
          [91, 63],
          [106, 100],
        ],
        [
          [66, 74],
          [85, 69],
          [96, 100],
        ],
      ],
      'M39 79H57V102H39Z M67 79H85V102H67Z',
    ),
    'Assisted tuck / feet available',
  ),
}
const path = (points: Point[]) => points.map(([x, y], i) => (i ? 'L' : 'M') + x + ' ' + y).join(' ')
function Figure({ pose, overheadView }: { pose: Pose; overheadView: boolean }) {
  const torso = path([pose.shoulder, pose.hip])
  const [hx, hy] = pose.head
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {overheadView ? (
        <rect x="28" y="5" width="104" height="100" rx="4" stroke="var(--c-line2)" strokeWidth="1" fill="none" />
      ) : (
        <path d={floor} stroke="var(--c-line2)" strokeWidth="1" fill="none" />
      )}
      {pose.equipment && <path d={pose.equipment} stroke="var(--c-muted)" strokeWidth="2" fill="none" />}
      {pose.legs.map((limb, i) => (
        <path key={i} d={path(limb)} stroke="var(--c-fg)" strokeWidth="7" fill="none" opacity={i ? 0.55 : 1} />
      ))}
      <path d={torso} stroke="var(--c-fg)" strokeWidth="15" fill="none" />
      <path d={torso} stroke="var(--c-accent)" strokeWidth="8" fill="none" />
      <path d={path([pose.shoulder, pose.head])} stroke="var(--c-fg)" strokeWidth="5" fill="none" />
      {pose.arms.map((limb, i) => (
        <path key={i} d={path(limb)} stroke="var(--c-fg)" strokeWidth="6" fill="none" opacity={i ? 0.7 : 1} />
      ))}
      <circle cx={hx} cy={hy} r="8" fill="var(--c-fg)" />
      <circle cx={pose.shoulder[0]} cy={pose.shoulder[1]} r="3" fill="var(--c-accent)" />
    </g>
  )
}
export function ExerciseIllustration({ id, name }: { id: string; name: string }) {
  const study = studies[id]
  if (!study) return null
  return (
    <figure
      className="movement-study"
      data-exercise-illustration={id}
      aria-label={name + ' schematic movement illustration'}
    >
      <div className="movement-study-header">
        <span>Movement study</span>
        <span>{study.frames.length === 2 ? '01 / 02' : 'Static'}</span>
      </div>
      <div className="movement-study-frames" style={{ '--study-frames': study.frames.length } as CSSProperties}>
        {study.frames.map(({ caption, pose }, i) => (
          <div key={caption} className="movement-study-frame">
            <svg
              viewBox="0 0 160 110"
              role="img"
              aria-label={name + ', ' + caption}
              preserveAspectRatio="xMidYMid meet"
            >
              <path d="M12 14H22M17 9V19 M138 90H148M143 85V95" stroke="var(--c-line2)" strokeWidth="1" fill="none" />
              <Figure pose={pose} overheadView={id === 'r1'} />
              {i === 1 && <circle cx="146" cy="13" r="3" fill="var(--c-accent)" />}
            </svg>
            <p className="movement-study-caption">{caption}</p>
          </div>
        ))}
      </div>
    </figure>
  )
}
