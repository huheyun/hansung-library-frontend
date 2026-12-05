import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type Ref } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { IconButton, Kbd, Textarea } from '@/shared/ui';
import { shouldSubmitOnKeyDown } from '../lib/composerKeys';

interface ComposerProps {
  onSend: (text: string) => void;
  onStop: () => void;
  isStreaming: boolean;
  inputRef?: Ref<HTMLTextAreaElement>;
}

/**
 * 하단 입력창
 * - 내용에 맞춰 높이가 늘어난다 (최대 6줄)
 * - Enter 전송, Shift+Enter 줄바꿈, 한글 조합 중 Enter 는 전송하지 않는다
 * - 응답 수신 중에는 다음 질문을 미리 써 둘 수 있고, 전송 버튼이 "중지" 버튼으로 바뀐다
 */
export function Composer({ onSend, onStop, isStreaming, inputRef }: ComposerProps) {
  const [value, setValue] = useState('');
  const composingRef = useRef(false);
  const hintId = useId();
  const canSend = value.trim() !== '' && !isStreaming;

  const submit = () => {
    if (composingRef.current || !canSend) return;
    onSend(value.trim());
    setValue('');
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!shouldSubmitOnKeyDown(e, composingRef.current)) return;
    e.preventDefault();
    submit();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" aria-label="질문 보내기">
      <div className="flex items-end gap-2">
        <Textarea
          ref={inputRef}
          label="메시지 입력"
          hideLabel
          autoResize
          maxRows={6}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={() => {
            composingRef.current = false;
          }}
          placeholder="상상부기에게 물어보세요"
          aria-describedby={hintId}
          enterKeyHint="send"
          containerClassName="min-w-0 flex-1"
          className="min-h-11 py-[0.6875rem] text-base leading-[1.375rem]"
        />
        {isStreaming ? (
          <IconButton
            aria-label="응답 중지"
            icon={<Square fill="currentColor" />}
            variant="secondary"
            onClick={onStop}
            className="size-[2.875rem] rounded-lg [&_svg]:size-3.5"
          />
        ) : (
          <IconButton
            type="submit"
            aria-label="전송"
            icon={<ArrowUp strokeWidth={2.25} />}
            variant="primary"
            disabled={!canSend}
            className="size-[2.875rem] rounded-lg"
          />
        )}
      </div>
      <p id={hintId} className="flex items-center gap-1.5 px-1 text-xs text-gray-500">
        <span className="hidden items-center gap-1 sm:inline-flex">
          <Kbd>Enter</Kbd> 전송
          <span aria-hidden="true" className="mx-1 text-gray-300">
            ·
          </span>
          <Kbd>Shift</Kbd>+<Kbd>Enter</Kbd> 줄바꿈
          <span aria-hidden="true" className="mx-1 text-gray-300">
            ·
          </span>
        </span>
        <span>데모 답변은 예시이며 실제 학술정보관 안내와 다를 수 있어요.</span>
      </p>
    </form>
  );
}
