import { individualEvents } from '../record-import'

export const sections = {
  step: 'STEP 지도', training: '훈련 일지', meet: '대회 운영', study: '학습 지원',
  safety: '안전·교육', career: '진로·멘토링', recruit: '입부 관리',
}
export type Kind = keyof typeof sections
export const kinds = Object.keys(sections) as Kind[]
export const tabs = { ...sections, report: '연간 보고서' }
export type Tab = keyof typeof tabs
export function isTab(key: string): key is Tab {
  return Object.hasOwn(tabs, key)
}
export type Field = {
  id: string; label: string
  type?: 'select' | 'note' | 'date' | 'number' | 'check' | 'time'
  choices?: string[]
  required?: boolean
  hint?: string
  heading?: string
}
const choice = (id: string, label: string, choices: string[], heading?: string): Field =>
  ({ id, label, type: 'select', choices, required: true, heading })
const note = (id: string, label: string, hint?: string, heading?: string): Field =>
  ({ id, label, type: 'note', hint, heading })
const tick = (id: string, label: string): Field => ({ id, label, type: 'check' })
const status = (...values: string[]) => choice('status', '진행 상태', values)
const classes = ['기초반', '선수반', '합동']
export const attendance: Partial<Record<Kind, string[]>> = {
  training: ['출석', '지각', '조퇴', '결석', '휴식'],
  meet: ['예정', '출전', '불참', '변경'],
  safety: ['참석', '이수', '보충 필요', '불참'],
  career: ['참석', '불참'],
}

export const fields: Record<Kind, Field[]> = {
  step: [
    choice('event', '종목', individualEvents, 'S · 기록 진단'),
    choice('round', '경기 구분', ['예선', '결승']),
    choice('focus', '우선 과제', ['스타트', '턴', '수중 동작', '페이스', '영법', '피니시'], 'T · 한 가지 목표'),
    { id: 'target', label: '확인할 동작', required: true, hint: '턴 뒤 첫 팔 동작까지 연결하기' },
    note('exercise', '연습 방법과 반응', '같은 구간에서 반복해 관찰한 내용', 'E · 맞춤 훈련'),
    { id: 'goal', label: '구간 목표 (초)', type: 'time' },
    { id: 'measured', label: '실측 (초)', type: 'time' },
    note('voice', '선수 소감', '선수가 직접 쓴 소감이나 말한 내용', 'P · 재확인'),
    note('feedback', '코치 관찰과 다음 과제'),
    { id: 'next', label: '다음 점검일', type: 'date' },
    status('계획', '개선 중', '재점검', '달성', '과제 변경'),
  ],
  training: [
    choice('group', '훈련반', classes),
    choice('type', '훈련 구분', ['정규훈련', '특별훈련', '전지훈련', '지역훈련', '지상훈련']),
    choice('intensity', '강도', ['약', '중', '강']),
    status('계획', '실시', '취소'),
    { id: 'distance', label: '훈련 거리 (m)', type: 'number' },
    { id: 'minutes', label: '훈련 시간 (분)', type: 'number' },
    { id: 'lanes', label: '사용 레인 수', type: 'number', heading: '훈련 공간' },
    { id: 'swimmers', label: '같은 시간 수영장 이용 인원', type: 'number' },
    note('space', '공간 배정과 안전 조치', '레인별 배정, 훈련 시간 조정, 지상훈련 공간 등을 적으세요.'),
    { id: 'warm', label: '준비운동', heading: '단계별 훈련' },
    { id: 'fitness', label: '기초체력' },
    { ...note('technique', '수영 기술'), required: true },
    { id: 'strength', label: '보강운동' },
    { id: 'cool', label: '정리운동' },
    note('feedback', '코치 평가와 다음 훈련'),
  ],
  meet: [
    status('준비 중', '대회 중', '종료'),
    { id: 'planned', label: '참가 예정 인원', type: 'number' },
    { id: 'actual', label: '실제 출전 인원', type: 'number' },
    { id: 'winners', label: '입상 선수 수', type: 'number' },
    note('transport', '차량 배정과 인솔 분담', '차량별 탑승 인원과 담당 역할을 적으세요.', '대회 전'),
    tick('consent', '보호자 안내 및 동의 확인'), tick('safety', '시설·차량 안전 점검'),
    tick('lodging', '숙소와 식당 확인'), tick('study', '보충학습 계획 수립'),
    note('changes', '경기 진행 및 변경 사항', '불참 사유나 종목 변경 내역', '대회 기간'),
    tick('wellness', '선수 상태 확인'), tick('move', '이동 및 식사 확인'),
    note('review', '지도자 평가와 다음 과제', '다음 훈련에서 확인할 동작', '대회 후'),
    tick('recorded', '경기결과 등록 확인'), tick('completed', '보충학습 이수 확인'),
  ],
  study: [
    choice('course', '학습 활동', ['e-School', 'Run-up', '국어 멘토링', '수학 멘토링', '독서', '목표 카드', '훈련 일지·에세이', '영법 영상 피드백']),
    status('계획', '학습 중', '이수', '추가 지도'),
    { id: 'subject', label: '교과·단원 또는 활동명', required: true },
    { id: 'missed', label: '결손 시수', type: 'number' },
    { id: 'hours', label: '보충·활동 시수', type: 'number' },
    { id: 'next', label: '완료 예정일', type: 'date' },
    tick('teacher', '담임·지도교사 확인'),
    note('review', '학습 내용과 확인 사항'),
  ],
  safety: [
    choice('topic', '교육·점검 내용', ['학생선수 인권', '학교폭력 예방', '도핑 방지', '학부모 간담회', '청렴교육', '시설·차량 안전', '보호자 동의', '비상 대응', '진로·고충 상담 안내']),
    status('계획', '실시', '재점검'),
    { id: 'leader', label: '담당자·기관' }, { id: 'count', label: '참여 인원 (명)', type: 'number' },
    tick('facility', '시설 점검'), tick('vehicle', '이동 수단 점검'), tick('duty', '인솔 역할 배정'),
    tick('emergency', '비상 대응 절차 공유'), tick('consent', '보호자 동의 확인'), tick('rest', '수업과 휴식 시간 확인'),
    note('review', '교육 내용·후속 조치', '민감한 상담 내용은 별도 상담 일지에 작성하세요.'),
  ],
  career: [
    choice('topic', '유형', ['개별 진로 목표', '선배와의 만남', '진학 상담', '졸업생 소식', '멘토링']),
    status('계획', '진행 중', '완료'),
    { id: 'mentor', label: '멘토 또는 연계 학교' }, { id: 'hours', label: '차시', type: 'number' },
    { ...note('target', '목표·활동 주제'), required: true },
    note('review', '활동 소감과 실천 계획'), { id: 'next', label: '다음 만남', type: 'date' },
  ],
  recruit: [
    { id: 'name', label: '지원자 이름', required: true },
    choice('grade', '지원 학년', ['1학년', '2학년', '3학년', '4학년', '5학년', '6학년']),
    status('신청', '테스트 예정', '평가 중', '입부', '보류', '철회'),
    { id: 'test', label: '테스트 날짜', type: 'date' },
    choice('group', '반 편성', ['미정', '기초반', '선수반']),
    tick('consent', '보호자 동의 확인'),
    note('skills', '기초 수영 능력'), note('attitude', '훈련 참여 태도와 배려'),
    note('review', '입부 결정과 성장 관찰'),
  ],
}
