import { useId, useState, type FormEvent } from 'react';
import { Check, ChevronDown, Sparkles, X } from 'lucide-react';
import { cn } from '@/shared/lib/cn';
import { Button, IconButton } from '@/shared/ui';
import {
  DEPT_MAP,
  KDC_FIELDS,
  RECOMMEND_ENABLED_COLLEGE,
  RECOMMEND_ENABLED_MAJOR,
  RECOMMEND_MAJOR_YEARS,
  SEMESTER_OPTIONS,
  YEAR_OPTIONS,
} from '../constants';
import {
  buildRecommendPrompt,
  isFreshman,
  useRecommendForm,
  type RecommendFormValues,
} from '../hooks/useRecommendForm';
import { AssistantAvatar } from './AssistantAvatar';

interface RecommendFlowProps {
  onSubmit: (values: RecommendFormValues) => void;
  onCancel: () => void;
  /** 답변 스트리밍 중에는 제출을 막는다 (진행 중인 답변이 중단되지 않도록) */
  submitDisabled?: boolean;
}

interface StepSelectProps {
  step: number;
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  placeholder: string;
  /** 앞 단계를 아직 고르지 않음 */
  locked?: boolean;
  /** 이 학년에서는 건너뛰는 단계 */
  skipped?: string;
  hint?: string;
  isOptionDisabled?: (option: string) => boolean;
  last?: boolean;
}

/** 단계 하나: 번호 · 레이블 · 네이티브 select (키보드 · 스크린리더 기본 동작 그대로) */
function StepSelect({
  step,
  label,
  value,
  options,
  onChange,
  placeholder,
  locked = false,
  skipped,
  hint,
  isOptionDisabled,
  last = false,
}: StepSelectProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  const done = Boolean(value) && !skipped;
  const muted = locked || Boolean(skipped);

  return (
    <li className="relative flex gap-3.5">
      {/* 세로 연결선 */}
      {!last && (
        <span
          aria-hidden="true"
          className={cn(
            'absolute top-8 bottom-[-0.25rem] left-[0.8125rem] w-px',
            done ? 'bg-primary-200' : 'bg-gray-200',
          )}
        />
      )}
      <span
        aria-hidden="true"
        className={cn(
          'relative z-10 mt-[1.875rem] flex size-[1.625rem] shrink-0 items-center justify-center rounded-full text-xs font-semibold',
          done && 'bg-primary-800 text-white',
          !done && !muted && 'border border-primary-300 bg-white text-primary-800',
          !done && muted && 'border border-gray-200 bg-gray-50 text-gray-400',
        )}
      >
        {done ? <Check className="size-3.5" strokeWidth={3} /> : step}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 pb-4">
        <label
          htmlFor={id}
          className={cn('text-sm font-medium', muted ? 'text-gray-500' : 'text-gray-800')}
        >
          {label}
        </label>
        {skipped ? (
          <p className="flex h-10 items-center rounded-lg border border-dashed border-gray-200 px-3 text-sm text-gray-500">
            {skipped}
          </p>
        ) : (
          <div className="relative">
            <select
              id={id}
              value={value}
              disabled={locked}
              onChange={(e) => onChange(e.target.value)}
              aria-describedby={hint ? hintId : undefined}
              className={cn(
                'h-10 w-full appearance-none rounded-lg border border-gray-200 bg-white pr-9 pl-3 text-sm text-gray-900 shadow-xs',
                'transition-[border-color,box-shadow] hover:border-gray-300',
                'focus-visible:border-primary-500 focus-visible:ring-3 focus-visible:ring-primary-100 focus-visible:outline-none',
                'disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500 disabled:shadow-none',
                !value && 'text-gray-500',
              )}
            >
              <option value="" disabled>
                {locked ? '앞 단계를 먼저 골라 주세요' : placeholder}
              </option>
              {options.map((option) => {
                const disabled = isOptionDisabled?.(option) ?? false;
                return (
                  <option key={option} value={option} disabled={disabled}>
                    {disabled ? `${option} (추천 데이터 없음)` : option}
                  </option>
                );
              })}
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-gray-400"
            />
          </div>
        )}
        {hint && !skipped && (
          <p id={hintId} className="text-xs text-gray-500">
            {hint}
          </p>
        )}
      </div>
    </li>
  );
}

/** 책 추천: 학년 → 단과대학 → 학과 → 학기 → 분야 단계형 폼 */
const RecommendFlow = ({ onSubmit, onCancel, submitDisabled = false }: RecommendFlowProps) => {
  const { values, setYear, setCollege, setMajor, setSemester, setField } = useRecommendForm();
  const { year, college, major, semester, field } = values;
  const [error, setError] = useState('');
  const headingId = useId();
  const freshman = isFreshman(year);

  // 1학년은 단과대학/학과 없이 분야(십진분류)만 고르고, 그 값은 원본 프롬프트 형식대로 major 에 담는다
  const fieldValue = freshman ? major : field;
  const setFieldValue = freshman ? setMajor : setField;
  const total = freshman ? 3 : 5;
  const completed = freshman
    ? [year, semester, major].filter(Boolean).length
    : [year, college, major, semester, field].filter(Boolean).length;

  const semesterLocked = !year || (!freshman && !major);
  const fieldLocked = semesterLocked || !semester;

  const update =
    <T,>(fn: (v: T) => void) =>
    (v: T) => {
      setError('');
      fn(v);
    };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = buildRecommendPrompt(values);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    onSubmit(values);
  };

  return (
    <div className="flex items-start gap-3">
      <AssistantAvatar className="mt-0.5" />
      <form
        onSubmit={handleSubmit}
        aria-labelledby={headingId}
        noValidate
        className="min-w-0 flex-1 rounded-2xl rounded-tl-md border border-gray-200 bg-white p-5 shadow-sm sm:p-6"
      >
        <div className="mb-5 flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <h2 id={headingId} className="text-base font-semibold text-gray-900">
              어떤 책을 추천해 드릴까요?
            </h2>
            <p className="mt-0.5 text-sm text-gray-500">
              항목을 차례로 고르면 상상부기가 책을 골라 드려요.{' '}
              <span className="font-medium whitespace-nowrap text-primary-700">
                {completed}/{total} 단계
              </span>
            </p>
          </div>
          <IconButton
            aria-label="책 추천 닫기"
            icon={<X />}
            size="sm"
            onClick={onCancel}
            className="-mt-1 -mr-2"
          />
        </div>

        <ol className="flex flex-col">
          <StepSelect
            step={1}
            label="학년"
            value={year}
            options={YEAR_OPTIONS}
            onChange={update(setYear)}
            placeholder="학년을 고르세요"
          />
          <StepSelect
            step={2}
            label="단과대학"
            value={college}
            options={Object.keys(DEPT_MAP)}
            onChange={update(setCollege)}
            placeholder="단과대학을 고르세요"
            locked={!year}
            skipped={freshman ? '1학년은 전공 대신 관심 분야로 추천해요' : undefined}
            isOptionDisabled={(option) => option !== RECOMMEND_ENABLED_COLLEGE}
          />
          <StepSelect
            step={3}
            label="학과"
            value={freshman ? '' : major}
            options={DEPT_MAP[college] ?? []}
            onChange={update(setMajor)}
            placeholder="학과를 고르세요"
            locked={!college}
            skipped={freshman ? '1학년은 건너뛰어요' : undefined}
            hint="데모 데이터는 2학년 이상 컴퓨터공학부만 학과 기준 추천을 지원해요."
            isOptionDisabled={(option) =>
              !(option === RECOMMEND_ENABLED_MAJOR && RECOMMEND_MAJOR_YEARS.includes(year))
            }
          />
          <StepSelect
            step={4}
            label="학기"
            value={semester}
            options={SEMESTER_OPTIONS}
            onChange={update(setSemester)}
            placeholder="학기를 고르세요"
            locked={semesterLocked}
          />
          <StepSelect
            step={5}
            label={freshman ? '관심 분야' : '도서 분야'}
            value={fieldValue}
            options={KDC_FIELDS}
            onChange={update(setFieldValue)}
            placeholder="분야를 고르세요 (예: 기술과학, 문학)"
            locked={fieldLocked}
            last
          />
        </ol>

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-danger-bg px-3 py-2 text-sm font-medium text-danger-fg"
          >
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-gray-100 pt-4">
          <Button variant="ghost" onClick={onCancel}>
            취소
          </Button>
          <Button
            type="submit"
            leftIcon={<Sparkles aria-hidden="true" />}
            disabled={submitDisabled}
          >
            추천 받기
          </Button>
        </div>
      </form>
    </div>
  );
};

export default RecommendFlow;
