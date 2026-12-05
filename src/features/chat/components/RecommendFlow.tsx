import {
  ASSISTANT_ICON,
  DEPT_MAP,
  KDC_FIELDS,
  RECOMMEND_ENABLED_COLLEGE,
  RECOMMEND_ENABLED_MAJOR,
  RECOMMEND_MAJOR_YEARS,
  SEMESTER_OPTIONS,
  YEAR_OPTIONS,
} from '../constants';
import { isFreshman, useRecommendForm, type RecommendFormValues } from '../hooks/useRecommendForm';
import CustomDropdown from './CustomDropdown';

interface RecommendFlowProps {
  onSubmit: (values: RecommendFormValues) => void;
  onCancel: () => void;
  /** 답변 스트리밍 중에는 제출을 막는다 (진행 중인 답변이 중단되지 않도록) */
  submitDisabled?: boolean;
}

/** 📚 책 추천: 학년 → (단과대학 → 학과 → 분야 | 십진분류) → 학기 선택 버블 */
const RecommendFlow = ({ onSubmit, onCancel, submitDisabled = false }: RecommendFlowProps) => {
  const { values, setYear, setCollege, setMajor, setSemester, setField } = useRecommendForm();
  const { year, college, major, semester, field } = values;
  const freshman = isFreshman(year);

  return (
    <div className="message assistant recommend-flow">
      <img src={ASSISTANT_ICON} alt="assistant icon" className="message-icon" />
      <div className="message-bubble">
        <p>
          📚 어떤 기준으로 책을 추천해드릴까요?
          <br />
          아래 항목을 모두 선택해주세요.
        </p>

        <div className="recommend-fields">
          {/* 학년 - 선택 시 college/major 초기화 */}
          <CustomDropdown
            options={YEAR_OPTIONS}
            selected={year}
            onSelect={setYear}
            placeholder="학년 선택"
          />

          {/* 단과대학: 1학년이면 숨김 (IT공과대학만 활성화) */}
          {!freshman && (
            <CustomDropdown
              options={Object.keys(DEPT_MAP)}
              selected={college}
              onSelect={setCollege}
              placeholder="단과대학 선택"
              isOptionDisabled={(option) => option !== RECOMMEND_ENABLED_COLLEGE}
            />
          )}

          {freshman ? (
            // 1학년: 대학 선택 없이 십진분류표만 표시
            <CustomDropdown
              options={KDC_FIELDS}
              selected={major}
              onSelect={setMajor}
              placeholder="도서 종류 선택 (예: 기술과학, 총류, 문학)"
            />
          ) : (
            <>
              {/* 2~4학년: 선택된 단과대학의 학과 목록 (컴퓨터공학부만 활성) */}
              {college && (
                <CustomDropdown
                  options={DEPT_MAP[college] ?? []}
                  selected={major}
                  onSelect={setMajor}
                  placeholder="학과 선택"
                  isOptionDisabled={(option) =>
                    !(option === RECOMMEND_ENABLED_MAJOR && RECOMMEND_MAJOR_YEARS.includes(year))
                  }
                />
              )}
              {/* 분야 선택 */}
              <CustomDropdown
                options={KDC_FIELDS}
                selected={field}
                onSelect={setField}
                placeholder="도서 분야 선택 (예: 기술과학, 문학)"
              />
            </>
          )}

          {/* 학기 */}
          <CustomDropdown
            options={SEMESTER_OPTIONS}
            selected={semester}
            onSelect={setSemester}
            placeholder="학기 선택"
          />

          <div className="recommend-actions">
            <button
              type="button"
              className="recommend-submit"
              onClick={() => onSubmit(values)}
              disabled={submitDisabled}
            >
              추천 받기
            </button>
            <button type="button" className="recommend-cancel" onClick={onCancel}>
              취소
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RecommendFlow;
