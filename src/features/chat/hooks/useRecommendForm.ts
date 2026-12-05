import { useCallback, useState } from 'react';
import { RECOMMEND_ENABLED_MAJOR, RECOMMEND_MAJOR_YEARS } from '../constants';

export interface RecommendFormValues {
  year: string;
  college: string;
  major: string;
  semester: string;
  /** 2학년 이상: 관심 도서 분야 */
  field: string;
}

const EMPTY: RecommendFormValues = { year: '', college: '', major: '', semester: '', field: '' };

/** 1학년은 단과대학/학과 대신 십진분류(도서 종류)만 고른다 */
export const isFreshman = (year: string) => year === '1학년';

export type RecommendValidation = { ok: true; prompt: string } | { ok: false; message: string };

/** 입력값 검증 + 챗봇에 보낼 질문 문구 생성 (원본 백엔드 프롬프트 형식 유지) */
export function buildRecommendPrompt(values: RecommendFormValues): RecommendValidation {
  const { year, college, major, semester, field } = values;
  const freshman = isFreshman(year);

  if (!year || !major || !semester || (!freshman && (!college || !field))) {
    return { ok: false, message: '모든 항목을 선택해 주세요.' };
  }

  // 학과 기준 추천 데이터는 2학년 이상 컴퓨터공학부만 존재
  if (!freshman && !(major === RECOMMEND_ENABLED_MAJOR && RECOMMEND_MAJOR_YEARS.includes(year))) {
    return {
      ok: false,
      message:
        '해당 데이터는 2학년 이상 컴퓨터공학과 학생의 정보만 포함합니다. 조건을 확인해 주세요.',
    };
  }

  return {
    ok: true,
    prompt: freshman
      ? `${year} ${semester} 학생이 ${major} 분야에서 추천할 도서는?`
      : `${year} ${major} 전공 학생이 ${field} 분야에서 ${semester}에 읽을만한 책을 추천해줘`,
  };
}

/** 📚 책 추천 드롭다운 폼 상태 */
export function useRecommendForm() {
  const [values, setValues] = useState<RecommendFormValues>(EMPTY);

  const setYear = useCallback((year: string) => {
    // 학년이 바뀌면 단과대학/학과 초기화 (1학년은 학과 자리에 십진분류를 쓰므로)
    setValues((v) => ({ ...v, year, college: '', major: '' }));
  }, []);
  const setCollege = useCallback((college: string) => {
    setValues((v) => ({ ...v, college, major: '' }));
  }, []);
  const setMajor = useCallback((major: string) => setValues((v) => ({ ...v, major })), []);
  const setSemester = useCallback((semester: string) => setValues((v) => ({ ...v, semester })), []);
  const setField = useCallback((field: string) => setValues((v) => ({ ...v, field })), []);
  const reset = useCallback(() => setValues(EMPTY), []);

  return { values, setYear, setCollege, setMajor, setSemester, setField, reset };
}
