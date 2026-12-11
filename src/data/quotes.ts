import type { Language } from '@/i18n'

/** Quotes per weekday (0 = Sunday), written to match the mood of each day. */
export const QUOTES: Record<Language, readonly (readonly string[])[]> = {
  en: [
    // Sunday
    [
      'Rest, recharge, and get ready for the week ahead.',
      'A slow Sunday is not wasted time. It is how next week gets its energy.',
      'Plan lightly, sleep deeply, start fresh.',
    ],
    // Monday
    [
      "It's a new day, a new week. Stay motivated!",
      'Mondays are a blank page. Write something you will be proud of on Friday.',
      'You do not have to finish the week today. Just start it well.',
    ],
    // Tuesday
    [
      'Stay focused, stay positive, stay strong!',
      'Tuesday is where the plan turns into progress.',
      'Small steps today, big weekend energy later.',
    ],
    // Wednesday
    [
      'Halfway there. The hill is behind you now.',
      'Success is built on the days that felt ordinary. Keep stacking them.',
      'Midweek check: drink water, stretch, keep going.',
    ],
    // Thursday
    [
      'Keep pushing, keep hustling. The weekend is just around the corner!',
      'One more push and the finish line is in sight.',
      'Thursday is Friday’s warm-up. Make it count.',
    ],
    // Friday
    [
      'Finish strong! The weekend is almost here!',
      'Wrap it up, tidy your desk, and leave the week better than you found it.',
      'The best Friday feeling is knowing you earned the weekend.',
    ],
    // Saturday
    [
      'Enjoy your weekend!',
      'No alarms, no inbox. Just you and a free day.',
      'Do something today that your Monday self will thank you for: rest.',
    ],
  ],
  ja: [
    [
      'ゆっくり休んで充電し、新しい一週間に備えましょう。',
      'のんびりした日曜日は無駄ではありません。来週の力になります。',
      '計画は軽く、眠りは深く、新しいスタートを。',
    ],
    [
      '新しい一日、新しい一週間。今週も頑張りましょう！',
      '月曜日は白紙のページ。金曜日に誇れることを書きましょう。',
      '今日一週間を終わらせる必要はありません。良いスタートを切るだけで十分です。',
    ],
    [
      '集中して、前向きに、力強く！',
      '火曜日は計画が前進に変わる日です。',
      '今日の小さな一歩が、週末の大きな楽しみにつながります。',
    ],
    [
      '折り返し地点です。坂道はもう後ろにあります。',
      '成功は、何気ない日々の積み重ねでできています。',
      '週の真ん中のひと休み：水を飲んで、伸びをして、もうひと頑張り。',
    ],
    [
      'あと少し！週末はもうすぐそこです！',
      'もうひと押しで、ゴールが見えてきます。',
      '木曜日は金曜日の準備運動。大切に過ごしましょう。',
    ],
    [
      '最後まで頑張ろう！週末はもうすぐです！',
      '仕事を片付けて、気持ちよく週末を迎えましょう。',
      '一番の金曜日の喜びは、頑張った自分へのご褒美の週末です。',
    ],
    [
      '週末を楽しんでください！',
      'アラームもメールもなし。自由な一日を満喫しましょう。',
      '今日は休むことが一番の仕事です。',
    ],
  ],
}

export const EMOJIS = [
  '💪', '🚀', '🌟', '😊', '🎉', '🌻', '🌠', '💫', '👏', '🙌', '🔥', '✨', '💖', '🎊', '🎈', '🌞',
  '🏆', '🥇', '🎯', '🏅', '🌈', '🍀', '☕', '🎧', '🧘', '🌸', '🍵', '🗻',
] as const
