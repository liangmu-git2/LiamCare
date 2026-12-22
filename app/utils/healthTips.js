// Short, actionable lower-back care tips shown during breaks.
const HEALTH_TIPS = [
  '靠墙站立，后脑勺、肩胛骨、臀部贴墙，保持 20 秒。',
  '双手扶腰，缓慢向后伸展，挺胸抬头，保持 10 秒。',
  '坐直，收下巴，双肩向后展开，肩胛骨轻轻夹紧 5 秒再放松。',
  '站起来做一次猫牛式：吸气塌腰抬头，呼气拱背低头。',
  '起身走动几步，顺便做 10 次提踵，促进下肢血液循环。',
  '双手十指交叉向上伸展，再轻轻左右侧屈，放松腰侧。',
  '站立，双手叉腰，缓慢左右转动上半身，幅度以舒适为限。',
  '离开椅子，做 10 次缓慢的半蹲，膝盖不要超过脚尖。',
  '单脚站立 15 秒再换另一只脚，锻炼核心稳定和平衡。',
  '闭上眼睛，缓慢深呼吸 3 次，让眼睛和腰背一起放松。',
  '坐着时在腰后垫个小靠垫，保持腰椎自然曲线。',
  '坐姿抬腿做 10 次空中踩单车，放松腰部和髋部。'
]

export function pickHealthTip (random = Math.random) {
  const index = Math.floor(random() * HEALTH_TIPS.length)
  return HEALTH_TIPS[Math.min(index, HEALTH_TIPS.length - 1)]
}

export default HEALTH_TIPS
