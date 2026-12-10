import type { Repair } from './repairEncounters.ts';
import { openInscription } from './vim/inscription.ts';
import { emptyMacro } from './vim/macro.ts';

export const openLineDemo: Repair = {
  prompt: 'orb 위에 달의 표식 moon을 새겨라',
  hint: 'Shift를 누르고 o를 눌러 대문자 O를 입력해. orb가 아래로 밀리면 빈 줄에 moon을 새기고 Esc로 돌아와.',
  start: openInscription(['orb']), goal: ['moon', 'orb'], guide: ['O', ...'moon', 'Escape'],
};

export const chapterSlates: Record<2 | 3 | 4 | 5 | 6, Repair[]> = {
  2: [
    { prompt: '검날 가운데에 룬을 끼우고 끝을 닫아라', hint: '커서 앞에 i로 <를 끼워. Esc를 누르고 A로 줄 끝에 >를 새겨.',
      start: openInscription(['aB'], 2), goal: ['a<B>'], guide: ['i', '<', 'Escape', 'A', '>', 'Escape'] },
    openLineDemo,
  ],
  3: [
    { prompt: '단어 한가운데에서 녹만 걷어내라', hint: 'd 뒤에 iw를 이어서 커서가 들어 있는 단어 전체를 골라.',
      start: openInscription(['a rust z'], 5), goal: ['a  z'], guide: ['d', 'i', 'w'] },
    { prompt: '병 속의 물을 빛으로 바꿔라', hint: 'c로 교체를 시작하고 따옴표 안쪽을 골라 lux를 새겨.',
      start: openInscription(['"dew"'], 3), goal: ['"lux"'], guide: ['c', 'i', '"', ...'lux', 'Escape'] },
  ],
  4: [
    { prompt: '해 문자를 골라 왼쪽 홈에 붙여라', hint: 'v와 e로 sun을 선택하고 y로 복사해. 아래 줄 첫 칸에서 P로 홈 앞에 붙여.',
      start: openInscription(['sun', '|']), goal: ['sun', 'sun|'], guide: ['v', 'e', 'y', 'j', 'P'] },
    { prompt: '달 문양 한 줄을 받침대 아래에 놓아라', hint: 'yy로 줄을 복사한 뒤 j로 받침대에 서서 p로 아래에 붙여.',
      start: openInscription(['moon', '=']), goal: ['moon', '=', 'moon'], guide: ['y', 'y', 'j', 'p'] },
  ],
  5: [
    { prompt: '두 흠집을 찾아 같은 동작으로 없애라', hint: '/로 x를 찾아 하나를 지워. n으로 다음 x를 찾아 점으로 삭제를 반복해.',
      start: openInscription(['a x', 'b x']), goal: ['a ', 'b '], guide: ['/', 'x', 'Enter', 'x', 'n', '.'] },
    { prompt: '두 돌의 끝에 같은 별을 달아라', hint: 'A로 첫 줄 끝에 별을 덧붙이고 다음 줄에서 점으로 변경을 반복해.',
      start: openInscription(['ice', 'ash']), goal: ['ice*', 'ash*'], guide: ['A', '*', 'Escape', 'j', '.'] },
  ],
  6: [
    { prompt: '별 새기기를 기록해 두 돌에 찍어라', hint: 'qa로 기록을 열고 A로 별을 새긴 뒤 Esc와 q로 마쳐. 다음 줄에서 @a로 재생해.',
      start: { ...openInscription(['sun', 'moon']), macro: emptyMacro() }, goal: ['sun*', 'moon*'],
      guide: [...'qaA*', 'Escape', ...'qj@a'] },
    { prompt: '한 글자 베기를 기록하고 다른 줄에서 재생해라', hint: 'qa로 기록하고 x로 흠집을 베어. q로 닫고 다음 줄에서 @a로 재생해.',
      start: { ...openInscription(['xash', 'xice']), macro: emptyMacro() }, goal: ['ash', 'ice'], guide: [...'qaxqj@a'] },
  ],
};
